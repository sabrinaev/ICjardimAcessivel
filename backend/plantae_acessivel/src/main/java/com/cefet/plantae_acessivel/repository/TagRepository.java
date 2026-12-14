package com.cefet.plantae_acessivel.repository;

import com.cefet.plantae_acessivel.entity.Tag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TagRepository extends JpaRepository<Tag, String> {
    boolean existsByPlantaId(Long plantaId);

    Optional<Tag> findByPlantaId(Long plantaId);
}
