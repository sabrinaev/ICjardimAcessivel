package com.cefet.plantae_acessivel.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "tb_planta")
public class Planta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false, unique = true)
    private String nomeCientifico;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descricao;

    private String rega;
    private String poda;
    private String luminosidade;
    private String familia;

    @Column(length = 1000)
    private String imagemUrl;

    @Column(length = 1000)
    private String videoLibrasUrl;

    // Campos de automação do ciclo de rega no Jardim Sensorial da ADEVITA
    private Integer intervaloRegaDias;

    private Boolean recebeChuva = Boolean.TRUE;

    private LocalDate dataUltimaRega;

    private LocalDate dataProximaRega;

    @Column(length = 30)
    private String origemUltimaRega;

    // Opcional: mantido nullable apenas para compatibilidade legada no banco
    @ManyToOne
    @JoinColumn(name = "jardim_id", nullable = true)
    private Jardim jardim;

    public Planta() {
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

    public Jardim getJardim() {
        return jardim;
    }

    public void setJardim(Jardim jardim) {
        this.jardim = jardim;
    }
}
