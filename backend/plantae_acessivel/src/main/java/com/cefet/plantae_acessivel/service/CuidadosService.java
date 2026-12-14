package com.cefet.plantae_acessivel.service;

import com.cefet.plantae_acessivel.dto.ClimaResumoDTO;
import com.cefet.plantae_acessivel.dto.ManutencaoDTO;
import com.cefet.plantae_acessivel.dto.PainelCuidadosDTO;
import com.cefet.plantae_acessivel.dto.PlantaDTO;
import com.cefet.plantae_acessivel.entity.Manutencao;
import com.cefet.plantae_acessivel.entity.Planta;
import com.cefet.plantae_acessivel.repository.ManutencaoRepository;
import com.cefet.plantae_acessivel.repository.PlantaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class CuidadosService {

    public static final double LIMIAR_CHUVA_FORTE_MM = 5.0;
    private static final ZoneId ZONA_BR = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter FORMATO_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String PREFIXO_AUTO_CHUVA = "[Clima Timóteo-MG]";

    private final PlantaRepository plantaRepository;
    private final ManutencaoRepository manutencaoRepository;
    private final TarefaService tarefaService;
    private final ClimaTimoteoService climaTimoteoService;

    public CuidadosService(
            PlantaRepository plantaRepository,
            ManutencaoRepository manutencaoRepository,
            TarefaService tarefaService,
            ClimaTimoteoService climaTimoteoService) {
        this.plantaRepository = plantaRepository;
        this.manutencaoRepository = manutencaoRepository;
        this.tarefaService = tarefaService;
        this.climaTimoteoService = climaTimoteoService;
    }

    @Transactional
    public PainelCuidadosDTO obterPainelSincronizado() {
        LocalDate hoje = LocalDate.now(ZONA_BR);
        Map<LocalDate, Double> precipitacaoPorDia = climaTimoteoService.obterPrecipitacaoDiariaMm();
        List<Planta> todasPlantas = plantaRepository.findAllByOrderByNomeAsc();

        ClimaResumoDTO climaResumo = sincronizarChuvaComPlantas(hoje, precipitacaoPorDia, todasPlantas);

        List<PlantaDTO> regasPendentes = new ArrayList<>();
        List<PlantaDTO> proximasRegas = new ArrayList<>();

        for (Planta planta : todasPlantas) {
            Integer intervalo = planta.getIntervaloRegaDias();
            if (intervalo == null || intervalo <= 0) {
                continue;
            }

            if (planta.getDataProximaRega() == null) {
                LocalDate proxima = planta.getDataUltimaRega() != null
                        ? planta.getDataUltimaRega().plusDays(intervalo)
                        : hoje;
                planta.setDataProximaRega(proxima);
                plantaRepository.save(planta);
            }

            PlantaDTO dto = new PlantaDTO(planta);
            if (!planta.getDataProximaRega().isAfter(hoje)) {
                regasPendentes.add(dto);
            } else {
                proximasRegas.add(dto);
            }
        }

        regasPendentes.sort(Comparator.comparing(
                p -> p.getDataProximaRega() != null ? p.getDataProximaRega() : LocalDate.MIN));
        proximasRegas.sort(Comparator.comparing(
                p -> p.getDataProximaRega() != null ? p.getDataProximaRega() : LocalDate.MAX));

        List<ManutencaoDTO> historico = manutencaoRepository.findAllByOrderByDataRegistroDescIdDesc()
                .stream()
                .map(ManutencaoDTO::new)
                .collect(Collectors.toList());

        PainelCuidadosDTO painel = new PainelCuidadosDTO();
        painel.setClima(climaResumo);
        painel.setRegasPendentes(regasPendentes);
        painel.setProximasRegas(proximasRegas);
        painel.setTarefas(tarefaService.listarTodas());
        painel.setHistoricoManutencoes(historico);
        return painel;
    }

    @Transactional
    public PlantaDTO confirmarRegaPlanta(Long plantaId) {
        Planta planta = plantaRepository.findById(plantaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Planta não encontrada."));

        int intervalo = (planta.getIntervaloRegaDias() != null && planta.getIntervaloRegaDias() > 0)
                ? planta.getIntervaloRegaDias()
                : 3;

        LocalDate hoje = LocalDate.now(ZONA_BR);
        LocalDate proxima = hoje.plusDays(intervalo);

        planta.setIntervaloRegaDias(intervalo);
        planta.setDataUltimaRega(hoje);
        planta.setOrigemUltimaRega("MANUAL");
        planta.setDataProximaRega(proxima);
        planta = plantaRepository.save(planta);

        registrarManutencaoInterna(
                hoje,
                "Rega realizada: " + planta.getNome() + " (próxima rega agendada para " + proxima.format(FORMATO_BR) + ")."
        );

        return new PlantaDTO(planta);
    }

    @Transactional
    public Map<String, Object> confirmarTodasRegasPendentes() {
        LocalDate hoje = LocalDate.now(ZONA_BR);
        List<Planta> plantas = plantaRepository.findAllByOrderByNomeAsc();
        List<String> nomesRegados = new ArrayList<>();

        for (Planta planta : plantas) {
            Integer intervalo = planta.getIntervaloRegaDias();
            if (intervalo == null || intervalo <= 0) {
                continue;
            }
            LocalDate proximaAtual = planta.getDataProximaRega();
            if (proximaAtual == null || !proximaAtual.isAfter(hoje)) {
                planta.setDataUltimaRega(hoje);
                planta.setOrigemUltimaRega("MANUAL");
                planta.setDataProximaRega(hoje.plusDays(intervalo));
                plantaRepository.save(planta);
                nomesRegados.add(planta.getNome());
            }
        }

        if (!nomesRegados.isEmpty()) {
            registrarManutencaoInterna(
                    hoje,
                    "Rega coletiva confirmada para " + nomesRegados.size() + " planta(s): " + String.join(", ", nomesRegados) + "."
            );
        }

        return Map.of(
                "plantasRegadas", nomesRegados.size(),
                "mensagem", nomesRegados.isEmpty()
                        ? "Não havia regas pendentes para hoje."
                        : "Rega confirmada e reagendada para " + nomesRegados.size() + " planta(s)."
        );
    }

    @Transactional
    public Map<String, Object> registrarChuvaManualHoje() {
        LocalDate hoje = LocalDate.now(ZONA_BR);
        List<Planta> plantas = plantaRepository.findAllByOrderByNomeAsc();
        int atualizadas = 0;

        for (Planta planta : plantas) {
            Integer intervalo = planta.getIntervaloRegaDias();
            boolean recebeChuva = planta.getRecebeChuva() == null || planta.getRecebeChuva();
            LocalDate proximaAtual = planta.getDataProximaRega();
            boolean precisavaDeRega = proximaAtual == null || !proximaAtual.isAfter(hoje);

            if (intervalo != null && intervalo > 0 && recebeChuva && precisavaDeRega) {
                planta.setDataUltimaRega(hoje);
                planta.setOrigemUltimaRega("CHUVA");
                planta.setDataProximaRega(hoje.plusDays(intervalo));
                plantaRepository.save(planta);
                atualizadas++;
            }
        }

        if (atualizadas > 0) {
            registrarManutencaoInterna(
                    hoje,
                    "Chuva registrada manualmente: rega natural contabilizada e prazos recalculados para "
                            + atualizadas + " planta(s) em canteiro aberto."
            );
        }

        return Map.of(
                "plantasReagendadas", atualizadas,
                "mensagem", atualizadas == 0
                        ? "Nenhuma planta em canteiro aberto precisava de rega hoje."
                        : "Chuva registrada! " + atualizadas + " planta(s) em canteiro aberto tiveram a próxima rega recalculada."
        );
    }

    private ClimaResumoDTO sincronizarChuvaComPlantas(
            LocalDate hoje,
            Map<LocalDate, Double> precipitacaoPorDia,
            List<Planta> todasPlantas) {

        ClimaResumoDTO resumo = new ClimaResumoDTO();
        resumo.setLimiarChuvaMm(LIMIAR_CHUVA_FORTE_MM);

        if (precipitacaoPorDia == null || precipitacaoPorDia.isEmpty()) {
            resumo.setDisponivel(false);
            resumo.setMensagem("Consulta automática do clima indisponível no momento. Você pode usar o botão 'Choveu hoje' caso tenha chovido.");
            return resumo;
        }

        resumo.setDisponivel(true);
        double chuvaHoje = precipitacaoPorDia.getOrDefault(hoje, 0.0);
        double chuvaOntem = precipitacaoPorDia.getOrDefault(hoje.minusDays(1), 0.0);
        resumo.setChuvaHojeMm(arredondar1Casa(chuvaHoje));
        resumo.setChuvaUltimas48hMm(arredondar1Casa(chuvaHoje + chuvaOntem));

        LocalDate ultimaDataChuvaForte = null;
        Double ultimoVolumeChuvaForte = null;

        for (Map.Entry<LocalDate, Double> entry : precipitacaoPorDia.entrySet()) {
            LocalDate data = entry.getKey();
            Double mm = entry.getValue();
            if (!data.isAfter(hoje) && mm != null && mm >= LIMIAR_CHUVA_FORTE_MM) {
                if (ultimaDataChuvaForte == null || data.isAfter(ultimaDataChuvaForte)) {
                    ultimaDataChuvaForte = data;
                    ultimoVolumeChuvaForte = arredondar1Casa(mm);
                }
            }
        }

        resumo.setUltimaChuvaSignificativaData(ultimaDataChuvaForte);
        resumo.setUltimaChuvaSignificativaMm(ultimoVolumeChuvaForte);

        int reagendadas = 0;
        if (ultimaDataChuvaForte != null) {
            for (Planta planta : todasPlantas) {
                Integer intervalo = planta.getIntervaloRegaDias();
                boolean recebeChuva = planta.getRecebeChuva() == null || planta.getRecebeChuva();
                if (intervalo == null || intervalo <= 0 || !recebeChuva) {
                    continue;
                }

                LocalDate ultimaRega = planta.getDataUltimaRega();
                if (ultimaRega == null || ultimaDataChuvaForte.isAfter(ultimaRega)) {
                    planta.setDataUltimaRega(ultimaDataChuvaForte);
                    planta.setOrigemUltimaRega("CHUVA");
                    planta.setDataProximaRega(ultimaDataChuvaForte.plusDays(intervalo));
                    plantaRepository.save(planta);
                    reagendadas++;
                }
            }

            if (reagendadas > 0 && !manutencaoRepository.existsByDataRegistroAndDescricaoStartingWith(
                    ultimaDataChuvaForte, PREFIXO_AUTO_CHUVA)) {
                String volumeFmt = String.format(Locale.forLanguageTag("pt-BR"), "%.1f", ultimoVolumeChuvaForte);
                registrarManutencaoInterna(
                        ultimaDataChuvaForte,
                        PREFIXO_AUTO_CHUVA + " Chuva de " + volumeFmt
                                + " mm contabilizada automaticamente como rega natural para as plantas em canteiro aberto."
                );
            }
        }

        resumo.setPlantasReagendadasAutomaticamente(reagendadas);

        if (ultimaDataChuvaForte != null) {
            String volumeFmt = String.format(Locale.forLanguageTag("pt-BR"), "%.1f", ultimoVolumeChuvaForte);
            resumo.setMensagem(
                    "Clima Timóteo-MG: última chuva significativa (>= 5 mm) em "
                            + ultimaDataChuvaForte.format(FORMATO_BR) + " (" + volumeFmt + " mm). "
                            + "Acumulado nas últimas 48h: "
                            + String.format(Locale.forLanguageTag("pt-BR"), "%.1f", resumo.getChuvaUltimas48hMm()) + " mm."
            );
        } else {
            resumo.setMensagem(
                    "Clima Timóteo-MG: sem chuva significativa (>= 5 mm) nos últimos 14 dias. "
                            + "Acumulado nas últimas 48h: "
                            + String.format(Locale.forLanguageTag("pt-BR"), "%.1f", resumo.getChuvaUltimas48hMm()) + " mm."
            );
        }

        return resumo;
    }

    private void registrarManutencaoInterna(LocalDate data, String descricao) {
        Manutencao m = new Manutencao();
        m.setDataRegistro(data);
        m.setDescricao(descricao);
        manutencaoRepository.save(m);
    }

    private double arredondar1Casa(double valor) {
        return Math.round(valor * 10.0) / 10.0;
    }
}
