const API_PLANTAS = `${PLANTAE_AUTH.API_BASE}/plantas`;

const formCadastro = document.getElementById("formCadastro");
const formPesquisa = document.getElementById("formPesquisa");
const inputPesquisa = document.getElementById("pesquisa");
const listaPlantasDiv = document.getElementById("listaPlantas");
const btnSubmit = document.getElementById("btnConfirmarPlanta");
const secaoCadastroPlanta = document.getElementById("secaoCadastroPlanta");
const tituloCadastro = document.getElementById("tituloCadastro");
const btnAbrirCadastro = document.getElementById("btnAbrirCadastro");
const btnCancelarCadastro = document.getElementById("btnCancelarCadastro");
const feedbackDiv = document.getElementById("feedbackAdminPlanta");
const menuSuperior = document.getElementById("menuNavegacaoSuperior");

let plantaEmEdicaoId = null;

function exibirFeedback(mensagem, isErro = false) {
    if (!feedbackDiv) return;
    feedbackDiv.className = isErro ? "alerta-feedback" : "alerta-sucesso";
    feedbackDiv.textContent = mensagem;
    feedbackDiv.hidden = false;
}

function limparFeedback() {
    if (!feedbackDiv) return;
    feedbackDiv.textContent = "";
    feedbackDiv.hidden = true;
}

function debounce(fn, ms) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
}

document.addEventListener("DOMContentLoaded", async () => {
    const autorizado = await PLANTAE_AUTH.exigirAutenticacao();
    if (!autorizado) return;

    PLANTAE_AUTH.renderizarMenuSuperior(menuSuperior, { pagina: "plantas-admin" });
    await carregarPlantas();
});

if (btnAbrirCadastro) {
    btnAbrirCadastro.addEventListener("click", () => {
        limparFeedback();
        plantaEmEdicaoId = null;
        formCadastro.reset();
        document.getElementById("recebeChuva").checked = true;
        tituloCadastro.textContent = "Cadastrar Nova Planta";
        btnSubmit.textContent = "Confirmar Cadastro";

        secaoCadastroPlanta.hidden = false;
        document.getElementById("nome").focus();
    });
}

if (btnCancelarCadastro) {
    btnCancelarCadastro.addEventListener("click", () => {
        plantaEmEdicaoId = null;
        formCadastro.reset();
        secaoCadastroPlanta.hidden = true;
    });
}

async function carregarPlantas(termoPesquisa = "") {
    if (!listaPlantasDiv) return;

    try {
        listaPlantasDiv.setAttribute("aria-busy", "true");

        let url = API_PLANTAS;
        const termo = termoPesquisa.trim();
        if (termo !== "") {
            url += `?pesquisa=${encodeURIComponent(termo)}`;
        }

        const resposta = await fetch(url);
        if (!resposta.ok) throw new Error("Erro ao buscar plantas.");

        const plantas = await resposta.json();
        listaPlantasDiv.textContent = "";

        if (!Array.isArray(plantas) || plantas.length === 0) {
            const p = document.createElement("p");
            p.className = "mensagem-status";
            p.textContent = termo
                ? "Nenhuma planta encontrada para esta pesquisa."
                : "Nenhuma planta cadastrada ainda no Jardim Sensorial.";
            listaPlantasDiv.appendChild(p);
            return;
        }

        plantas.forEach(planta => {
            listaPlantasDiv.appendChild(criarItemPlantaAdmin(planta));
        });
    } catch (erro) {
        console.error("Erro ao listar plantas:", erro);
        listaPlantasDiv.textContent = "";
        const p = document.createElement("p");
        p.className = "mensagem-erro";
        p.setAttribute("role", "alert");
        p.textContent = "Erro ao carregar as plantas do servidor.";
        listaPlantasDiv.appendChild(p);
    } finally {
        listaPlantasDiv.setAttribute("aria-busy", "false");
    }
}

function criarItemPlantaAdmin(planta) {
    const item = document.createElement("div");
    item.className = "planta-item";

    const conteudo = document.createElement("div");
    conteudo.className = "item-conteudo";

    const titulo = document.createElement("strong");
    titulo.textContent = `#${planta.id} — ${planta.nome || "Sem nome"} `;
    conteudo.appendChild(titulo);

    const em = document.createElement("em");
    em.setAttribute("lang", "la");
    em.textContent = `(${planta.nomeCientifico || "Sem nome científico"})`;
    conteudo.appendChild(em);

    const infoRega = document.createElement("small");
    infoRega.className = "item-subtexto";
    if (planta.intervaloRegaDias && planta.intervaloRegaDias > 0) {
        const tipoLocal = planta.recebeChuva === false ? "Área coberta" : "Canteiro aberto (recebe chuva)";
        const proxFmt = planta.dataProximaRega
            ? PLANTAE_AUTH.formatarDataBr(planta.dataProximaRega)
            : "hoje";
        infoRega.textContent = `Ciclo de rega: a cada ${planta.intervaloRegaDias} dia(s) | ${tipoLocal} | Próxima: ${proxFmt}`;
    } else {
        infoRega.textContent = `Rega informativa: ${planta.rega || "Sem card automático"}`;
    }
    conteudo.appendChild(infoRega);

    const urlNfcCompleta = new URL(`planta.html?id=${planta.id}`, window.location.href).href;
    const infoNfc = document.createElement("small");
    infoNfc.className = "item-localizacao";
    infoNfc.textContent = `URL NFC: planta.html?id=${planta.id}`;
    conteudo.appendChild(infoNfc);

    const acoes = document.createElement("div");
    acoes.className = "acoes";

    const btnCopiarNfc = document.createElement("button");
    btnCopiarNfc.type = "button";
    btnCopiarNfc.className = "btn-secundario";
    btnCopiarNfc.textContent = "Copiar NFC";
    btnCopiarNfc.setAttribute("aria-label", `Copiar link NFC de ${planta.nome}`);
    btnCopiarNfc.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(urlNfcCompleta);
            exibirFeedback(`Link NFC copiado para ${planta.nome}: ${urlNfcCompleta}`);
        } catch {
            exibirFeedback(`Link NFC de ${planta.nome}: ${urlNfcCompleta}`);
        }
    });

    const btnVer = document.createElement("button");
    btnVer.type = "button";
    btnVer.className = "btn-ver";
    btnVer.textContent = "Ver";
    btnVer.setAttribute("aria-label", `Ver página pública de ${planta.nome}`);
    btnVer.addEventListener("click", () => {
        window.location.href = `planta.html?id=${encodeURIComponent(planta.id)}`;
    });

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn-editar";
    btnEditar.textContent = "Editar";
    btnEditar.setAttribute("aria-label", `Editar planta ${planta.nome}`);
    btnEditar.addEventListener("click", () => prepararEdicao(planta.id));

    const btnExcluir = document.createElement("button");
    btnExcluir.type = "button";
    btnExcluir.className = "btn-excluir";
    btnExcluir.textContent = "Excluir";
    btnExcluir.setAttribute("aria-label", `Excluir planta ${planta.nome}`);
    btnExcluir.addEventListener("click", () => excluirPlanta(planta.id, planta.nome));

    acoes.appendChild(btnCopiarNfc);
    acoes.appendChild(btnVer);
    acoes.appendChild(btnEditar);
    acoes.appendChild(btnExcluir);

    item.appendChild(conteudo);
    item.appendChild(acoes);
    return item;
}

async function prepararEdicao(id) {
    limparFeedback();
    try {
        const resposta = await fetch(`${API_PLANTAS}/${encodeURIComponent(id)}`);
        if (!resposta.ok) throw new Error("Planta não encontrada.");
        const planta = await resposta.json();

        document.getElementById("nome").value = planta.nome || "";
        document.getElementById("cientifico").value = planta.nomeCientifico || "";
        document.getElementById("familia").value = planta.familia || "";
        document.getElementById("descricao").value = planta.descricao || "";
        document.getElementById("poda").value = planta.poda || "";
        document.getElementById("imagemUrl").value = planta.imagemUrl || "";
        document.getElementById("videoLibrasUrl").value = planta.videoLibrasUrl || "";
        document.getElementById("intervaloRegaDias").value =
            planta.intervaloRegaDias && planta.intervaloRegaDias > 0 ? planta.intervaloRegaDias : "";
        document.getElementById("recebeChuva").checked = planta.recebeChuva !== false;
        document.getElementById("luminosidade").value = planta.luminosidade || "";

        plantaEmEdicaoId = planta.id;
        tituloCadastro.textContent = `Editando Planta: ${planta.nome}`;
        btnSubmit.textContent = "Salvar Alterações";

        secaoCadastroPlanta.hidden = false;
        secaoCadastroPlanta.scrollIntoView({ behavior: "smooth" });
        document.getElementById("nome").focus();
    } catch (erro) {
        exibirFeedback("Não foi possível carregar os dados da planta para edição.", true);
    }
}

async function excluirPlanta(id, nomePlanta) {
    if (!confirm(`Tem certeza que deseja excluir "${nomePlanta}" do catálogo do Jardim Sensorial?`)) {
        return;
    }

    try {
        const resposta = await PLANTAE_AUTH.fetchAutenticado(`/plantas/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        if (resposta.ok) {
            exibirFeedback(`Planta "${nomePlanta}" excluída com sucesso.`);
            await carregarPlantas(inputPesquisa ? inputPesquisa.value : "");
        } else {
            exibirFeedback("Erro ao tentar excluir a planta. Verifique se há tags vinculadas.", true);
        }
    } catch (erro) {
        exibirFeedback("Erro de conexão ao tentar excluir a planta.", true);
    }
}

if (formCadastro) {
    formCadastro.addEventListener("submit", async (event) => {
        event.preventDefault();
        limparFeedback();

        const valorIntervalo = document.getElementById("intervaloRegaDias").value.trim();
        const intervaloParsed = valorIntervalo !== "" ? parseInt(valorIntervalo, 10) : null;

        const intervaloValido = intervaloParsed && intervaloParsed > 0 ? intervaloParsed : null;
        const textoRegaPadrao = intervaloValido
            ? (intervaloValido === 1 ? "Diariamente" : `A cada ${intervaloValido} dias`)
            : null;

        const dadosDaPlanta = {
            id: plantaEmEdicaoId || null,
            nome: document.getElementById("nome").value.trim(),
            nomeCientifico: document.getElementById("cientifico").value.trim(),
            descricao: document.getElementById("descricao").value.trim(),
            familia: document.getElementById("familia").value.trim() || null,
            luminosidade: document.getElementById("luminosidade").value || null,
            intervaloRegaDias: intervaloValido,
            recebeChuva: document.getElementById("recebeChuva").checked,
            rega: textoRegaPadrao,
            poda: document.getElementById("poda").value.trim() || null,
            imagemUrl: document.getElementById("imagemUrl").value.trim() || null,
            videoLibrasUrl: document.getElementById("videoLibrasUrl").value.trim() || null
        };

        try {
            formCadastro.setAttribute("aria-busy", "true");
            btnSubmit.disabled = true;

            const caminho = plantaEmEdicaoId
                ? `/plantas/${encodeURIComponent(plantaEmEdicaoId)}`
                : "/plantas";
            const metodo = plantaEmEdicaoId ? "PUT" : "POST";

            const resposta = await PLANTAE_AUTH.fetchAutenticado(caminho, {
                method: metodo,
                body: JSON.stringify(dadosDaPlanta)
            });

            if (resposta.ok) {
                const salva = await resposta.json();
                const editando = Boolean(plantaEmEdicaoId);
                formCadastro.reset();
                plantaEmEdicaoId = null;
                secaoCadastroPlanta.hidden = true;

                exibirFeedback(
                    editando
                        ? `Planta "${salva.nome}" atualizada com sucesso!`
                        : `Planta "${salva.nome}" cadastrada com sucesso! (Link NFC: planta.html?id=${salva.id})`
                );
                await carregarPlantas(inputPesquisa ? inputPesquisa.value : "");
            } else if (resposta.status === 409) {
                exibirFeedback("Já existe uma planta cadastrada com este nome científico.", true);
            } else {
                exibirFeedback("Não foi possível salvar. Verifique Nome, Nome Científico e Descrição.", true);
            }
        } catch (erro) {
            exibirFeedback("Erro de conexão ao salvar a planta.", true);
        } finally {
            formCadastro.setAttribute("aria-busy", "false");
            btnSubmit.disabled = false;
        }
    });
}

if (formPesquisa) {
    formPesquisa.addEventListener("submit", (event) => {
        event.preventDefault();
        carregarPlantas(inputPesquisa ? inputPesquisa.value : "");
    });
}

if (inputPesquisa) {
    inputPesquisa.addEventListener("input", debounce(() => {
        carregarPlantas(inputPesquisa.value);
    }, 400));
}
