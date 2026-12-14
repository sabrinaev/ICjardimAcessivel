package com.cefet.plantae_acessivel.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseSchemaFixer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSchemaFixer.class);
    private final JdbcTemplate jdbcTemplate;

    public DatabaseSchemaFixer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        executarSilenciosamente("ALTER TABLE tb_planta ALTER COLUMN jardim_id DROP NOT NULL");
        executarSilenciosamente("ALTER TABLE tb_manutencao ALTER COLUMN jardim_id DROP NOT NULL");
        executarSilenciosamente("UPDATE tb_planta SET recebe_chuva = TRUE WHERE recebe_chuva IS NULL");
    }

    private void executarSilenciosamente(String sql) {
        try {
            jdbcTemplate.execute(sql);
        } catch (Exception e) {
            log.debug("Ajuste opcional de schema ignorado ({}): {}", sql, e.getMessage());
        }
    }
}
