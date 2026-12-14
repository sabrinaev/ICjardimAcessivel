package com.cefet.plantae_acessivel;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "DATABASE_URL", matches = ".+")
class PlantaeAcessivelApplicationTests {

    @Test
    void contextLoads() {
    }

}
