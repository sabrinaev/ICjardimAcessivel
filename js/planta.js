const urlParams = new URLSearchParams(window.location.search);
const idDaPlanta = urlParams.get("id");
const menuSuperior = document.getElementById("menuNavegacaoSuperior");

const API_URL = `${PLANTAE_AUTH.API_BASE}/plantas/${encodeURIComponent(idDaPlanta || "")}`;

const URL_PADRAO_LIBRAS = "https://www.youtube.com/@adevita_mg/videos";
const EMBED_PADRAO_ADEVITA = "https://www.youtube.com/embed/YF7M8lFVW-8?list=UUT542VZiJUddMIx3ddGPxJw";

const VIDEOS_LIBRAS_POR_PLANTA = {};

let plantaCarregada = null;

function converterUrlYoutubeParaEmbed(url) {
    if (!url || typeof url !== "string") {
        return EMBED_PADRAO_ADEVITA;
    }

    const link = url.trim();
    if (link === "" || link.includes("@adevita_mg")) {
        return EMBED_PADRAO_ADEVITA;
    }

    if (link.includes("youtube.com/embed/")) {
        return link;
    }

    const regexId = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = link.match(regexId);
    if (match && match[1]) {
        return `https://www.youtube.com/embed/${match[1]}`;
    }

    return EMBED_PADRAO_ADEVITA;
}

function formatarCampoOpcional(valor) {
    if (valor === null || valor === undefined) {
        return "Informação não registrada";
    }
    const texto = String(valor).trim();
    if (texto === "" || texto.toLowerCase() === "null" || texto.toLowerCase() === "undefined") {
        return "Informação não registrada";
    }
    return texto;
}

async function carregarDetalhesInformacoes() {
    PLANTAE_AUTH.renderizarMenuSuperior(menuSuperior, { pagina: "planta" });

    const mainElement = document.getElementById("conteudo-principal");
    if (mainElement) mainElement.setAttribute("aria-busy", "true");

    if (!idDaPlanta) {
        exibirMensagemErro();
        if (mainElement) mainElement.setAttribute("aria-busy", "false");
        return;
    }

    try {
        const resposta = await fetch(API_URL);
        if (!resposta.ok) {
            throw new Error("Planta inexistente.");
        }

        const planta = await resposta.json();
        plantaCarregada = planta;

        const imgEl = document.getElementById("imagemPlanta");
        if (imgEl) {
            const possuiImagemReal = Boolean(planta.imagemUrl && planta.imagemUrl.trim() !== "");
            imgEl.onerror = () => {
                imgEl.onerror = null;
                imgEl.src = "imagens/logo.png";
                imgEl.alt = "";
                imgEl.hidden = false;
            };
            imgEl.onload = () => {
                imgEl.hidden = false;
            };
            imgEl.alt = possuiImagemReal
                ? `${planta.nome || "Planta"} no Jardim Sensorial da ADEVITA`
                : "";
            imgEl.src = possuiImagemReal ? planta.imagemUrl.trim() : "imagens/logo.png";
        }

        document.getElementById("nomePlanta").textContent = formatarCampoOpcional(planta.nome);
        document.getElementById("nomeCientifico").textContent = formatarCampoOpcional(planta.nomeCientifico);
        document.getElementById("descricaoPlanta").textContent = formatarCampoOpcional(planta.descricao);
        document.getElementById("rega").textContent = formatarCampoOpcional(planta.rega);
        document.getElementById("poda").textContent = formatarCampoOpcional(planta.poda);
        document.getElementById("luminosidade").textContent = formatarCampoOpcional(planta.luminosidade);
        document.getElementById("familia").textContent = formatarCampoOpcional(planta.familia);

        configurarVideoLibras(planta);

        if (planta.nome) {
            document.title = `${planta.nome} | Plantae Acessível — Jardim Sensorial ADEVITA`;
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagemErro();
    } finally {
        if (mainElement) mainElement.setAttribute("aria-busy", "false");
    }
}

function configurarAudioDescricao() {
    const btnAudio = document.querySelector(".audioDescricao");
    if (!btnAudio) return;

    const textoInicialBotao = "Ouvir Audiodescrição";

    function atualizarBotaoAudio(falando) {
        btnAudio.setAttribute("aria-pressed", falando ? "true" : "false");
        btnAudio.textContent = falando ? "Parar Audiodescrição" : textoInicialBotao;
    }

    btnAudio.addEventListener("click", () => {
        if (!("speechSynthesis" in window)) {
            alert("Seu navegador não suporta síntese de voz para audiodescrição.");
            return;
        }

        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            atualizarBotaoAudio(false);
            return;
        }

        if (!plantaCarregada) return;

        const nome = formatarCampoOpcional(plantaCarregada.nome);
        const cientifico = formatarCampoOpcional(plantaCarregada.nomeCientifico);
        const descricao = formatarCampoOpcional(plantaCarregada.descricao);
        const rega = formatarCampoOpcional(plantaCarregada.rega);
        const poda = formatarCampoOpcional(plantaCarregada.poda);
        const luminosidade = formatarCampoOpcional(plantaCarregada.luminosidade);
        const familia = formatarCampoOpcional(plantaCarregada.familia);

        const roteiroLeitura =
            `Jardim Sensorial CREIA ADEVITA. Planta: ${nome}. ` +
            `Nome científico: ${cientifico}. ` +
            `Descrição: ${descricao}. ` +
            `Características e cuidados: ` +
            `Frequência de rega: ${rega}. ` +
            `Frequência de poda: ${poda}. ` +
            `Luminosidade: ${luminosidade}. ` +
            `Família botânica: ${familia}.`;

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(roteiroLeitura);
        utterance.lang = "pt-BR";
        utterance.rate = 1.0;

        utterance.onend = () => atualizarBotaoAudio(false);
        utterance.onerror = () => atualizarBotaoAudio(false);

        atualizarBotaoAudio(true);
        window.speechSynthesis.speak(utterance);
    });

    window.addEventListener("beforeunload", () => {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    });
}

function configurarVideoLibras(planta) {
    const iframeLibras = document.getElementById("videoLibrasPlanta");
    if (!iframeLibras) return;

    const urlEscolhida =
        (planta && (planta.videoLibrasUrl || planta.librasUrl)) ||
        VIDEOS_LIBRAS_POR_PLANTA[idDaPlanta] ||
        URL_PADRAO_LIBRAS;

    const urlEmbed = converterUrlYoutubeParaEmbed(urlEscolhida);
    if (iframeLibras.src !== urlEmbed) {
        try {
            if (iframeLibras.contentWindow && iframeLibras.contentWindow.location) {
                iframeLibras.contentWindow.location.replace(urlEmbed);
            } else {
                iframeLibras.src = urlEmbed;
            }
        } catch (_) {
            iframeLibras.src = urlEmbed;
        }
    }

    if (planta && planta.nome) {
        iframeLibras.title = `Vídeo em Libras sobre a planta ${planta.nome}`;
    }
}

function exibirMensagemErro() {
    const card = document.querySelector(".card");
    if (!card) return;

    card.textContent = "";

    const nomesDiv = document.createElement("div");
    nomesDiv.className = "nomes";

    const h2 = document.createElement("h2");
    h2.textContent = "Planta não encontrada";

    const p = document.createElement("p");
    p.textContent = "Não foi possível localizar as informações desta espécie no Jardim Sensorial.";

    nomesDiv.appendChild(h2);
    nomesDiv.appendChild(p);

    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "btn-pesquisar";
    botao.textContent = "Voltar ao Catálogo";
    botao.addEventListener("click", () => {
        window.location.href = "index.html";
    });

    card.appendChild(nomesDiv);
    card.appendChild(botao);
}

configurarAudioDescricao();
carregarDetalhesInformacoes();
