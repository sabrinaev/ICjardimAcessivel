package com.cefet.plantae_acessivel.dto;

import java.util.List;

public class PainelCuidadosDTO {

    private ClimaResumoDTO clima;
    private List<PlantaDTO> regasPendentes;
    private List<PlantaDTO> proximasRegas;
    private List<TarefaDTO> tarefas;
    private List<ManutencaoDTO> historicoManutencoes;

    public PainelCuidadosDTO() {
    }

    public ClimaResumoDTO getClima() {
        return clima;
    }

    public void setClima(ClimaResumoDTO clima) {
        this.clima = clima;
    }

    public List<PlantaDTO> getRegasPendentes() {
        return regasPendentes;
    }

    public void setRegasPendentes(List<PlantaDTO> regasPendentes) {
        this.regasPendentes = regasPendentes;
    }

    public List<PlantaDTO> getProximasRegas() {
        return proximasRegas;
    }

    public void setProximasRegas(List<PlantaDTO> proximasRegas) {
        this.proximasRegas = proximasRegas;
    }

    public List<TarefaDTO> getTarefas() {
        return tarefas;
    }

    public void setTarefas(List<TarefaDTO> tarefas) {
        this.tarefas = tarefas;
    }

    public List<ManutencaoDTO> getHistoricoManutencoes() {
        return historicoManutencoes;
    }

    public void setHistoricoManutencoes(List<ManutencaoDTO> historicoManutencoes) {
        this.historicoManutencoes = historicoManutencoes;
    }
}
