package com.cefet.plantae_acessivel.repository;

import com.cefet.plantae_acessivel.entity.Manutencao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ManutencaoRepository extends JpaRepository<Manutencao, Long> {
    List<Manutencao> findByJardimId(Long jardimId);

    List<Manutencao> findAllByOrderByDataRegistroDescIdDesc();

    boolean existsByDataRegistroAndDescricaoStartingWith(LocalDate dataRegistro, String prefixo);
}
