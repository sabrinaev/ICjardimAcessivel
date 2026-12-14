package com.cefet.plantae_acessivel.controller;

import com.cefet.plantae_acessivel.dto.AuthResponseDTO;
import com.cefet.plantae_acessivel.dto.LoginDTO;
import com.cefet.plantae_acessivel.security.AuthTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthTokenService authTokenService;

    public AuthController(AuthTokenService authTokenService) {
        this.authTokenService = authTokenService;
    }

    @PostMapping("/login")
    public AuthResponseDTO login(@Valid @RequestBody LoginDTO credenciais, HttpServletRequest request) {
        String ip = extrairIpCliente(request);
        return authTokenService.autenticar(credenciais.getUsuarioEfetivo(), credenciais.getSenha(), ip);
    }

    @GetMapping("/sessao")
    public Map<String, Object> verificarSessao() {
        return Map.of(
                "autenticado", true,
                "perfil", "ADMIN",
                "nome", "Gestão — Jardim Sensorial ADEVITA"
        );
    }

    private String extrairIpCliente(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
