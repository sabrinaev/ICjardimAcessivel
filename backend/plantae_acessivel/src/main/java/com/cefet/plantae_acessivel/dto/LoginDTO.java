package com.cefet.plantae_acessivel.dto;

import jakarta.validation.constraints.NotBlank;

public class LoginDTO {

    private String usuario;

    // Mantido apenas para compatibilidade caso algum cliente antigo envie o campo "cpf"
    private String cpf;

    @NotBlank(message = "A senha é obrigatória para o login.")
    private String senha;

    public String getUsuarioEfetivo() {
        if (usuario != null && !usuario.trim().isEmpty()) {
            return usuario.trim();
        }
        if (cpf != null && !cpf.trim().isEmpty()) {
            return cpf.trim();
        }
        return "";
    }

    public String getUsuario() {
        return usuario;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        this.cpf = cpf;
    }

    public String getSenha() {
        return senha;
    }

    public void setSenha(String senha) {
        this.senha = senha;
    }
}
