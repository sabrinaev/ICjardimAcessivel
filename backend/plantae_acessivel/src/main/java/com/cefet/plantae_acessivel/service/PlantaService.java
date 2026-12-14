package com.cefet.plantae_acessivel.service;

import com.cefet.plantae_acessivel.dto.LotePlantasResultadoDTO;
import com.cefet.plantae_acessivel.dto.PlantaDTO;
import com.cefet.plantae_acessivel.entity.Jardim;
import com.cefet.plantae_acessivel.entity.Planta;
import com.cefet.plantae_acessivel.repository.JardimRepository;
import com.cefet.plantae_acessivel.repository.PlantaRepository;
import com.cefet.plantae_acessivel.repository.TagRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class PlantaService {

    private static final ZoneId ZONA_BR = ZoneId.of("America/Sao_Paulo");

    private final PlantaRepository plantaRepository;
    private final JardimRepository jardimRepository;
    private final TagRepository tagRepository;

    public PlantaService(PlantaRepository plantaRepository, JardimRepository jardimRepository) {
        this(plantaRepository, jardimRepository, null);
    }

    @Autowired
    public PlantaService(
            PlantaRepository plantaRepository,
            JardimRepository jardimRepository,
            TagRepository tagRepository) {
        this.plantaRepository = plantaRepository;
        this.jardimRepository = jardimRepository;
        this.tagRepository = tagRepository;
    }

    @Transactional(readOnly = true)
    public List<PlantaDTO> listarTodas(String pesquisa) {
        List<Planta> plantas;
        if (pesquisa != null && !pesquisa.trim().isEmpty()) {
            String termo = pesquisa.trim();
            plantas = plantaRepository.findByNomeContainingIgnoreCaseOrNomeCientificoContainingIgnoreCaseOrderByNomeAsc(
                    termo, termo);
        } else {
            plantas = plantaRepository.findAllByOrderByNomeAsc();
        }
        return plantas.stream().map(PlantaDTO::new).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PlantaDTO buscarPorId(Long id) {
        Planta entity = plantaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Planta não encontrada."));
        return new PlantaDTO(entity);
    }

    @Transactional
    public PlantaDTO cadastrar(PlantaDTO dto) {
        Optional<Planta> duplicada = plantaRepository.findByNomeCientificoIgnoreCase(dto.getNomeCientifico().trim());
        if (duplicada.isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Já existe uma planta cadastrada com este nome científico.");
        }

        Planta entity = new Planta();
        preencherCamposPlanta(entity, dto, true);
        entity = plantaRepository.save(entity);
        return new PlantaDTO(entity);
    }

    @Transactional
    public PlantaDTO atualizar(Long id, PlantaDTO dto) {
        Planta plantaExistente = plantaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Planta não encontrada."));

        Optional<Planta> duplicada = plantaRepository.findByNomeCientificoIgnoreCase(dto.getNomeCientifico().trim());
        if (duplicada.isPresent() && !duplicada.get().getId().equals(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Outra planta já utiliza este nome científico.");
        }

        preencherCamposPlanta(plantaExistente, dto, false);
        Planta plantaAtualizada = plantaRepository.save(plantaExistente);
        return new PlantaDTO(plantaAtualizada);
    }

    @Transactional
    public LotePlantasResultadoDTO cadastrarEmLote(List<PlantaDTO> listaDtos) {
        if (listaDtos == null || listaDtos.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A lista de plantas não pode estar vazia.");
        }

        int cadastradas = 0;
        int atualizadas = 0;
        List<LotePlantasResultadoDTO.ItemLoteDTO> itens = new ArrayList<>();

        for (PlantaDTO dto : listaDtos) {
            if (dto.getNome() == null || dto.getNome().isBlank()
                    || dto.getNomeCientifico() == null || dto.getNomeCientifico().isBlank()
                    || dto.getDescricao() == null || dto.getDescricao().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cada planta do lote deve informar ao menos: nome, nomeCientifico e descricao.");
            }

            Optional<Planta> existenteOpt = plantaRepository.findByNomeCientificoIgnoreCase(dto.getNomeCientifico().trim());
            Planta entity;
            String acao;

            if (existenteOpt.isPresent()) {
                entity = existenteOpt.get();
                preencherCamposPlanta(entity, dto, false);
                atualizadas++;
                acao = "ATUALIZADA";
            } else {
                entity = new Planta();
                preencherCamposPlanta(entity, dto, true);
                cadastradas++;
                acao = "CADASTRADA";
            }

            entity = plantaRepository.save(entity);
            itens.add(new LotePlantasResultadoDTO.ItemLoteDTO(
                    entity.getId(),
                    entity.getNome(),
                    entity.getNomeCientifico(),
                    acao
            ));
        }

        return new LotePlantasResultadoDTO(listaDtos.size(), cadastradas, atualizadas, itens);
    }

    @Transactional
    public void excluir(Long id) {
        if (!plantaRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Planta não encontrada.");
        }
        if (tagRepository != null) {
            tagRepository.findByPlantaId(id).ifPresent(tag -> {
                tagRepository.delete(tag);
                tagRepository.flush();
            });
        }
        plantaRepository.deleteById(id);
    }

    private void preencherCamposPlanta(Planta entity, PlantaDTO dto, boolean novaPlanta) {
        entity.setNome(dto.getNome().trim());
        entity.setNomeCientifico(dto.getNomeCientifico().trim());
        entity.setDescricao(dto.getDescricao().trim());
        entity.setPoda(limparTextoOpcional(dto.getPoda()));
        entity.setLuminosidade(limparTextoOpcional(dto.getLuminosidade()));
        entity.setFamilia(limparTextoOpcional(dto.getFamilia()));
        entity.setImagemUrl(limparTextoOpcional(dto.getImagemUrl()));
        entity.setVideoLibrasUrl(limparTextoOpcional(dto.getVideoLibrasUrl()));

        Boolean recebeChuva = dto.getRecebeChuva() != null ? dto.getRecebeChuva() : Boolean.TRUE;
        entity.setRecebeChuva(recebeChuva);

        Integer intervalo = dto.getIntervaloRegaDias();
        String regaTexto;

        if (intervalo != null && intervalo > 0) {
            Integer intervaloAnterior = entity.getIntervaloRegaDias();
            entity.setIntervaloRegaDias(intervalo);
            regaTexto = (intervalo == 1) ? "Diariamente" : "A cada " + intervalo + " dias";

            LocalDate hoje = LocalDate.now(ZONA_BR);
            if (dto.getDataUltimaRega() != null) {
                entity.setDataUltimaRega(dto.getDataUltimaRega());
                entity.setDataProximaRega(dto.getDataUltimaRega().plusDays(intervalo));
                if (entity.getOrigemUltimaRega() == null) {
                    entity.setOrigemUltimaRega("MANUAL");
                }
            } else if (novaPlanta || entity.getDataProximaRega() == null) {
                entity.setDataProximaRega(hoje);
            } else if (intervaloAnterior == null || !intervaloAnterior.equals(intervalo)) {
                if (entity.getDataUltimaRega() != null) {
                    entity.setDataProximaRega(entity.getDataUltimaRega().plusDays(intervalo));
                } else {
                    entity.setDataProximaRega(hoje);
                }
            }
        } else {
            entity.setIntervaloRegaDias(null);
            entity.setDataProximaRega(null);
            regaTexto = limparTextoOpcional(dto.getRega());
        }

        entity.setRega(regaTexto);

        if (dto.getJardimId() != null) {
            Jardim jardim = jardimRepository.findById(dto.getJardimId()).orElse(null);
            entity.setJardim(jardim);
        }
    }

    private String limparTextoOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String limpo = valor.trim();
        return limpo.isEmpty() ? null : limpo;
    }
}
