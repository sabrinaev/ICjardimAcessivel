package com.cefet.plantae_acessivel.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class ApiAuthFilter extends OncePerRequestFilter {

    private final AuthTokenService authTokenService;

    public ApiAuthFilter(AuthTokenService authTokenService) {
        this.authTokenService = authTokenService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        // Cabeçalhos de segurança padrão
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

        // Cabeçalhos CORS (incluindo Authorization para Bearer Token)
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept");

        String metodo = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(metodo)) {
            response.setStatus(HttpServletResponse.SC_OK);
            return;
        }

        String path = request.getRequestURI();
        if (!path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }

        if (isRotaPublica(metodo, path)) {
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        String token = null;
        if (authHeader != null && authHeader.regionMatches(true, 0, "Bearer ", 0, 7)) {
            token = authHeader.substring(7).trim();
        }

        if (!authTokenService.validarToken(token)) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.setHeader("Cache-Control", "no-store");
            response.getWriter().write("{\"erro\":\"Acesso restrito. Faça login para gerenciar o Jardim Sensorial.\"}");
            return;
        }

        response.setHeader("Cache-Control", "no-store");
        filterChain.doFilter(request, response);
    }

    private boolean isRotaPublica(String metodo, String path) {
        // Login público (retorna o token se credenciais estiverem corretas)
        if ("POST".equalsIgnoreCase(metodo)
                && ("/api/auth/login".equals(path) || "/api/pessoas/login".equals(path))) {
            return true;
        }

        // Consulta pública do catálogo e página individual de planta (Tags NFC e visitantes)
        if ("GET".equalsIgnoreCase(metodo)
                && ("/api/plantas".equals(path) || path.matches("^/api/plantas/\\d+$"))) {
            return true;
        }

        return false;
    }
}
