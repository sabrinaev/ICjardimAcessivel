const menuSuperior = document.getElementById("menuNavegacaoSuperior");
const mainContainer = document.getElementById("conteudo-principal");
const feedbackDiv = document.getElementById("feedbackCuidados");
const textoResumoClima = document.getElementById("textoResumoClima");

const btnRegarTodas = document.getElementById("btnRegarTodas");
const btnRegistrarChuva = document.getElementById("btnRegistrarChuva");

const listaRegasPendentesDiv = document.getElementById("listaRegasPendentes");
const resumoProximasRegas = document.getElementById("resumoProximasRegas");
const listaProximasRegasDiv = document.getElementById("listaProximasRegas");

const btnNovaTarefa = document.getElementById("btnNovaTarefa");
const secaoFormTarefa = document.getElementById("secaoFormTarefa");
const tituloFormularioTarefa = document.getElementById("tituloFormularioTarefa");
const formCadastroTarefa = document.getElementById("formCadastroTarefa");
const btnCancelarTarefa = document.getElementById("btnCancelarTarefa");
const listaTarefasDiv = document.getElementById("listaTarefas");

const btnNovoHistorico = document.getElementById("btnNovoHistorico");
const secaoFormHistorico = document.getElementById("secaoFormHistorico");
const formCadastroHistorico = document.getElementById("formCadastroHistorico");
const btnCancelarHistorico = document.getElementById("btnCancelarHistorico");
const listaHistoricoDiv = document.getElementById("listaHistorico");

let tarefaEmEdicao = null;

function hojeIsoLocal() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function exibirFeedback(texto, isErro = false) {
    if (!feedbackDiv) return;
    feedbackDiv.className = isErro ? "alerta-feedback" : "alerta-sucesso";
    feedbackDiv.textContent = texto;
    feedbackDiv.hidden = false;
}

function limparFeedback() {
    if (!feedbackDiv) return;
    feedbackDiv.textContent = "";
    feedbackDiv.hidden = true;
}

document.addEventListener("DOMContentLoaded", async () => {
    const autorizado = await PLANTAE_AUTH.exigirAutenticacao();
    if (!autorizado) return;

    PLANTAE_AUTH.renderizarMenuSuperior(menuSuperior, { pagina: "cuidados" });
    await carregarPainelCuidados();
});

async function carregarPainelCuidados() {
    try {
        if (mainContainer) mainContainer.setAttribute("aria-busy", "true");

        const resposta = await PLANTAE_AUTH.fetchAutenticado("/cuidados/painel");
        if (!resposta.ok) throw new Error("Falha ao carregar painel de cuidados.");

        const painel = await resposta.json();
        renderizarClima(painel.clima);
        renderizarRegasPendentes(Array.isArray(painel.regasPendentes) ? painel.regasPendentes : []);
        renderizarProximasRegas(Array.isArray(painel.proximasRegas) ? painel.proximasRegas : []);
        renderizarTarefas(Array.isArray(painel.tarefas) ? painel.tarefas : []);
        renderizarHistorico(Array.isArray(painel.historicoManutencoes) ? painel.historicoManutencoes : []);
    } catch (erro) {
        console.error("Erro ao carregar painel de cuidados:", erro);
        exibirFeedback("Não foi possível carregar os dados de cuidados do servidor.", true);
    } finally {
        if (mainContainer) mainContainer.setAttribute("aria-busy", "false");
    }
}

function renderizarClima(clima) {
    if (!textoResumoClima) return;
    if (!clima || !clima.mensagem) {
        textoResumoClima.textContent = "Dados meteorológicos indisponíveis no momento. Você ainda pode registrar chuva manualmente.";
        return;
    }
    textoResumoClima.textContent = clima.mensagem;
}

function renderizarRegasPendentes(plantas) {
    if (!listaRegasPendentesDiv) return;
    listaRegasPendentesDiv.textContent = "";

    if (btnRegarTodas) {
        btnRegarTodas.hidden = plantas.length === 0;
    }

    if (plantas.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = "Tudo em dia! Nenhuma planta precisa de rega agora (os próximos cards aparecerão automaticamente na data prevista).";
        listaRegasPendentesDiv.appendChild(p);
        return;
    }

    plantas.forEach(planta => {
        const card = document.createElement("div");
        card.className = "planta-item";

        const conteudo = document.createElement("div");
        conteudo.className = "item-conteudo";

        const badge = document.createElement("span");
        badge.className = "badge-status badge-pendente";
        badge.textContent = "Regar agora";
        conteudo.appendChild(badge);

        const titulo = document.createElement("strong");
        titulo.textContent = planta.nome || "Planta";
        conteudo.appendChild(titulo);

        const detalheCiclo = document.createElement("small");
        detalheCiclo.className = "item-subtexto";
        const localTexto = planta.recebeChuva === false ? "Área coberta" : "Canteiro aberto";
        const previstaTexto = planta.dataProximaRega
            ? PLANTAE_AUTH.formatarDataBr(planta.dataProximaRega)
            : "Hoje";
        const ultimaTexto = planta.dataUltimaRega
            ? `Última rega: ${PLANTAE_AUTH.formatarDataBr(planta.dataUltimaRega)} (${planta.origemUltimaRega === "CHUVA" ? "chuva" : "manual"})`
            : "Primeira rega pendente";

        detalheCiclo.textContent = `A cada ${planta.intervaloRegaDias} dia(s) | ${localTexto} | Prevista: ${previstaTexto} | ${ultimaTexto}`;
        conteudo.appendChild(detalheCiclo);

        const acoes = document.createElement("div");
        acoes.className = "acoes";

        const btnReguei = document.createElement("button");
        btnReguei.type = "button";
        btnReguei.className = "btn-ver";
        btnReguei.textContent = "Confirmar Rega";
        btnReguei.setAttribute("aria-label", `Confirmar rega da planta ${planta.nome}`);
        btnReguei.addEventListener("click", () => confirmarRegaIndividual(planta, btnReguei));

        acoes.appendChild(btnReguei);
        card.appendChild(conteudo);
        card.appendChild(acoes);
        listaRegasPendentesDiv.appendChild(card);
    });
}

function renderizarProximasRegas(plantas) {
    if (!listaProximasRegasDiv || !resumoProximasRegas) return;
    listaProximasRegasDiv.textContent = "";
    resumoProximasRegas.textContent = `Ver próximas regas agendadas (${plantas.length})`;

    if (plantas.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = "Nenhuma rega futura agendada no momento.";
        listaProximasRegasDiv.appendChild(p);
        return;
    }

    plantas.forEach(planta => {
        const item = document.createElement("div");
        item.className = "planta-item";

        const conteudo = document.createElement("div");
        conteudo.className = "item-conteudo";

        if (planta.origemUltimaRega === "CHUVA") {
            const badgeChuva = document.createElement("span");
            badgeChuva.className = "badge-status badge-chuva";
            badgeChuva.textContent = "Regada pela chuva";
            conteudo.appendChild(badgeChuva);
        } else {
            const badgeOk = document.createElement("span");
            badgeOk.className = "badge-status badge-concluida";
            badgeOk.textContent = "Em dia";
            conteudo.appendChild(badgeOk);
        }

        const nome = document.createElement("strong");
        nome.textContent = planta.nome;
        conteudo.appendChild(nome);

        const sub = document.createElement("small");
        sub.className = "item-subtexto";
        const proxFmt = PLANTAE_AUTH.formatarDataBr(planta.dataProximaRega);
        const ultFmt = planta.dataUltimaRega ? PLANTAE_AUTH.formatarDataBr(planta.dataUltimaRega) : "-";
        sub.textContent = `O card aparecerá em: ${proxFmt} (intervalo: ${planta.intervaloRegaDias} dias | última rega: ${ultFmt})`;
        conteudo.appendChild(sub);

        item.appendChild(conteudo);
        listaProximasRegasDiv.appendChild(item);
    });
}

async function confirmarRegaIndividual(planta, botaoEl) {
    limparFeedback();
    try {
        if (botaoEl) botaoEl.disabled = true;
        const resp = await PLANTAE_AUTH.fetchAutenticado(`/cuidados/plantas/${encodeURIComponent(planta.id)}/regar`, {
            method: "POST"
        });
        if (resp.ok) {
            const atualizada = await resp.json();
            exibirFeedback(
                `Rega de "${atualizada.nome}" confirmada! O próximo card aparecerá somente em ${PLANTAE_AUTH.formatarDataBr(atualizada.dataProximaRega)}.`
            );
            await carregarPainelCuidados();
        } else {
            exibirFeedback("Não foi possível confirmar a rega.", true);
        }
    } catch (erro) {
        exibirFeedback("Erro de conexão ao confirmar rega.", true);
    } finally {
        if (botaoEl) botaoEl.disabled = false;
    }
}

if (btnRegarTodas) {
    btnRegarTodas.addEventListener("click", async () => {
        limparFeedback();
        try {
            btnRegarTodas.disabled = true;
            const resp = await PLANTAE_AUTH.fetchAutenticado("/cuidados/regar-todas", { method: "POST" });
            if (resp.ok) {
                const res = await resp.json();
                exibirFeedback(res.mensagem || "Todas as regas pendentes foram confirmadas e reagendadas!");
                await carregarPainelCuidados();
            } else {
                exibirFeedback("Erro ao confirmar regas em lote.", true);
            }
        } catch (erro) {
            exibirFeedback("Erro de conexão com o servidor.", true);
        } finally {
            btnRegarTodas.disabled = false;
        }
    });
}

if (btnRegistrarChuva) {
    btnRegistrarChuva.addEventListener("click", async () => {
        if (!confirm("Confirmar que choveu bem hoje e recalcular a próxima rega de todas as plantas em canteiro aberto?")) {
            return;
        }
        limparFeedback();
        try {
            btnRegistrarChuva.disabled = true;
            const resp = await PLANTAE_AUTH.fetchAutenticado("/cuidados/registrar-chuva", { method: "POST" });
            if (resp.ok) {
                const res = await resp.json();
                exibirFeedback(res.mensagem || "Chuva registrada e regas recalculadas!");
                await carregarPainelCuidados();
            } else {
                exibirFeedback("Erro ao registrar chuva.", true);
            }
        } catch (erro) {
            exibirFeedback("Erro de conexão com o servidor.", true);
        } finally {
            btnRegistrarChuva.disabled = false;
        }
    });
}

// ======================================================
// TAREFAS AVULSAS DO JARDIM
// ======================================================
function renderizarTarefas(tarefas) {
    if (!listaTarefasDiv) return;
    listaTarefasDiv.textContent = "";

    if (tarefas.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = "Nenhuma tarefa avulsa cadastrada.";
        listaTarefasDiv.appendChild(p);
        return;
    }

    const ordenadas = [...tarefas].sort((a, b) => Number(Boolean(a.concluida)) - Number(Boolean(b.concluida)));

    ordenadas.forEach(tarefa => {
        const item = document.createElement("div");
        item.className = "planta-item";

        const conteudo = document.createElement("div");
        conteudo.className = "item-conteudo";

        const badge = document.createElement("span");
        badge.className = `badge-status ${tarefa.concluida ? "badge-concluida" : "badge-pendente"}`;
        badge.textContent = tarefa.concluida ? "Concluída" : "Pendente";
        conteudo.appendChild(badge);

        const titulo = document.createElement("strong");
        titulo.textContent = tarefa.titulo || "Tarefa";
        conteudo.appendChild(titulo);

        const prazoEl = document.createElement("small");
        prazoEl.className = "item-subtexto";
        const prazoFmt = PLANTAE_AUTH.formatarDataBr(tarefa.dataPrevista);
        prazoEl.textContent = tarefa.descricao
            ? `Prazo: ${prazoFmt} — ${tarefa.descricao}`
            : `Prazo: ${prazoFmt}`;
        conteudo.appendChild(prazoEl);

        const acoes = document.createElement("div");
        acoes.className = "acoes";

        if (!tarefa.concluida) {
            const btnConcluir = document.createElement("button");
            btnConcluir.type = "button";
            btnConcluir.className = "btn-ver";
            btnConcluir.textContent = "Concluir";
            btnConcluir.setAttribute("aria-label", `Concluir tarefa ${tarefa.titulo}`);
            btnConcluir.addEventListener("click", () => concluirTarefa(tarefa.id));
            acoes.appendChild(btnConcluir);
        }

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-editar";
        btnEditar.textContent = "Editar";
        btnEditar.setAttribute("aria-label", `Editar tarefa ${tarefa.titulo}`);
        btnEditar.addEventListener("click", () => abrirEdicaoTarefa(tarefa));
        acoes.appendChild(btnEditar);

        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "btn-excluir";
        btnExcluir.textContent = "Excluir";
        btnExcluir.setAttribute("aria-label", `Excluir tarefa ${tarefa.titulo}`);
        btnExcluir.addEventListener("click", () => excluirTarefa(tarefa.id, tarefa.titulo));
        acoes.appendChild(btnExcluir);

        item.appendChild(conteudo);
        item.appendChild(acoes);
        listaTarefasDiv.appendChild(item);
    });
}

if (btnNovaTarefa) {
    btnNovaTarefa.addEventListener("click", () => {
        tarefaEmEdicao = null;
        formCadastroTarefa.reset();
        document.getElementById("prazo").value = hojeIsoLocal();
        tituloFormularioTarefa.textContent = "Cadastrar Nova Tarefa";
        secaoFormTarefa.hidden = false;
        document.getElementById("titulo").focus();
    });
}

if (btnCancelarTarefa) {
    btnCancelarTarefa.addEventListener("click", () => {
        tarefaEmEdicao = null;
        formCadastroTarefa.reset();
        secaoFormTarefa.hidden = true;
    });
}

function abrirEdicaoTarefa(tarefa) {
    tarefaEmEdicao = tarefa;
    document.getElementById("titulo").value = tarefa.titulo || "";
    document.getElementById("descricao").value = tarefa.descricao || "";
    document.getElementById("prazo").value = tarefa.dataPrevista || hojeIsoLocal();
    tituloFormularioTarefa.textContent = "Editar Tarefa";
    secaoFormTarefa.hidden = false;
    secaoFormTarefa.scrollIntoView({ behavior: "smooth" });
    document.getElementById("titulo").focus();
}

if (formCadastroTarefa) {
    formCadastroTarefa.addEventListener("submit", async (event) => {
        event.preventDefault();
        limparFeedback();

        const payload = {
            id: tarefaEmEdicao ? tarefaEmEdicao.id : null,
            titulo: document.getElementById("titulo").value.trim(),
            descricao: document.getElementById("descricao").value.trim(),
            dataPrevista: document.getElementById("prazo").value,
            concluida: tarefaEmEdicao ? Boolean(tarefaEmEdicao.concluida) : false
        };

        try {
            formCadastroTarefa.setAttribute("aria-busy", "true");
            const caminho = tarefaEmEdicao
                ? `/tarefas/${encodeURIComponent(tarefaEmEdicao.id)}`
                : "/tarefas";
            const metodo = tarefaEmEdicao ? "PUT" : "POST";

            const resp = await PLANTAE_AUTH.fetchAutenticado(caminho, {
                method: metodo,
                body: JSON.stringify(payload)
            });

            if (resp.ok) {
                exibirFeedback(tarefaEmEdicao ? "Tarefa atualizada!" : "Tarefa cadastrada!");
                tarefaEmEdicao = null;
                formCadastroTarefa.reset();
                secaoFormTarefa.hidden = true;
                await carregarPainelCuidados();
            } else {
                exibirFeedback("Não foi possível salvar a tarefa.", true);
            }
        } catch (erro) {
            exibirFeedback("Erro de conexão ao salvar tarefa.", true);
        } finally {
            formCadastroTarefa.setAttribute("aria-busy", "false");
        }
    });
}

async function concluirTarefa(id) {
    limparFeedback();
    try {
        const resp = await PLANTAE_AUTH.fetchAutenticado(`/tarefas/${encodeURIComponent(id)}/concluir`, {
            method: "PATCH"
        });
        if (resp.ok) {
            exibirFeedback("Tarefa marcada como concluída!");
            await carregarPainelCuidados();
        } else {
            exibirFeedback("Não foi possível concluir a tarefa.", true);
        }
    } catch (erro) {
        exibirFeedback("Erro de conexão ao concluir tarefa.", true);
    }
}

async function excluirTarefa(id, titulo) {
    if (!confirm(`Remover a tarefa "${titulo}"?`)) return;
    limparFeedback();
    try {
        const resp = await PLANTAE_AUTH.fetchAutenticado(`/tarefas/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        if (resp.ok) {
            exibirFeedback("Tarefa removida.");
            await carregarPainelCuidados();
        } else {
            exibirFeedback("Não foi possível excluir a tarefa.", true);
        }
    } catch (erro) {
        exibirFeedback("Erro de conexão ao excluir tarefa.", true);
    }
}

// ======================================================
// HISTÓRICO DE CUIDADOS E MANUTENÇÕES
// ======================================================
function renderizarHistorico(registros) {
    if (!listaHistoricoDiv) return;
    listaHistoricoDiv.textContent = "";

    if (registros.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = "Nenhum registro no histórico ainda.";
        listaHistoricoDiv.appendChild(p);
        return;
    }

    registros.forEach(reg => {
        const item = document.createElement("div");
        item.className = "planta-item";

        const conteudo = document.createElement("div");
        conteudo.className = "item-conteudo";

        const dataStrong = document.createElement("strong");
        dataStrong.textContent = PLANTAE_AUTH.formatarDataBr(reg.dataRegistro);
        conteudo.appendChild(dataStrong);

        const desc = document.createElement("small");
        desc.className = "item-subtexto";
        desc.textContent = reg.descricao || "";
        conteudo.appendChild(desc);

        const acoes = document.createElement("div");
        acoes.className = "acoes";

        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "btn-excluir";
        btnExcluir.textContent = "Excluir";
        btnExcluir.setAttribute("aria-label", `Excluir registro de ${PLANTAE_AUTH.formatarDataBr(reg.dataRegistro)}`);
        btnExcluir.addEventListener("click", () => excluirHistorico(reg.id));
        acoes.appendChild(btnExcluir);

        item.appendChild(conteudo);
        item.appendChild(acoes);
        listaHistoricoDiv.appendChild(item);
    });
}

if (btnNovoHistorico) {
    btnNovoHistorico.addEventListener("click", () => {
        formCadastroHistorico.reset();
        document.getElementById("dataManutencao").value = hojeIsoLocal();
        secaoFormHistorico.hidden = false;
        document.getElementById("descricaoManutencao").focus();
    });
}

if (btnCancelarHistorico) {
    btnCancelarHistorico.addEventListener("click", () => {
        formCadastroHistorico.reset();
        secaoFormHistorico.hidden = true;
    });
}

if (formCadastroHistorico) {
    formCadastroHistorico.addEventListener("submit", async (event) => {
        event.preventDefault();
        limparFeedback();

        const payload = {
            dataRegistro: document.getElementById("dataManutencao").value,
            descricao: document.getElementById("descricaoManutencao").value.trim()
        };

        try {
            formCadastroHistorico.setAttribute("aria-busy", "true");
            const resp = await PLANTAE_AUTH.fetchAutenticado("/manutencoes", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (resp.ok) {
                exibirFeedback("Cuidado registrado no histórico!");
                formCadastroHistorico.reset();
                secaoFormHistorico.hidden = true;
                await carregarPainelCuidados();
            } else {
                exibirFeedback("Não foi possível registrar no histórico.", true);
            }
        } catch (erro) {
            exibirFeedback("Erro de conexão ao salvar no histórico.", true);
        } finally {
            formCadastroHistorico.setAttribute("aria-busy", "false");
        }
    });
}

async function excluirHistorico(id) {
    if (!confirm("Deseja remover este registro do histórico?")) return;
    limparFeedback();
    try {
        const resp = await PLANTAE_AUTH.fetchAutenticado(`/manutencoes/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        if (resp.ok) {
            exibirFeedback("Registro removido do histórico.");
            await carregarPainelCuidados();
        } else {
            exibirFeedback("Não foi possível remover o registro.", true);
        }
    } catch (erro) {
        exibirFeedback("Erro de conexão ao remover registro.", true);
    }
}
