package com.cefet.plantae_acessivel.security;

import com.cefet.plantae_acessivel.dto.AuthResponseDTO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthTokenService {

    private static final String HMAC_ALG = "HmacSHA256";
    private static final int MAX_TENTATIVAS_POR_MINUTO = 5;
    private static final long JANELA_BLOQUEIO_MS = 60_000L;

    private final String adminUser;
    private final String adminPassword;
    private final byte[] secretBytes;
    private final long expirationSeconds;

    private final Map<String, List<Long>> tentativasFalhasPorIp = new ConcurrentHashMap<>();

    public AuthTokenService(
            @Value("${app.auth.admin-user:}") String adminUser,
            @Value("${app.auth.admin-password:}") String adminPassword,
            @Value("${app.auth.secret:}") String configuredSecret,
            @Value("${app.auth.token-expiration-seconds:43200}") long expirationSeconds) {
        this.adminUser = adminUser != null ? adminUser.trim() : "";
        this.adminPassword = adminPassword != null ? adminPassword : "";
        this.expirationSeconds = expirationSeconds > 0 ? expirationSeconds : 43200L;

        if (configuredSecret != null && configuredSecret.trim().length() >= 16) {
            this.secretBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] randomKey = new byte[32];
            new SecureRandom().nextBytes(randomKey);
            this.secretBytes = randomKey;
        }
    }

    public AuthResponseDTO autenticar(String usuarioInformado, String senhaInformada, String ipOrigem) {
        String chaveIp = (ipOrigem == null || ipOrigem.isBlank()) ? "desconhecido" : ipOrigem;
        verificarLimiteTentativas(chaveIp);

        if (adminUser.isEmpty() || adminPassword.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Acesso administrativo ainda não configurado no servidor. Defina ADMIN_USER e ADMIN_PASSWORD.");
        }

        if (usuarioInformado == null || usuarioInformado.isBlank() || senhaInformada == null || senhaInformada.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o usuário e a senha.");
        }

        boolean usuarioValido = comparacaoTempoConstante(adminUser, usuarioInformado.trim());
        boolean senhaValida = comparacaoTempoConstante(adminPassword, senhaInformada);

        if (!usuarioValido || !senhaValida) {
            registrarTentativaFalha(chaveIp);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha incorretos.");
        }

        tentativasFalhasPorIp.remove(chaveIp);

        long expiraEm = Instant.now().getEpochSecond() + expirationSeconds;
        String token = gerarTokenAssinado(adminUser, "ADMIN", expiraEm);

        return new AuthResponseDTO(
                token,
                adminUser,
                "Gestão — Jardim Sensorial ADEVITA",
                "ADMIN",
                expiraEm
        );
    }

    public boolean validarToken(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        String[] partes = token.trim().split("\\.");
        if (partes.length != 2) {
            return false;
        }

        try {
            String payloadBase64 = partes[0];
            byte[] assinaturaRecebida = Base64.getUrlDecoder().decode(partes[1]);
            byte[] assinaturaEsperada = assinarHmac(payloadBase64.getBytes(StandardCharsets.UTF_8));

            if (!MessageDigest.isEqual(assinaturaRecebida, assinaturaEsperada)) {
                return false;
            }

            String payload = new String(Base64.getUrlDecoder().decode(payloadBase64), StandardCharsets.UTF_8);
            String[] campos = payload.split("\\|");
            if (campos.length != 3) {
                return false;
            }

            String usuarioToken = campos[0];
            long expiraEm = Long.parseLong(campos[2]);

            if (Instant.now().getEpochSecond() >= expiraEm) {
                return false;
            }

            return !adminUser.isEmpty() && comparacaoTempoConstante(adminUser, usuarioToken);
        } catch (Exception e) {
            return false;
        }
    }

    private String gerarTokenAssinado(String usuario, String perfil, long expiraEm) {
        String payload = usuario + "|" + perfil + "|" + expiraEm;
        String payloadBase64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        byte[] assinatura = assinarHmac(payloadBase64.getBytes(StandardCharsets.UTF_8));
        String assinaturaBase64 = Base64.getUrlEncoder().withoutPadding().encodeToString(assinatura);
        return payloadBase64 + "." + assinaturaBase64;
    }

    private byte[] assinarHmac(byte[] dados) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALG);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALG));
            return mac.doFinal(dados);
        } catch (Exception e) {
            throw new IllegalStateException("Erro ao assinar token de autenticação.", e);
        }
    }

    private boolean comparacaoTempoConstante(String a, String b) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashA = digest.digest(a.getBytes(StandardCharsets.UTF_8));
            byte[] hashB = digest.digest(b.getBytes(StandardCharsets.UTF_8));
            return MessageDigest.isEqual(hashA, hashB);
        } catch (Exception e) {
            return false;
        }
    }

    private void verificarLimiteTentativas(String ip) {
        long agora = System.currentTimeMillis();
        List<Long> historico = tentativasFalhasPorIp.get(ip);
        if (historico == null) {
            return;
        }
        synchronized (historico) {
            historico.removeIf(ts -> (agora - ts) > JANELA_BLOQUEIO_MS);
            if (historico.size() >= MAX_TENTATIVAS_POR_MINUTO) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Muitas tentativas incorretas. Aguarde 1 minuto antes de tentar novamente.");
            }
        }
    }

    private void registrarTentativaFalha(String ip) {
        long agora = System.currentTimeMillis();
        List<Long> historico = tentativasFalhasPorIp.computeIfAbsent(ip, k -> new ArrayList<>());
        synchronized (historico) {
            historico.removeIf(ts -> (agora - ts) > JANELA_BLOQUEIO_MS);
            historico.add(agora);
        }
    }
}
