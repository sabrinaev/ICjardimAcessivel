package com.cefet.plantae_acessivel.dto;

import com.cefet.plantae_acessivel.entity.Planta;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;
import java.time.ZoneId;

public class PlantaDTO {

    private static final ZoneId ZONA_BR = ZoneId.of("America/Sao_Paulo");

    private Long id;

    @NotBlank(message = "O nome popular da planta é obrigatório.")
    private String nome;

    @NotBlank(message = "O nome científico é obrigatório.")
    private String nomeCientifico;

    @NotBlank(message = "A descrição da planta é obrigatória.")
    private String descricao;

    private String rega;
    private String poda;
    private String luminosidade;
    private String familia;
    private String imagemUrl;
    private String videoLibrasUrl;

    private Integer intervaloRegaDias;
    private Boolean recebeChuva;
    private LocalDate dataUltimaRega;
    private LocalDate dataProximaRega;
    private String origemUltimaRega;
    private boolean regaPendente;

    private Long jardimId;

    public PlantaDTO() {
    }

    public PlantaDTO(Planta entity) {
        this.id = entity.getId();
        this.nome = entity.getNome();
        this.nomeCientifico = entity.getNomeCientifico();
        this.descricao = entity.getDescricao();
        this.rega = entity.getRega();
        this.poda = entity.getPoda();
        this.luminosidade = entity.getLuminosidade();
        this.familia = entity.getFamilia();
        this.imagemUrl = entity.getImagemUrl();
        this.videoLibrasUrl = entity.getVideoLibrasUrl();
        this.intervaloRegaDias = entity.getIntervaloRegaDias();
        this.recebeChuva = entity.getRecebeChuva() != null ? entity.getRecebeChuva() : Boolean.TRUE;
        this.dataUltimaRega = entity.getDataUltimaRega();
        this.dataProximaRega = entity.getDataProximaRega();
        this.origemUltimaRega = entity.getOrigemUltimaRega();

        LocalDate hoje = LocalDate.now(ZONA_BR);
        this.regaPendente = this.intervaloRegaDias != null
                && this.intervaloRegaDias > 0
                && (this.dataProximaRega == null || !this.dataProximaRega.isAfter(hoje));

        if (entity.getJardim() != null) {
            this.jardimId = entity.getJardim().getId();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getNomeCientifico() {
        return nomeCientifico;
    }

    public void setNomeCientifico(String nomeCientifico) {
        this.nomeCientifico = nomeCientifico;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public String getRega() {
        return rega;
    }

    public void setRega(String rega) {
        this.rega = rega;
    }

    public String getPoda() {
        return poda;
    }

    public void setPoda(String poda) {
        this.poda = poda;
    }

    public String getLuminosidade() {
        return luminosidade;
    }

    public void setLuminosidade(String luminosidade) {
        this.luminosidade = luminosidade;
    }

    public String getFamilia() {
        return familia;
    }

    public void setFamilia(String familia) {
        this.familia = familia;
    }

    public String getImagemUrl() {
        return imagemUrl;
    }

    public void setImagemUrl(String imagemUrl) {
        this.imagemUrl = imagemUrl;
    }

    public String getVideoLibrasUrl() {
        return videoLibrasUrl;
    }

    public void setVideoLibrasUrl(String videoLibrasUrl) {
        this.videoLibrasUrl = videoLibrasUrl;
    }

    public Integer getIntervaloRegaDias() {
        return intervaloRegaDias;
    }

    public void setIntervaloRegaDias(Integer intervaloRegaDias) {
        this.intervaloRegaDias = intervaloRegaDias;
    }

    public Boolean getRecebeChuva() {
        return recebeChuva;
    }

    public void setRecebeChuva(Boolean recebeChuva) {
        this.recebeChuva = recebeChuva;
    }

    public LocalDate getDataUltimaRega() {
        return dataUltimaRega;
    }

    public void setDataUltimaRega(LocalDate dataUltimaRega) {
        this.dataUltimaRega = dataUltimaRega;
    }

    public LocalDate getDataProximaRega() {
        return dataProximaRega;
    }

    public void setDataProximaRega(LocalDate dataProximaRega) {
        this.dataProximaRega = dataProximaRega;
    }

    public String getOrigemUltimaRega() {
        return origemUltimaRega;
    }

    public void setOrigemUltimaRega(String origemUltimaRega) {
        this.origemUltimaRega = origemUltimaRega;
    }

    public boolean isRegaPendente() {
        return regaPendente;
    }

    public void setRegaPendente(boolean regaPendente) {
        this.regaPendente = regaPendente;
    }

    public Long getJardimId() {
        return jardimId;
    }

    public void setJardimId(Long jardimId) {
        this.jardimId = jardimId;
    }
}
