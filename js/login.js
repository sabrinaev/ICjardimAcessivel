const formLogin = document.getElementById("formLogin");
const inputUsuario = document.getElementById("usuario");
const inputSenha = document.getElementById("senha");
const btnMostrarSenha = document.getElementById("btnMostrarSenha");
const btnEntrar = document.getElementById("btnEntrar");
const mensagemLogin = document.getElementById("mensagemLogin");
const menuSuperior = document.getElementById("menuNavegacaoSuperior");

function exibirErroLogin(texto, campoParaFoco = null) {
    if (mensagemLogin) {
        mensagemLogin.textContent = texto;
        mensagemLogin.hidden = false;
    }
    if (campoParaFoco) {
        campoParaFoco.setAttribute("aria-invalid", "true");
        campoParaFoco.focus();
    }
}

function limparErroLogin() {
    if (mensagemLogin) {
        mensagemLogin.textContent = "";
        mensagemLogin.hidden = true;
    }
    if (inputUsuario) inputUsuario.removeAttribute("aria-invalid");
    if (inputSenha) inputSenha.removeAttribute("aria-invalid");
}

document.addEventListener("DOMContentLoaded", () => {
    if (PLANTAE_AUTH.estaLogado()) {
        window.location.replace("menuUsuario.html");
        return;
    }

    PLANTAE_AUTH.limparSessaoLocal();
    PLANTAE_AUTH.renderizarMenuSuperior(menuSuperior, { pagina: "login" });

    const params = new URLSearchParams(window.location.search);
    if (params.get("expirado") === "1") {
        exibirErroLogin("Sua sessão expirou. Informe usuário e senha novamente para continuar.");
    }
});

if (inputUsuario) {
    inputUsuario.addEventListener("input", limparErroLogin);
}
if (inputSenha) {
    inputSenha.addEventListener("input", limparErroLogin);
}

if (btnMostrarSenha && inputSenha) {
    btnMostrarSenha.addEventListener("click", () => {
        const mostrando = inputSenha.type === "text";
        inputSenha.type = mostrando ? "password" : "text";
        btnMostrarSenha.setAttribute("aria-pressed", mostrando ? "false" : "true");
        btnMostrarSenha.setAttribute("aria-label", mostrando ? "Mostrar senha" : "Ocultar senha");
        btnMostrarSenha.textContent = mostrando ? "Mostrar" : "Ocultar";
    });
}

if (formLogin) {
    formLogin.addEventListener("submit", async (event) => {
        event.preventDefault();
        limparErroLogin();

        const usuario = inputUsuario ? inputUsuario.value.trim() : "";
        const senha = inputSenha ? inputSenha.value : "";

        if (!usuario) {
            exibirErroLogin("Informe o usuário institucional.", inputUsuario);
            return;
        }
        if (!senha) {
            exibirErroLogin("Informe a senha de acesso.", inputSenha);
            return;
        }

        try {
            formLogin.setAttribute("aria-busy", "true");
            if (btnEntrar) {
                btnEntrar.disabled = true;
                btnEntrar.textContent = "Verificando acesso...";
            }

            const resposta = await fetch(`${PLANTAE_AUTH.API_BASE}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ usuario, senha })
            });

            if (resposta.ok) {
                const dados = await resposta.json();
                PLANTAE_AUTH.salvarSessao(dados);
                window.location.replace("menuUsuario.html");
                return;
            }

            if (resposta.status === 429) {
                exibirErroLogin("Muitas tentativas incorretas. Aguarde 1 minuto e tente novamente.");
            } else if (resposta.status === 503) {
                exibirErroLogin("O acesso administrativo ainda não foi configurado nas variáveis de ambiente do servidor.");
            } else {
                exibirErroLogin("Usuário ou senha incorretos. Verifique os dados informados.", inputSenha);
            }
        } catch (erro) {
            console.error("Erro de conexão ao autenticar:", erro);
            exibirErroLogin("Não foi possível conectar ao servidor (o serviço pode estar iniciando). Aguarde alguns segundos e tente novamente.");
        } finally {
            formLogin.setAttribute("aria-busy", "false");
            if (btnEntrar) {
                btnEntrar.disabled = false;
                btnEntrar.textContent = "Entrar no Painel de Gestão";
            }
        }
    });
}
