package com.cefet.plantae_acessivel.dto;

public class AuthResponseDTO {

    private String token;
    private String usuario;
    private String nome;
    private String perfil;
    private long expiraEm;

    public AuthResponseDTO() {
    }

    public AuthResponseDTO(String token, String usuario, String nome, String perfil, long expiraEm) {
        this.token = token;
        this.usuario = usuario;
        this.nome = nome;
        this.perfil = perfil;
        this.expiraEm = expiraEm;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getPerfil() {
        return perfil;
    }

    public void setPerfil(String perfil) {
        this.perfil = perfil;
    }

    public long getExpiraEm() {
        return expiraEm;
    }

    public void setExpiraEm(long expiraEm) {
        this.expiraEm = expiraEm;
    }
}
