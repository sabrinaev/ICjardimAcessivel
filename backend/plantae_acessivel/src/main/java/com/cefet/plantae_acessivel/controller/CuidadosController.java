package com.cefet.plantae_acessivel.controller;

import com.cefet.plantae_acessivel.dto.PainelCuidadosDTO;
import com.cefet.plantae_acessivel.dto.PlantaDTO;
import com.cefet.plantae_acessivel.service.CuidadosService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/cuidados")
@CrossOrigin(origins = "*")
public class CuidadosController {

    private final CuidadosService cuidadosService;

    public CuidadosController(CuidadosService cuidadosService) {
        this.cuidadosService = cuidadosService;
    }

    @GetMapping("/painel")
    public PainelCuidadosDTO obterPainel() {
        return cuidadosService.obterPainelSincronizado();
    }

    @PostMapping("/plantas/{id}/regar")
    public PlantaDTO confirmarRega(@PathVariable Long id) {
        return cuidadosService.confirmarRegaPlanta(id);
    }

    @PostMapping("/regar-todas")
    public Map<String, Object> confirmarTodasPendentes() {
        return cuidadosService.confirmarTodasRegasPendentes();
    }

    @PostMapping("/registrar-chuva")
    public Map<String, Object> registrarChuvaManual() {
        return cuidadosService.registrarChuvaManualHoje();
    }
}
