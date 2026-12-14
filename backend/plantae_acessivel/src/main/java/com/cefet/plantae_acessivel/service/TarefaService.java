package com.cefet.plantae_acessivel.service;

import com.cefet.plantae_acessivel.dto.TarefaDTO;
import com.cefet.plantae_acessivel.entity.Manutencao;
import com.cefet.plantae_acessivel.entity.Tarefa;
import com.cefet.plantae_acessivel.repository.ManutencaoRepository;
import com.cefet.plantae_acessivel.repository.TarefaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class TarefaService {

    private static final ZoneId ZONA_BR = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter FORMATO_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final TarefaRepository repository;
    private final ManutencaoRepository manutencaoRepository;

    public TarefaService(TarefaRepository repository, ManutencaoRepository manutencaoRepository) {
        this.repository = repository;
        this.manutencaoRepository = manutencaoRepository;
    }

    @Transactional(readOnly = true)
    public List<TarefaDTO> listarTodas() {
        return repository.findAll().stream().map(TarefaDTO::new).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TarefaDTO> listarPendentes() {
        return repository.findByConcluidaFalse().stream().map(TarefaDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public TarefaDTO cadastrar(TarefaDTO dto) {
        Tarefa entity = new Tarefa();
        entity.setTitulo(dto.getTitulo().trim());
        entity.setDescricao(dto.getDescricao() != null ? dto.getDescricao().trim() : null);
        entity.setDataPrevista(dto.getDataPrevista());
        entity.setConcluida(false);
        entity.setIntervaloRecorrenciaDias(normalizarIntervalo(dto.getIntervaloRecorrenciaDias()));

        entity = repository.save(entity);
        return new TarefaDTO(entity);
    }

    @Transactional
    public TarefaDTO marcarComoConcluida(Long id) {
        Tarefa entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada."));

        LocalDate hoje = LocalDate.now(ZONA_BR);
        Integer intervalo = normalizarIntervalo(entity.getIntervaloRecorrenciaDias());

        if (intervalo != null) {
            LocalDate proximaData = hoje.plusDays(intervalo);
            entity.setDataPrevista(proximaData);
            entity.setConcluida(false);
            entity = repository.save(entity);

            registrarNoHistorico(
                    hoje,
                    "Tarefa realizada: " + entity.getTitulo() + " (repetição a cada " + intervalo + " dias — próxima em " + proximaData.format(FORMATO_BR) + ")."
            );
        } else {
            entity.setConcluida(true);
            entity = repository.save(entity);

            registrarNoHistorico(
                    hoje,
                    "Tarefa concluída: " + entity.getTitulo() + "."
            );
        }

        return new TarefaDTO(entity);
    }

    @Transactional
    public void excluir(Long id) {
        repository.deleteById(id);
    }

    @Transactional
    public TarefaDTO atualizar(Long id, TarefaDTO dto) {
        Tarefa entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada."));

        entity.setTitulo(dto.getTitulo().trim());
        entity.setDescricao(dto.getDescricao() != null ? dto.getDescricao().trim() : null);
        entity.setDataPrevista(dto.getDataPrevista());
        entity.setConcluida(dto.isConcluida());
        entity.setIntervaloRecorrenciaDias(normalizarIntervalo(dto.getIntervaloRecorrenciaDias()));

        entity = repository.save(entity);
        return new TarefaDTO(entity);
    }

    private Integer normalizarIntervalo(Integer valor) {
        if (valor == null || valor <= 0) {
            return null;
        }
        return valor;
    }

    private void registrarNoHistorico(LocalDate data, String descricao) {
        if (manutencaoRepository == null) return;
        Manutencao manutencao = new Manutencao();
        manutencao.setDataRegistro(data);
        manutencao.setDescricao(descricao);
        manutencaoRepository.save(manutencao);
    }
}
