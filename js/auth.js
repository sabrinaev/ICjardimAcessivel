// ======================================================
// MÓDULO COMPARTILHADO DE SESSÃO, API E NAVEGAÇÃO
// ======================================================
const PLANTAE_AUTH = (() => {
    const API_BASE = window.PLANTAE_API_BASE || "https://icjardimacessivel.onrender.com/api";
    const CHAVE_TOKEN = "plantae_auth_token";
    const CHAVE_EXPIRA = "plantae_auth_exp";
    const CHAVE_NOME = "plantae_auth_nome";

    function obterToken() {
        const token = localStorage.getItem(CHAVE_TOKEN);
        const expStr = localStorage.getItem(CHAVE_EXPIRA);
        if (!token) return null;

        if (expStr) {
            const exp = Number(expStr);
            const agoraSegundos = Math.floor(Date.now() / 1000);
            if (!Number.isNaN(exp) && agoraSegundos >= exp) {
                limparSessaoLocal();
                return null;
            }
        }
        return token;
    }

    function estaLogado() {
        return Boolean(obterToken());
    }

    function salvarSessao(dados) {
        limparSessaoLocal();
        if (dados && dados.token) {
            localStorage.setItem(CHAVE_TOKEN, dados.token);
            if (dados.expiraEm) {
                localStorage.setItem(CHAVE_EXPIRA, String(dados.expiraEm));
            }
            if (dados.nome) {
                localStorage.setItem(CHAVE_NOME, dados.nome);
            }
        }
    }

    function limparSessaoLocal() {
        localStorage.removeItem(CHAVE_TOKEN);
        localStorage.removeItem(CHAVE_EXPIRA);
        localStorage.removeItem(CHAVE_NOME);
        // Remove chaves antigas para não sobrar estado legado em dispositivos compartilhados
        localStorage.removeItem("usuarioLogado");
        localStorage.removeItem("nomeUsuario");
        localStorage.removeItem("perfil");
    }

    function encerrarSessao(destino = "index.html") {
        limparSessaoLocal();
        window.location.replace(destino);
    }

    async function exigirAutenticacao() {
        if (!estaLogado()) {
            limparSessaoLocal();
            window.location.replace("login.html");
            return false;
        }

        try {
            const resp = await fetch(`${API_BASE}/auth/sessao`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${obterToken()}`
                }
            });
            if (resp.status === 401 || resp.status === 403) {
                limparSessaoLocal();
                window.location.replace("login.html?expirado=1");
                return false;
            }
        } catch (erro) {
            // Caso esteja acordando o Render (cold start), mantém o token local até a próxima ação
            console.warn("Verificação de sessão aguardando resposta do servidor:", erro);
        }
        return true;
    }

    async function fetchAutenticado(caminhoOuUrl, opcoes = {}) {
        const token = obterToken();
        if (!token) {
            limparSessaoLocal();
            window.location.replace("login.html");
            throw new Error("Sessão não autenticada.");
        }

        const url = caminhoOuUrl.startsWith("http")
            ? caminhoOuUrl
            : `${API_BASE}${caminhoOuUrl.startsWith("/") ? "" : "/"}${caminhoOuUrl}`;

        const headers = new Headers(opcoes.headers || {});
        headers.set("Authorization", `Bearer ${token}`);
        if (opcoes.body && !headers.has("Content-Type")) {
            headers.set("Content-Type", "application/json");
        }

        const resposta = await fetch(url, {
            ...opcoes,
            headers
        });

        if (resposta.status === 401 || resposta.status === 403) {
            limparSessaoLocal();
            window.location.replace("login.html?expirado=1");
            throw new Error("Sessão expirada. Faça login novamente.");
        }

        return resposta;
    }

    function formatarDataBr(isoDate) {
        if (!isoDate || typeof isoDate !== "string") return "Sem data";
        const partes = isoDate.split("-");
        if (partes.length === 3) {
            return `${partes[2]}/${partes[1]}/${partes[0]}`;
        }
        return isoDate;
    }

    /**
     * Renderiza os botões do cabeçalho conforme o estado da sessão:
     * - Deslogado: "Catálogo" (se fora do index) e "Gestão" discreto (se fora do login)
     * - Logado: "Catálogo" (se fora do index), "Painel de Gestão" (se fora do painel) e "Sair"
     */
    function renderizarMenuSuperior(navEl, contexto = {}) {
        if (!navEl) return;
        navEl.textContent = "";
        navEl.hidden = false;

        const paginaAtual = contexto.pagina || "";
        const logado = estaLogado();

        if (paginaAtual !== "catalogo") {
            const linkCatalogo = document.createElement("a");
            linkCatalogo.href = "index.html";
            linkCatalogo.textContent = "Catálogo";
            navEl.appendChild(linkCatalogo);
        }

        if (logado) {
            if (paginaAtual !== "painel") {
                const linkPainel = document.createElement("a");
                linkPainel.href = "menuUsuario.html";
                linkPainel.textContent = "Painel de Gestão";
                navEl.appendChild(linkPainel);
            }

            const btnSair = document.createElement("button");
            btnSair.type = "button";
            btnSair.className = "btn-sair-header";
            btnSair.textContent = "Sair";
            btnSair.addEventListener("click", () => encerrarSessao("index.html"));
            navEl.appendChild(btnSair);
        } else if (paginaAtual !== "login") {
            const linkGestao = document.createElement("a");
            linkGestao.href = "login.html";
            linkGestao.textContent = "Gestão";
            linkGestao.setAttribute("aria-label", "Gestão — acesso restrito para equipe");
            navEl.appendChild(linkGestao);
        }
    }

    return {
        API_BASE,
        obterToken,
        estaLogado,
        salvarSessao,
        limparSessaoLocal,
        encerrarSessao,
        exigirAutenticacao,
        fetchAutenticado,
        formatarDataBr,
        renderizarMenuSuperior
    };
})();
