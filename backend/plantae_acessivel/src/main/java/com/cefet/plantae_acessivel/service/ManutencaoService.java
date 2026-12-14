package com.cefet.plantae_acessivel.service;

import com.cefet.plantae_acessivel.dto.ManutencaoDTO;
import com.cefet.plantae_acessivel.entity.Jardim;
import com.cefet.plantae_acessivel.entity.Manutencao;
import com.cefet.plantae_acessivel.repository.JardimRepository;
import com.cefet.plantae_acessivel.repository.ManutencaoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ManutencaoService {

    private static final ZoneId ZONA_BR = ZoneId.of("America/Sao_Paulo");

    private final ManutencaoRepository repository;
    private final JardimRepository jardimRepository;

    public ManutencaoService(ManutencaoRepository repository, JardimRepository jardimRepository) {
        this.repository = repository;
        this.jardimRepository = jardimRepository;
    }

    @Transactional(readOnly = true)
    public List<ManutencaoDTO> listarTodas() {
        return repository.findAllByOrderByDataRegistroDescIdDesc()
                .stream()
                .map(ManutencaoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public ManutencaoDTO cadastrar(ManutencaoDTO dto) {
        Manutencao entity = new Manutencao();
        entity.setDescricao(dto.getDescricao().trim());
        entity.setDataRegistro(dto.getDataRegistro() != null ? dto.getDataRegistro() : LocalDate.now(ZONA_BR));

        if (dto.getJardimId() != null) {
            Jardim jardim = jardimRepository.findById(dto.getJardimId()).orElse(null);
            entity.setJardim(jardim);
        }

        entity = repository.save(entity);
        return new ManutencaoDTO(entity);
    }

    @Transactional
    public void excluir(Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Registro de manutenção não encontrado.");
        }
        repository.deleteById(id);
    }

    @Transactional
    public ManutencaoDTO atualizar(Long id, ManutencaoDTO dto) {
        Manutencao entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registro de manutenção não encontrado."));

        entity.setDescricao(dto.getDescricao().trim());
        entity.setDataRegistro(dto.getDataRegistro() != null ? dto.getDataRegistro() : LocalDate.now(ZONA_BR));

        if (dto.getJardimId() != null) {
            Jardim jardim = jardimRepository.findById(dto.getJardimId()).orElse(null);
            entity.setJardim(jardim);
        }

        entity = repository.save(entity);
        return new ManutencaoDTO(entity);
    }
}
