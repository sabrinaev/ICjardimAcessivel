package com.cefet.plantae_acessivel.dto;

import java.util.List;

public class LotePlantasResultadoDTO {

    private int totalRecebidas;
    private int cadastradas;
    private int atualizadas;
    private List<ItemLoteDTO> itens;

    public LotePlantasResultadoDTO() {
    }

    public LotePlantasResultadoDTO(int totalRecebidas, int cadastradas, int atualizadas, List<ItemLoteDTO> itens) {
        this.totalRecebidas = totalRecebidas;
        this.cadastradas = cadastradas;
        this.atualizadas = atualizadas;
        this.itens = itens;
    }

    public int getTotalRecebidas() {
        return totalRecebidas;
    }

    public void setTotalRecebidas(int totalRecebidas) {
        this.totalRecebidas = totalRecebidas;
    }

    public int getCadastradas() {
        return cadastradas;
    }

    public void setCadastradas(int cadastradas) {
        this.cadastradas = cadastradas;
    }

    public int getAtualizadas() {
        return atualizadas;
    }

    public void setAtualizadas(int atualizadas) {
        this.atualizadas = atualizadas;
    }

    public List<ItemLoteDTO> getItens() {
        return itens;
    }

    public void setItens(List<ItemLoteDTO> itens) {
        this.itens = itens;
    }

    public static class ItemLoteDTO {
        private Long id;
        private String nome;
        private String nomeCientifico;
        private String acao;
        private String caminhoNfc;

        public ItemLoteDTO() {
        }

        public ItemLoteDTO(Long id, String nome, String nomeCientifico, String acao) {
            this.id = id;
            this.nome = nome;
            this.nomeCientifico = nomeCientifico;
            this.acao = acao;
            this.caminhoNfc = "planta.html?id=" + id;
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

        public String getAcao() {
            return acao;
        }

        public void setAcao(String acao) {
            this.acao = acao;
        }

        public String getCaminhoNfc() {
            return caminhoNfc;
        }

        public void setCaminhoNfc(String caminhoNfc) {
            this.caminhoNfc = caminhoNfc;
        }
    }
}
