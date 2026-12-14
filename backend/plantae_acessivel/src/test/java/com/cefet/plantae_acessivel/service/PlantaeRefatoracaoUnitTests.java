package com.cefet.plantae_acessivel.service;

import com.cefet.plantae_acessivel.dto.AuthResponseDTO;
import com.cefet.plantae_acessivel.dto.LotePlantasResultadoDTO;
import com.cefet.plantae_acessivel.dto.PainelCuidadosDTO;
import com.cefet.plantae_acessivel.dto.PlantaDTO;
import com.cefet.plantae_acessivel.dto.TarefaDTO;
import com.cefet.plantae_acessivel.entity.Manutencao;
import com.cefet.plantae_acessivel.entity.Planta;
import com.cefet.plantae_acessivel.entity.Tag;
import com.cefet.plantae_acessivel.entity.Tarefa;
import com.cefet.plantae_acessivel.repository.JardimRepository;
import com.cefet.plantae_acessivel.repository.ManutencaoRepository;
import com.cefet.plantae_acessivel.repository.PlantaRepository;
import com.cefet.plantae_acessivel.repository.TagRepository;
import com.cefet.plantae_acessivel.repository.TarefaRepository;
import com.cefet.plantae_acessivel.security.AuthTokenService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class PlantaeRefatoracaoUnitTests {

    private static final ZoneId ZONA_BR = ZoneId.of("America/Sao_Paulo");

    @Test
    void deveAutenticarGerarTokenValidoERejeitarAdulteracaoOuForcaBruta() {
        AuthTokenService authService = new AuthTokenService(
                "gestao_adevita",
                "SenhaForte#2026",
                "segredo-muito-seguro-para-teste-hmac-256",
                3600L
        );

        AuthResponseDTO resp = authService.autenticar("gestao_adevita", "SenhaForte#2026", "10.0.0.1");
        assertNotNull(resp.getToken());
        assertTrue(authService.validarToken(resp.getToken()));
        assertFalse(authService.validarToken(resp.getToken() + "adulterado"));

        // Simula 5 tentativas incorretas do mesmo IP e verifica bloqueio na 6a
        for (int i = 0; i < 5; i++) {
            assertThrows(ResponseStatusException.class,
                    () -> authService.autenticar("gestao_adevita", "errada", "10.0.0.99"));
        }
        ResponseStatusException bloqueio = assertThrows(ResponseStatusException.class,
                () -> authService.autenticar("gestao_adevita", "SenhaForte#2026", "10.0.0.99"));
        assertEquals(429, bloqueio.getStatusCode().value());
    }

    @Test
    void deveExtrairPrecipitacaoDiariaDoOpenMeteo() {
        String jsonMock = """
                {
                  "latitude": -19.625,
                  "daily": {
                    "time": ["2026-12-11", "2026-12-12", "2026-12-13"],
                    "precipitation_sum": [0.0, 14.6, 1.2]
                  }
                }
                """;
        Map<LocalDate, Double> mapa = ClimaTimoteoService.extrairMapaDiario(jsonMock);
        assertEquals(3, mapa.size());
        assertEquals(14.6, mapa.get(LocalDate.parse("2026-12-12")));
    }

    @Test
    void deveReagendarRegaAutomaticamenteQuandoChoveuEmCanteiroAbertoEConfirmarRegaManual() {
        PlantaRepository plantaRepo = Mockito.mock(PlantaRepository.class);
        ManutencaoRepository manutencaoRepo = Mockito.mock(ManutencaoRepository.class);
        TarefaService tarefaService = Mockito.mock(TarefaService.class);
        ClimaTimoteoService climaService = Mockito.mock(ClimaTimoteoService.class);

        LocalDate hoje = LocalDate.now(ZONA_BR);
        LocalDate ontem = hoje.minusDays(1);

        // Planta 1: canteiro aberto, intervalo 3 dias, última rega há 4 dias -> choveu 12mm ontem -> próxima rega deve ir para ontem + 3 = hoje + 2 (NÃO pendente hoje!)
        Planta hortelaAberta = new Planta();
        hortelaAberta.setId(1L);
        hortelaAberta.setNome("Hortelã");
        hortelaAberta.setNomeCientifico("Mentha spicata");
        hortelaAberta.setDescricao("Aromática");
        hortelaAberta.setIntervaloRegaDias(3);
        hortelaAberta.setRecebeChuva(true);
        hortelaAberta.setDataUltimaRega(hoje.minusDays(4));
        hortelaAberta.setDataProximaRega(hoje.minusDays(1));

        // Planta 2: área coberta, intervalo 3 dias, última rega há 4 dias -> não recebe chuva -> deve continuar PENDENTE hoje!
        Planta samambaiaCoberta = new Planta();
        samambaiaCoberta.setId(2L);
        samambaiaCoberta.setNome("Samambaia");
        samambaiaCoberta.setNomeCientifico("Nephrolepis exaltata");
        samambaiaCoberta.setDescricao("Folhagem");
        samambaiaCoberta.setIntervaloRegaDias(3);
        samambaiaCoberta.setRecebeChuva(false);
        samambaiaCoberta.setDataUltimaRega(hoje.minusDays(4));
        samambaiaCoberta.setDataProximaRega(hoje.minusDays(1));

        when(plantaRepo.findAllByOrderByNomeAsc()).thenReturn(List.of(hortelaAberta, samambaiaCoberta));
        when(plantaRepo.save(any(Planta.class))).thenAnswer(inv -> inv.getArgument(0));
        when(manutencaoRepo.save(any(Manutencao.class))).thenAnswer(inv -> inv.getArgument(0));
        when(manutencaoRepo.findAllByOrderByDataRegistroDescIdDesc()).thenReturn(List.of());
        when(tarefaService.listarTodas()).thenReturn(List.of());
        when(climaService.obterPrecipitacaoDiariaMm()).thenReturn(Map.of(
                ontem, 12.5,
                hoje, 0.0
        ));

        CuidadosService cuidadosService = new CuidadosService(plantaRepo, manutencaoRepo, tarefaService, climaService);
        PainelCuidadosDTO painel = cuidadosService.obterPainelSincronizado();

        assertEquals(1, painel.getRegasPendentes().size());
        assertEquals("Samambaia", painel.getRegasPendentes().get(0).getNome());

        assertEquals(1, painel.getProximasRegas().size());
        assertEquals("Hortelã", painel.getProximasRegas().get(0).getNome());
        assertEquals("CHUVA", hortelaAberta.getOrigemUltimaRega());
        assertEquals(ontem.plusDays(3), hortelaAberta.getDataProximaRega());

        // Agora confirma rega manual da Samambaia -> próxima rega deve ir para hoje + 3 dias
        when(plantaRepo.findById(2L)).thenReturn(Optional.of(samambaiaCoberta));
        PlantaDTO confirmada = cuidadosService.confirmarRegaPlanta(2L);
        assertEquals(hoje.plusDays(3), confirmada.getDataProximaRega());
        assertFalse(confirmada.isRegaPendente());
    }

    @Test
    void deveCadastrarEAtualizarPlantasEmLoteSemDuplicar() {
        PlantaRepository plantaRepo = Mockito.mock(PlantaRepository.class);
        JardimRepository jardimRepo = Mockito.mock(JardimRepository.class);

        List<Planta> bancoSimulado = new ArrayList<>();
        when(plantaRepo.findByNomeCientificoIgnoreCase(any())).thenAnswer(inv -> {
            String nc = inv.getArgument(0);
            return bancoSimulado.stream()
                    .filter(p -> p.getNomeCientifico().equalsIgnoreCase(nc))
                    .findFirst();
        });
        when(plantaRepo.save(any(Planta.class))).thenAnswer(inv -> {
            Planta p = inv.getArgument(0);
            if (p.getId() == null) {
                p.setId((long) (bancoSimulado.size() + 1));
                bancoSimulado.add(p);
            }
            return p;
        });

        PlantaService service = new PlantaService(plantaRepo, jardimRepo);

        PlantaDTO p1 = new PlantaDTO();
        p1.setNome("Lavanda");
        p1.setNomeCientifico("Lavandula angustifolia");
        p1.setDescricao("Planta aromática relaxante");
        p1.setIntervaloRegaDias(4);

        LotePlantasResultadoDTO r1 = service.cadastrarEmLote(List.of(p1));
        assertEquals(1, r1.getCadastradas());
        assertEquals(0, r1.getAtualizadas());
        assertEquals("A cada 4 dias", bancoSimulado.get(0).getRega());
        assertEquals("planta.html?id=1", r1.getItens().get(0).getCaminhoNfc());

        // Reenviando com foto nova e novo intervalo de rega -> deve atualizar foto e texto padrao de rega!
        p1.setImagemUrl("https://pet.timoteo/wp-content/uploads/2026/12/lavanda.jpg");
        p1.setIntervaloRegaDias(7);
        LotePlantasResultadoDTO r2 = service.cadastrarEmLote(List.of(p1));
        assertEquals(0, r2.getCadastradas());
        assertEquals(1, r2.getAtualizadas());
        assertEquals("https://pet.timoteo/wp-content/uploads/2026/12/lavanda.jpg", bancoSimulado.get(0).getImagemUrl());
        assertEquals("A cada 7 dias", bancoSimulado.get(0).getRega());
    }

    @Test
    void deveRegistrarChuvaManualApenasQuandoHouverPlantaPendenteEmCanteiroAberto() {
        PlantaRepository plantaRepo = Mockito.mock(PlantaRepository.class);
        ManutencaoRepository manutencaoRepo = Mockito.mock(ManutencaoRepository.class);
        TarefaService tarefaService = Mockito.mock(TarefaService.class);
        ClimaTimoteoService climaService = Mockito.mock(ClimaTimoteoService.class);

        LocalDate hoje = LocalDate.now(ZONA_BR);
        List<Manutencao> historico = new ArrayList<>();

        Planta plantaEmDia = new Planta();
        plantaEmDia.setId(1L);
        plantaEmDia.setNome("Alecrim");
        plantaEmDia.setIntervaloRegaDias(3);
        plantaEmDia.setRecebeChuva(true);
        plantaEmDia.setDataUltimaRega(hoje);
        plantaEmDia.setDataProximaRega(hoje.plusDays(3));

        when(plantaRepo.findAllByOrderByNomeAsc()).thenReturn(List.of(plantaEmDia));
        when(manutencaoRepo.save(any(Manutencao.class))).thenAnswer(inv -> {
            Manutencao m = inv.getArgument(0);
            historico.add(m);
            return m;
        });

        CuidadosService cuidadosService = new CuidadosService(plantaRepo, manutencaoRepo, tarefaService, climaService);

        // Nenhuma planta precisava de rega hoje -> não deve sujar o histórico com "0 planta(s)"
        Map<String, Object> semPendentes = cuidadosService.registrarChuvaManualHoje();
        assertEquals(0, semPendentes.get("plantasReagendadas"));
        assertTrue(historico.isEmpty());

        // Agora a planta está com rega vencida hoje -> deve recalcular e gravar no histórico
        plantaEmDia.setDataProximaRega(hoje);
        Map<String, Object> comPendente = cuidadosService.registrarChuvaManualHoje();
        assertEquals(1, comPendente.get("plantasReagendadas"));
        assertEquals(1, historico.size());
    }

    @Test
    void deveReagendarTarefaRecorrenteDeSeteDiasAoConcluirERegistrarNoHistorico() {
        TarefaRepository tarefaRepo = Mockito.mock(TarefaRepository.class);
        ManutencaoRepository manutencaoRepo = Mockito.mock(ManutencaoRepository.class);

        LocalDate hoje = LocalDate.now(ZONA_BR);
        List<Manutencao> historicoSalvo = new ArrayList<>();

        Tarefa tarefaSemanal = new Tarefa();
        tarefaSemanal.setId(10L);
        tarefaSemanal.setTitulo("Verificar plantas que precisam de poda");
        tarefaSemanal.setDescricao("Inspecionar canteiros");
        tarefaSemanal.setDataPrevista(hoje);
        tarefaSemanal.setConcluida(false);
        tarefaSemanal.setIntervaloRecorrenciaDias(7);

        when(tarefaRepo.findById(10L)).thenReturn(Optional.of(tarefaSemanal));
        when(tarefaRepo.save(any(Tarefa.class))).thenAnswer(inv -> inv.getArgument(0));
        when(manutencaoRepo.save(any(Manutencao.class))).thenAnswer(inv -> {
            Manutencao m = inv.getArgument(0);
            historicoSalvo.add(m);
            return m;
        });

        TarefaService tarefaService = new TarefaService(tarefaRepo, manutencaoRepo);
        TarefaDTO concluida = tarefaService.marcarComoConcluida(10L);

        assertFalse(concluida.isConcluida(), "Tarefa recorrente deve permanecer ativa para o próximo ciclo");
        assertEquals(hoje.plusDays(7), concluida.getDataPrevista());
        assertEquals(7, concluida.getIntervaloRecorrenciaDias());
        assertEquals(1, historicoSalvo.size());
        assertTrue(historicoSalvo.get(0).getDescricao().contains("Verificar plantas que precisam de poda"));
    }

    @Test
    void deveLimparTagLegadaAntesDeExcluirPlanta() {
        PlantaRepository plantaRepo = Mockito.mock(PlantaRepository.class);
        JardimRepository jardimRepo = Mockito.mock(JardimRepository.class);
        TagRepository tagRepo = Mockito.mock(TagRepository.class);

        Tag tagAntiga = new Tag();
        tagAntiga.setId("NFC001");

        when(plantaRepo.existsById(5L)).thenReturn(true);
        when(tagRepo.findByPlantaId(5L)).thenReturn(Optional.of(tagAntiga));

        PlantaService plantaService = new PlantaService(plantaRepo, jardimRepo, tagRepo);
        plantaService.excluir(5L);

        Mockito.verify(tagRepo).delete(tagAntiga);
        Mockito.verify(tagRepo).flush();
        Mockito.verify(plantaRepo).deleteById(5L);
    }
}
