package com.cefet.plantae_acessivel.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ClimaTimoteoService {

    private static final Logger log = LoggerFactory.getLogger(ClimaTimoteoService.class);

    // Coordenadas de Timóteo-MG (ADEVITA / CREIA) via Open-Meteo (gratuito e sem chave)
    private static final String OPEN_METEO_URL =
            "https://api.open-meteo.com/v1/forecast"
                    + "?latitude=-19.5825&longitude=-42.6442"
                    + "&daily=precipitation_sum"
                    + "&past_days=14&forecast_days=2"
                    + "&timezone=America%2FSao_Paulo";

    private static final long CACHE_TTL_MS = 60L * 60L * 1000L; // 1 hora quando bem-sucedido
    private static final long COOLDOWN_FALHA_MS = 15L * 60L * 1000L; // 15 min de pausa se a API externa falhar
    private static final Pattern DAILY_BLOCK_PATTERN = Pattern.compile("\"daily\"\\s*:\\s*\\{([^}]*)\\}");
    private static final Pattern TIME_ARRAY_PATTERN = Pattern.compile("\"time\"\\s*:\\s*\\[([^\\]]*)\\]");
    private static final Pattern PRECIP_ARRAY_PATTERN = Pattern.compile("\"precipitation_sum\"\\s*:\\s*\\[([^\\]]*)\\]");

    private final boolean climaHabilitado;
    private final HttpClient httpClient;
    private final AtomicBoolean atualizandoEmBackground = new AtomicBoolean(false);

    private volatile Map<LocalDate, Double> cachePrecipitacao = Collections.emptyMap();
    private volatile long ultimoCarregamentoMs = 0L;
    private volatile long ultimaFalhaMs = 0L;

    public ClimaTimoteoService(@Value("${app.clima.habilitado:true}") boolean climaHabilitado) {
        this.climaHabilitado = climaHabilitado;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void aquecerCacheAoIniciar() {
        if (climaHabilitado) {
            dispararAtualizacaoAssincrona();
        }
    }

    public Map<LocalDate, Double> obterPrecipitacaoDiariaMm() {
        if (!climaHabilitado) {
            return Collections.emptyMap();
        }

        long agora = System.currentTimeMillis();
        boolean cacheValido = !cachePrecipitacao.isEmpty() && (agora - ultimoCarregamentoMs) < CACHE_TTL_MS;
        boolean emCooldownDeFalha = ultimaFalhaMs > 0L && (agora - ultimaFalhaMs) < COOLDOWN_FALHA_MS;

        if (!cacheValido && !emCooldownDeFalha) {
            dispararAtualizacaoAssincrona();
        }

        // Retorna imediatamente o cache em memória para manter o painel sempre instantâneo
        return cachePrecipitacao;
    }

    private void dispararAtualizacaoAssincrona() {
        if (!atualizandoEmBackground.compareAndSet(false, true)) {
            return;
        }
        CompletableFuture.runAsync(() -> {
            try {
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(OPEN_METEO_URL))
                        .timeout(Duration.ofSeconds(2))
                        .header("Accept", "application/json")
                        .GET()
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() == 200 && response.body() != null) {
                    Map<LocalDate, Double> parseado = extrairMapaDiario(response.body());
                    if (!parseado.isEmpty()) {
                        cachePrecipitacao = Collections.unmodifiableMap(parseado);
                        ultimoCarregamentoMs = System.currentTimeMillis();
                        ultimaFalhaMs = 0L;
                        return;
                    }
                }
                ultimaFalhaMs = System.currentTimeMillis();
            } catch (Exception e) {
                ultimaFalhaMs = System.currentTimeMillis();
                log.warn("Falha ao consultar clima de Timóteo-MG no Open-Meteo (cooldown 15 min ativado): {}", e.getMessage());
            } finally {
                atualizandoEmBackground.set(false);
            }
        });
    }

    static Map<LocalDate, Double> extrairMapaDiario(String json) {
        Map<LocalDate, Double> resultado = new LinkedHashMap<>();
        if (json == null || json.isBlank()) {
            return resultado;
        }

        Matcher dailyMatcher = DAILY_BLOCK_PATTERN.matcher(json);
        if (!dailyMatcher.find()) {
            return resultado;
        }
        String dailySection = dailyMatcher.group(1);

        Matcher timeMatcher = TIME_ARRAY_PATTERN.matcher(dailySection);
        Matcher precipMatcher = PRECIP_ARRAY_PATTERN.matcher(dailySection);
        if (!timeMatcher.find() || !precipMatcher.find()) {
            return resultado;
        }

        String[] datasBrutas = timeMatcher.group(1).split(",");
        String[] valoresBrutos = precipMatcher.group(1).split(",");
        int limite = Math.min(datasBrutas.length, valoresBrutos.length);

        for (int i = 0; i < limite; i++) {
            String dataStr = datasBrutas[i].replace("\"", "").trim();
            String valorStr = valoresBrutos[i].trim();
            if (dataStr.isEmpty() || valorStr.isEmpty() || "null".equalsIgnoreCase(valorStr)) {
                continue;
            }
            try {
                LocalDate data = LocalDate.parse(dataStr);
                double mm = Double.parseDouble(valorStr);
                resultado.put(data, mm);
            } catch (Exception ignored) {
            }
        }
        return resultado;
    }
}
