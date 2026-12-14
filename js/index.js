const divListaPlantas = document.getElementById("listaPlantas");
const inputPesquisa = document.getElementById("pesquisa");
const formPesquisa = document.getElementById("formPesquisa");
const statusPesquisa = document.getElementById("statusPesquisa");
const mainContainer = document.getElementById("conteudo-principal");
const menuSuperior = document.getElementById("menuNavegacaoSuperior");

const API_PLANTAS = `${PLANTAE_AUTH.API_BASE}/plantas`;

function debounce(funcao, atrasoMs) {
    let temporizador;
    return function (...args) {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => funcao.apply(this, args), atrasoMs);
    };
}

function anunciarParaLeitorDeTela(mensagem) {
    if (statusPesquisa) {
        statusPesquisa.textContent = mensagem;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    PLANTAE_AUTH.renderizarMenuSuperior(menuSuperior, { pagina: "catalogo" });

    const params = new URLSearchParams(window.location.search);
    const termoUrl = params.get("pesquisa") || "";
    if (inputPesquisa && termoUrl) {
        inputPesquisa.value = termoUrl;
    }
    buscarPlantasDoServidor(termoUrl);
});

async function buscarPlantasDoServidor(termoPesquisa = "") {
    if (!divListaPlantas) return;

    try {
        if (mainContainer) mainContainer.setAttribute("aria-busy", "true");
        divListaPlantas.setAttribute("aria-busy", "true");

        let url = API_PLANTAS;
        const termo = termoPesquisa.trim();
        if (termo !== "") {
            url += `?pesquisa=${encodeURIComponent(termo)}`;
        }

        const resposta = await fetch(url);
        if (!resposta.ok) {
            throw new Error("Erro ao buscar plantas.");
        }

        const plantas = await resposta.json();
        renderizarCatalogo(Array.isArray(plantas) ? plantas : []);
    } catch (erro) {
        console.error("Erro ao carregar catálogo:", erro);
        divListaPlantas.textContent = "";

        const alerta = document.createElement("p");
        alerta.className = "mensagem-erro";
        alerta.setAttribute("role", "alert");
        alerta.textContent = "Não foi possível carregar o catálogo no momento. Verifique sua conexão e tente novamente.";
        divListaPlantas.appendChild(alerta);

        anunciarParaLeitorDeTela("Erro ao carregar o catálogo de plantas.");
    } finally {
        if (mainContainer) mainContainer.setAttribute("aria-busy", "false");
        divListaPlantas.setAttribute("aria-busy", "false");
    }
}

function renderizarCatalogo(plantas) {
    divListaPlantas.textContent = "";

    if (plantas.length === 0) {
        const vazio = document.createElement("p");
        vazio.className = "mensagem-status";
        vazio.textContent = "Nenhuma planta encontrada no Jardim Sensorial para esta busca.";
        divListaPlantas.appendChild(vazio);
        anunciarParaLeitorDeTela("Nenhuma planta encontrada.");
        return;
    }

    const total = plantas.length;
    anunciarParaLeitorDeTela(`${total} ${total === 1 ? "planta encontrada" : "plantas encontradas"}.`);

    plantas.forEach(planta => {
        const nomePlanta = planta.nome || "Planta sem identificação";
        const nomeCientifico = planta.nomeCientifico || "Nome científico não registrado";
        const possuiImagemReal = Boolean(planta.imagemUrl && planta.imagemUrl.trim() !== "");
        const destinoPlanta = `planta.html?id=${encodeURIComponent(planta.id)}`;
        const idCientifico = `cientifico-planta-${planta.id}`;

        const cardArticle = document.createElement("article");
        cardArticle.className = "card-planta";

        const img = document.createElement("img");
        img.src = possuiImagemReal ? planta.imagemUrl.trim() : "imagens/logo.png";
        // Miniatura decorativa no card para evitar que o TalkBack repita o nome da planta antes do cabeçalho
        img.alt = "";
        img.loading = "lazy";
        img.addEventListener("error", () => {
            img.src = "imagens/logo.png";
            img.alt = "";
        });

        const h3 = document.createElement("h3");
        const linkPlanta = document.createElement("a");
        linkPlanta.href = destinoPlanta;
        linkPlanta.className = "link-card-planta";
        linkPlanta.textContent = nomePlanta;
        linkPlanta.setAttribute("aria-describedby", idCientifico);
        h3.appendChild(linkPlanta);

        const pCientifico = document.createElement("p");
        pCientifico.id = idCientifico;
        const emCientifico = document.createElement("em");
        emCientifico.setAttribute("lang", "la");
        emCientifico.textContent = nomeCientifico;
        pCientifico.appendChild(emCientifico);

        const ctaVisual = document.createElement("span");
        ctaVisual.className = "btn-pesquisar saberMais";
        ctaVisual.setAttribute("aria-hidden", "true");
        ctaVisual.textContent = "Saber Mais";

        cardArticle.addEventListener("click", (evento) => {
            const selecaoTexto = window.getSelection && window.getSelection().toString();
            if (selecaoTexto) return;
            if (!evento.target.closest("a")) {
                linkPlanta.click();
            }
        });

        cardArticle.appendChild(img);
        cardArticle.appendChild(h3);
        cardArticle.appendChild(pCientifico);
        cardArticle.appendChild(ctaVisual);

        divListaPlantas.appendChild(cardArticle);
    });
}

if (formPesquisa) {
    formPesquisa.addEventListener("submit", (event) => {
        event.preventDefault();
        buscarPlantasDoServidor(inputPesquisa ? inputPesquisa.value : "");
    });
}

if (inputPesquisa) {
    const pesquisarComDebounce = debounce(() => {
        buscarPlantasDoServidor(inputPesquisa.value);
    }, 450);

    inputPesquisa.addEventListener("input", pesquisarComDebounce);
}
