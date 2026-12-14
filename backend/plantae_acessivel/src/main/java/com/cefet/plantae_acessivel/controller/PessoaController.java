package com.cefet.plantae_acessivel.controller;

import com.cefet.plantae_acessivel.dto.AuthResponseDTO;
import com.cefet.plantae_acessivel.dto.LoginDTO;
import com.cefet.plantae_acessivel.security.AuthTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pessoas")
@CrossOrigin(origins = "*")
public class PessoaController {

    private final AuthTokenService authTokenService;

    public PessoaController(AuthTokenService authTokenService) {
        this.authTokenService = authTokenService;
    }

    // Cadastro público e listagem de usuários desativados por segurança e conformidade LGPD.
    @PostMapping("/login")
    public AuthResponseDTO login(@Valid @RequestBody LoginDTO credenciais, HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        String ip = (xff != null && !xff.isBlank()) ? xff.split(",")[0].trim() : request.getRemoteAddr();
        return authTokenService.autenticar(credenciais.getUsuarioEfetivo(), credenciais.getSenha(), ip);
    }
}
