package com.cefet.plantae_acessivel.dto;

import java.time.LocalDate;

public class ClimaResumoDTO {

    private boolean disponivel;
    private double limiarChuvaMm;
    private double chuvaHojeMm;
    private double chuvaUltimas48hMm;
    private LocalDate ultimaChuvaSignificativaData;
    private Double ultimaChuvaSignificativaMm;
    private int plantasReagendadasAutomaticamente;
    private String mensagem;

    public ClimaResumoDTO() {
    }

    public boolean isDisponivel() {
        return disponivel;
    }

    public void setDisponivel(boolean disponivel) {
        this.disponivel = disponivel;
    }

    public double getLimiarChuvaMm() {
        return limiarChuvaMm;
    }

    public void setLimiarChuvaMm(double limiarChuvaMm) {
        this.limiarChuvaMm = limiarChuvaMm;
    }

    public double getChuvaHojeMm() {
        return chuvaHojeMm;
    }

    public void setChuvaHojeMm(double chuvaHojeMm) {
        this.chuvaHojeMm = chuvaHojeMm;
    }

    public double getChuvaUltimas48hMm() {
        return chuvaUltimas48hMm;
    }

    public void setChuvaUltimas48hMm(double chuvaUltimas48hMm) {
        this.chuvaUltimas48hMm = chuvaUltimas48hMm;
    }

    public LocalDate getUltimaChuvaSignificativaData() {
        return ultimaChuvaSignificativaData;
    }

    public void setUltimaChuvaSignificativaData(LocalDate ultimaChuvaSignificativaData) {
        this.ultimaChuvaSignificativaData = ultimaChuvaSignificativaData;
    }

    public Double getUltimaChuvaSignificativaMm() {
        return ultimaChuvaSignificativaMm;
    }

    public void setUltimaChuvaSignificativaMm(Double ultimaChuvaSignificativaMm) {
        this.ultimaChuvaSignificativaMm = ultimaChuvaSignificativaMm;
    }

    public int getPlantasReagendadasAutomaticamente() {
        return plantasReagendadasAutomaticamente;
    }

    public void setPlantasReagendadasAutomaticamente(int plantasReagendadasAutomaticamente) {
        this.plantasReagendadasAutomaticamente = plantasReagendadasAutomaticamente;
    }

    public String getMensagem() {
        return mensagem;
    }

    public void setMensagem(String mensagem) {
        this.mensagem = mensagem;
    }
}
