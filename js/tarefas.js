const menuSuperior = document.getElementById("menuNavegacaoSuperior");
const mainContainer = document.getElementById("conteudo-principal");
const feedbackDiv = document.getElementById("feedbackCuidados");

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
const selectRecorrenciaTarefa = document.getElementById("recorrenciaTarefa");
const listaTarefasDiv = document.getElementById("listaTarefas");
const blocoProximasTarefas = document.getElementById("blocoProximasTarefas");
const resumoProximasTarefas = document.getElementById("resumoProximasTarefas");
const listaProximasTarefasDiv = document.getElementById("listaProximasTarefas");

const btnNovoHistorico = document.getElementById("btnNovoHistorico");
const btnExportarCsv = document.getElementById("btnExportarCsv");
const btnMesAnterior = document.getElementById("btnMesAnterior");
const btnMesProximo = document.getElementById("btnMesProximo");
const btnVoltarMesAtual = document.getElementById("btnVoltarMesAtual");
const rotuloMesSelecionado = document.getElementById("rotuloMesSelecionado");
const resumoQuantidadeMes = document.getElementById("resumoQuantidadeMes");

const secaoFormHistorico = document.getElementById("secaoFormHistorico");
const formCadastroHistorico = document.getElementById("formCadastroHistorico");
const btnCancelarHistorico = document.getElementById("btnCancelarHistorico");
const listaHistoricoDiv = document.getElementById("listaHistorico");

const CHAVE_CACHE_RECORRENCIA = "plantae_recorrencia_tarefas_v1";
const NOMES_MESES = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

let tarefaEmEdicao = null;
let todosRegistrosHistorico = [];

const dataInicial = new Date();
let anoSelecionado = dataInicial.getFullYear();
let mesSelecionado = dataInicial.getMonth(); // 0 a 11

function hojeIsoLocal() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function somarDiasIso(isoBase, dias) {
    const partes = (isoBase || hojeIsoLocal()).split("-").map(Number);
    const data = new Date(partes[0], (partes[1] || 1) - 1, partes[2] || 1);
    data.setDate(data.getDate() + Number(dias));
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function chaveAnoMes(ano, mesZeroBased) {
    return `${ano}-${String(mesZeroBased + 1).padStart(2, "0")}`;
}

function nomeMesAno(ano, mesZeroBased) {
    return `${NOMES_MESES[mesZeroBased]} de ${ano}`;
}

function lerMapaRecorrenciaLocal() {
    try {
        const bruto = localStorage.getItem(CHAVE_CACHE_RECORRENCIA);
        return bruto ? JSON.parse(bruto) : {};
    } catch (_) {
        return {};
    }
}

function salvarRecorrenciaLocal(tarefaId, dias) {
    if (!tarefaId) return;
    try {
        const mapa = lerMapaRecorrenciaLocal();
        if (dias && Number(dias) > 0) {
            mapa[String(tarefaId)] = Number(dias);
        } else {
            delete mapa[String(tarefaId)];
        }
        localStorage.setItem(CHAVE_CACHE_RECORRENCIA, JSON.stringify(mapa));
    } catch (_) {
        // Ignora caso storage esteja indisponível
    }
}

function obterIntervaloTarefa(tarefa) {
    if (tarefa && Number(tarefa.intervaloRecorrenciaDias) > 0) {
        return Number(tarefa.intervaloRecorrenciaDias);
    }
    if (tarefa && tarefa.id != null) {
        const mapa = lerMapaRecorrenciaLocal();
        const salvo = Number(mapa[String(tarefa.id)]);
        if (salvo > 0) return salvo;
    }
    return null;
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
    configurarAtalhosTarefas();
    configurarNavegacaoMensal();
    await carregarPainelCuidados();
});

async function carregarPainelCuidados() {
    try {
        if (mainContainer) mainContainer.setAttribute("aria-busy", "true");

        const [respPainel, respManutencoes] = await Promise.all([
            PLANTAE_AUTH.fetchAutenticado("/cuidados/painel"),
            PLANTAE_AUTH.fetchAutenticado("/manutencoes").catch(() => null)
        ]);

        if (!respPainel.ok) throw new Error("Falha ao carregar painel de cuidados.");

        const painel = await respPainel.json();

        let historicoCompleto = Array.isArray(painel.historicoManutencoes)
            ? painel.historicoManutencoes
            : [];

        if (respManutencoes && respManutencoes.ok) {
            const listaCompleta = await respManutencoes.json();
            if (Array.isArray(listaCompleta)) {
                historicoCompleto = listaCompleta;
            }
        }

        todosRegistrosHistorico = historicoCompleto;

        renderizarRegasPendentes(Array.isArray(painel.regasPendentes) ? painel.regasPendentes : []);
        renderizarProximasRegas(Array.isArray(painel.proximasRegas) ? painel.proximasRegas : []);
        renderizarTarefas(Array.isArray(painel.tarefas) ? painel.tarefas : []);
        renderizarHistoricoMensal();
    } catch (erro) {
        console.error("Erro ao carregar painel de cuidados:", erro);
        exibirFeedback("Não foi possível carregar os dados de cuidados do servidor.", true);
    } finally {
        if (mainContainer) mainContainer.setAttribute("aria-busy", "false");
    }
}

// ======================================================
// 1. REGAS DO DIA E AÇÕES RÁPIDAS
// ======================================================
function renderizarRegasPendentes(plantas) {
    if (!listaRegasPendentesDiv) return;
    listaRegasPendentesDiv.textContent = "";

    if (btnRegarTodas) {
        btnRegarTodas.hidden = plantas.length === 0;
    }

    if (plantas.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = "Nenhuma planta precisa de rega hoje.";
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
        badge.textContent = "Regar hoje";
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

        const badge = document.createElement("span");
        if (planta.origemUltimaRega === "CHUVA") {
            badge.className = "badge-status badge-chuva";
            badge.textContent = "Regada pela chuva";
        } else {
            badge.className = "badge-status badge-concluida";
            badge.textContent = "Em dia";
        }
        conteudo.appendChild(badge);

        const nome = document.createElement("strong");
        nome.textContent = planta.nome;
        conteudo.appendChild(nome);

        const sub = document.createElement("small");
        sub.className = "item-subtexto";
        const proxFmt = PLANTAE_AUTH.formatarDataBr(planta.dataProximaRega);
        const ultFmt = planta.dataUltimaRega ? PLANTAE_AUTH.formatarDataBr(planta.dataUltimaRega) : "-";
        sub.textContent = `Próxima rega: ${proxFmt} (a cada ${planta.intervaloRegaDias} dias | última: ${ultFmt})`;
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
                `Rega de "${atualizada.nome}" confirmada! Próxima rega em ${PLANTAE_AUTH.formatarDataBr(atualizada.dataProximaRega)}.`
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
                exibirFeedback(res.mensagem || "Todas as regas de hoje foram confirmadas!");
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
        if (!confirm("Registrar que choveu hoje e recalcular a próxima rega das plantas em canteiro aberto?")) {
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
// 2. TAREFAS DO JARDIM (COM REPETIÇÃO DE 7, 15 OU 30 DIAS)
// ======================================================
function configurarAtalhosTarefas() {
    const botoesAtalho = document.querySelectorAll(".btn-atalho-tarefa");
    botoesAtalho.forEach(botao => {
        botao.addEventListener("click", () => {
            const tituloInput = document.getElementById("titulo");
            const descInput = document.getElementById("descricao");
            const prazoInput = document.getElementById("prazo");

            if (tituloInput) tituloInput.value = botao.dataset.titulo || "";
            if (descInput) descInput.value = botao.dataset.descricao || "";
            if (prazoInput && !prazoInput.value) prazoInput.value = hojeIsoLocal();
            if (selectRecorrenciaTarefa) {
                selectRecorrenciaTarefa.value = botao.dataset.dias || "";
            }
            if (tituloInput) tituloInput.focus();
        });
    });
}

function criarElementoTarefa(tarefa, isFuturaAgendada = false) {
    const item = document.createElement("div");
    item.className = "planta-item";

    const conteudo = document.createElement("div");
    conteudo.className = "item-conteudo";

    const intervalo = obterIntervaloTarefa(tarefa);

    const badge = document.createElement("span");
    if (tarefa.concluida) {
        badge.className = "badge-status badge-concluida";
        badge.textContent = "Concluída";
    } else if (isFuturaAgendada) {
        badge.className = "badge-status badge-concluida";
        badge.textContent = "Agendada";
    } else {
        badge.className = "badge-status badge-pendente";
        badge.textContent = "Pendente";
    }
    conteudo.appendChild(badge);

    if (intervalo) {
        const badgeRec = document.createElement("span");
        badgeRec.className = "badge-status badge-recorrente";
        badgeRec.textContent = `A cada ${intervalo} dias`;
        conteudo.appendChild(badgeRec);
    }

    const titulo = document.createElement("strong");
    titulo.textContent = tarefa.titulo || "Tarefa";
    conteudo.appendChild(titulo);

    const prazoEl = document.createElement("small");
    prazoEl.className = "item-subtexto";
    const prazoFmt = PLANTAE_AUTH.formatarDataBr(tarefa.dataPrevista);
    const prefixoData = isFuturaAgendada ? "Próxima execução" : "Prazo";
    prazoEl.textContent = tarefa.descricao
        ? `${prefixoData}: ${prazoFmt} — ${tarefa.descricao}`
        : `${prefixoData}: ${prazoFmt}`;
    conteudo.appendChild(prazoEl);

    const acoes = document.createElement("div");
    acoes.className = "acoes";

    if (!tarefa.concluida) {
        const btnConcluir = document.createElement("button");
        btnConcluir.type = "button";
        btnConcluir.className = "btn-ver";
        btnConcluir.textContent = "Concluir";
        btnConcluir.setAttribute("aria-label", `Concluir tarefa ${tarefa.titulo}`);
        btnConcluir.addEventListener("click", () => concluirTarefa(tarefa, btnConcluir));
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
    return item;
}

function renderizarTarefas(tarefas) {
    if (!listaTarefasDiv) return;
    listaTarefasDiv.textContent = "";
    if (listaProximasTarefasDiv) listaProximasTarefasDiv.textContent = "";

    const hoje = hojeIsoLocal();
    const tarefasAtuais = [];
    const tarefasAgendadasOuConcluidas = [];

    tarefas.forEach(tarefa => {
        if (Number(tarefa.intervaloRecorrenciaDias) > 0) {
            salvarRecorrenciaLocal(tarefa.id, tarefa.intervaloRecorrenciaDias);
        }

        const intervalo = obterIntervaloTarefa(tarefa);
        const ehRecorrenteFutura = !tarefa.concluida && Boolean(intervalo) && tarefa.dataPrevista && tarefa.dataPrevista > hoje;

        if (tarefa.concluida || ehRecorrenteFutura) {
            tarefasAgendadasOuConcluidas.push({ tarefa, futura: ehRecorrenteFutura });
        } else {
            tarefasAtuais.push(tarefa);
        }
    });

    tarefasAtuais.sort((a, b) => (a.dataPrevista || "").localeCompare(b.dataPrevista || ""));
    tarefasAgendadasOuConcluidas.sort((a, b) => {
        if (a.futura !== b.futura) return a.futura ? -1 : 1;
        return (a.tarefa.dataPrevista || "").localeCompare(b.tarefa.dataPrevista || "");
    });

    if (tarefasAtuais.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = tarefasAgendadasOuConcluidas.length > 0
            ? "Nenhuma tarefa pendente para hoje."
            : "Nenhuma tarefa cadastrada.";
        listaTarefasDiv.appendChild(p);
    } else {
        tarefasAtuais.forEach(tarefa => {
            listaTarefasDiv.appendChild(criarElementoTarefa(tarefa, false));
        });
    }

    if (blocoProximasTarefas && resumoProximasTarefas && listaProximasTarefasDiv) {
        if (tarefasAgendadasOuConcluidas.length === 0) {
            blocoProximasTarefas.hidden = true;
        } else {
            blocoProximasTarefas.hidden = false;
            resumoProximasTarefas.textContent = `Ver próximas tarefas agendadas e concluídas (${tarefasAgendadasOuConcluidas.length})`;
            tarefasAgendadasOuConcluidas.forEach(({ tarefa, futura }) => {
                listaProximasTarefasDiv.appendChild(criarElementoTarefa(tarefa, futura));
            });
        }
    }
}

if (btnNovaTarefa) {
    btnNovaTarefa.addEventListener("click", () => {
        tarefaEmEdicao = null;
        formCadastroTarefa.reset();
        document.getElementById("prazo").value = hojeIsoLocal();
        if (selectRecorrenciaTarefa) selectRecorrenciaTarefa.value = "";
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

    if (selectRecorrenciaTarefa) {
        const intervalo = obterIntervaloTarefa(tarefa);
        if (intervalo) {
            const existeOpcao = Array.from(selectRecorrenciaTarefa.options).some(opt => Number(opt.value) === intervalo);
            if (!existeOpcao) {
                const novaOpt = document.createElement("option");
                novaOpt.value = String(intervalo);
                novaOpt.textContent = `A cada ${intervalo} dias`;
                selectRecorrenciaTarefa.appendChild(novaOpt);
            }
            selectRecorrenciaTarefa.value = String(intervalo);
        } else {
            selectRecorrenciaTarefa.value = "";
        }
    }

    tituloFormularioTarefa.textContent = "Editar Tarefa";
    secaoFormTarefa.hidden = false;
    secaoFormTarefa.scrollIntoView({ behavior: "smooth" });
    document.getElementById("titulo").focus();
}

if (formCadastroTarefa) {
    formCadastroTarefa.addEventListener("submit", async (event) => {
        event.preventDefault();
        limparFeedback();

        const diasRecorrencia = selectRecorrenciaTarefa && selectRecorrenciaTarefa.value
            ? Number(selectRecorrenciaTarefa.value)
            : null;

        const payload = {
            id: tarefaEmEdicao ? tarefaEmEdicao.id : null,
            titulo: document.getElementById("titulo").value.trim(),
            descricao: document.getElementById("descricao").value.trim(),
            dataPrevista: document.getElementById("prazo").value,
            concluida: tarefaEmEdicao ? Boolean(tarefaEmEdicao.concluida) : false,
            intervaloRecorrenciaDias: diasRecorrencia
        };

        try {
            formCadastroTarefa.setAttribute("aria-busy", "true");
            const editando = Boolean(tarefaEmEdicao);
            const caminho = editando
                ? `/tarefas/${encodeURIComponent(tarefaEmEdicao.id)}`
                : "/tarefas";
            const metodo = editando ? "PUT" : "POST";

            const resp = await PLANTAE_AUTH.fetchAutenticado(caminho, {
                method: metodo,
                body: JSON.stringify(payload)
            });

            if (resp.ok) {
                const salva = await resp.json().catch(() => null);
                const idFinal = (salva && salva.id) || (tarefaEmEdicao && tarefaEmEdicao.id);
                salvarRecorrenciaLocal(idFinal, diasRecorrencia);

                exibirFeedback(
                    editando
                        ? "Tarefa atualizada!"
                        : (diasRecorrencia
                            ? `Tarefa periódica cadastrada (repete a cada ${diasRecorrencia} dias)!`
                            : "Tarefa cadastrada!")
                );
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

async function concluirTarefa(tarefa, botaoEl) {
    limparFeedback();
    const intervalo = obterIntervaloTarefa(tarefa);

    try {
        if (botaoEl) botaoEl.disabled = true;

        const resp = await PLANTAE_AUTH.fetchAutenticado(`/tarefas/${encodeURIComponent(tarefa.id)}/concluir`, {
            method: "PATCH"
        });

        if (!resp.ok) {
            exibirFeedback("Não foi possível concluir a tarefa.", true);
            return;
        }

        const resultado = await resp.json().catch(() => null);
        const hoje = hojeIsoLocal();

        // Fallback caso o servidor ainda não tenha processado a recorrência nativamente
        if (intervalo && resultado && resultado.concluida === true) {
            const proximaIso = somarDiasIso(hoje, intervalo);
            await PLANTAE_AUTH.fetchAutenticado(`/tarefas/${encodeURIComponent(tarefa.id)}`, {
                method: "PUT",
                body: JSON.stringify({
                    id: tarefa.id,
                    titulo: tarefa.titulo,
                    descricao: tarefa.descricao || "",
                    dataPrevista: proximaIso,
                    concluida: false,
                    intervaloRecorrenciaDias: intervalo
                })
            });
            await PLANTAE_AUTH.fetchAutenticado("/manutencoes", {
                method: "POST",
                body: JSON.stringify({
                    dataRegistro: hoje,
                    descricao: `Tarefa realizada: ${tarefa.titulo} (repetição a cada ${intervalo} dias — próxima em ${PLANTAE_AUTH.formatarDataBr(proximaIso)}).`
                })
            }).catch(() => null);

            exibirFeedback(
                `Tarefa "${tarefa.titulo}" concluída e registrada no histórico! Próxima repetição em ${PLANTAE_AUTH.formatarDataBr(proximaIso)}.`
            );
        } else if (intervalo) {
            const proxData = (resultado && resultado.dataPrevista) || somarDiasIso(hoje, intervalo);
            exibirFeedback(
                `Tarefa "${tarefa.titulo}" concluída e registrada no histórico! Próxima repetição em ${PLANTAE_AUTH.formatarDataBr(proxData)}.`
            );
        } else {
            exibirFeedback(`Tarefa "${tarefa.titulo}" marcada como concluída!`);
        }

        await carregarPainelCuidados();
    } catch (erro) {
        exibirFeedback("Erro de conexão ao concluir tarefa.", true);
    } finally {
        if (botaoEl) botaoEl.disabled = false;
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
            salvarRecorrenciaLocal(id, null);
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
// 3. HISTÓRICO MENSAL (NAVEGAÇÃO POR MÊS + EXPORTAR CSV)
// ======================================================
function obterRegistrosDoMesSelecionado() {
    const prefixo = chaveAnoMes(anoSelecionado, mesSelecionado);
    return todosRegistrosHistorico.filter(reg => {
        return typeof reg.dataRegistro === "string" && reg.dataRegistro.startsWith(prefixo);
    });
}

function configurarNavegacaoMensal() {
    if (btnMesAnterior) {
        btnMesAnterior.addEventListener("click", () => {
            mesSelecionado -= 1;
            if (mesSelecionado < 0) {
                mesSelecionado = 11;
                anoSelecionado -= 1;
            }
            renderizarHistoricoMensal();
        });
    }

    if (btnMesProximo) {
        btnMesProximo.addEventListener("click", () => {
            mesSelecionado += 1;
            if (mesSelecionado > 11) {
                mesSelecionado = 0;
                anoSelecionado += 1;
            }
            renderizarHistoricoMensal();
        });
    }

    if (btnVoltarMesAtual) {
        btnVoltarMesAtual.addEventListener("click", () => {
            const agora = new Date();
            anoSelecionado = agora.getFullYear();
            mesSelecionado = agora.getMonth();
            renderizarHistoricoMensal();
        });
    }

    if (btnExportarCsv) {
        btnExportarCsv.addEventListener("click", exportarHistoricoMesCsv);
    }
}

function renderizarHistoricoMensal() {
    if (!listaHistoricoDiv) return;
    listaHistoricoDiv.textContent = "";

    const agora = new Date();
    const ehMesAtual = anoSelecionado === agora.getFullYear() && mesSelecionado === agora.getMonth();
    const ehMesFuturo =
        anoSelecionado > agora.getFullYear() ||
        (anoSelecionado === agora.getFullYear() && mesSelecionado > agora.getMonth());

    const tituloMes = nomeMesAno(anoSelecionado, mesSelecionado);
    if (rotuloMesSelecionado) {
        rotuloMesSelecionado.textContent = ehMesAtual ? `${tituloMes} (Mês atual)` : tituloMes;
    }

    if (btnVoltarMesAtual) {
        btnVoltarMesAtual.hidden = ehMesAtual;
    }

    const registrosMes = obterRegistrosDoMesSelecionado();

    if (resumoQuantidadeMes) {
        resumoQuantidadeMes.textContent = registrosMes.length === 1
            ? "1 registro neste mês"
            : `${registrosMes.length} registros neste mês`;
    }

    if (btnExportarCsv) {
        btnExportarCsv.disabled = registrosMes.length === 0;
    }

    if (registrosMes.length === 0) {
        const p = document.createElement("p");
        p.className = "mensagem-status";
        p.textContent = ehMesFuturo
            ? `Nenhum registro em ${tituloMes}. A cada início de mês o histórico inicia limpo para novos registros.`
            : `Nenhum cuidado registrado em ${tituloMes}.`;
        listaHistoricoDiv.appendChild(p);
        return;
    }

    registrosMes.forEach(reg => {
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

function classificarCategoriaRegistro(descricao) {
    const texto = (descricao || "").toLowerCase();
    if (texto.includes("chuva")) return "Chuva";
    if (texto.includes("rega")) return "Rega";
    if (texto.includes("tarefa")) return "Tarefa";
    return "Manutenção / Cuidado";
}

function escaparCampoCsv(valor) {
    const texto = String(valor == null ? "" : valor).replace(/\r?\n|\r/g, " ").trim();
    return `"${texto.replace(/"/g, '""')}"`;
}

function exportarHistoricoMesCsv() {
    limparFeedback();
    const registrosMes = obterRegistrosDoMesSelecionado();
    const tituloMes = nomeMesAno(anoSelecionado, mesSelecionado);

    if (registrosMes.length === 0) {
        exibirFeedback(`Não há registros em ${tituloMes} para exportar.`, true);
        return;
    }

    const ordenadosCronologicamente = [...registrosMes].sort((a, b) =>
        (a.dataRegistro || "").localeCompare(b.dataRegistro || "")
    );

    const linhas = [
        ["Data", "Categoria", "Procedimento Realizado"].map(escaparCampoCsv).join(";")
    ];

    ordenadosCronologicamente.forEach(reg => {
        const dataBr = PLANTAE_AUTH.formatarDataBr(reg.dataRegistro);
        const categoria = classificarCategoriaRegistro(reg.descricao);
        const procedimento = reg.descricao || "";
        linhas.push([dataBr, categoria, procedimento].map(escaparCampoCsv).join(";"));
    });

    // UTF-8 com BOM para abrir diretamente no Microsoft Excel com acentuação correta
    const conteudoCsv = "\uFEFF" + linhas.join("\r\n");
    const blob = new Blob([conteudoCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `historico-jardim-${chaveAnoMes(anoSelecionado, mesSelecionado)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    exibirFeedback(`Arquivo CSV de ${tituloMes} exportado com sucesso (${registrosMes.length} registro(s)).`);
}

if (btnNovoHistorico) {
    btnNovoHistorico.addEventListener("click", () => {
        formCadastroHistorico.reset();
        const agora = new Date();
        const ehMesAtual = anoSelecionado === agora.getFullYear() && mesSelecionado === agora.getMonth();
        document.getElementById("dataManutencao").value = ehMesAtual
            ? hojeIsoLocal()
            : `${chaveAnoMes(anoSelecionado, mesSelecionado)}-01`;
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

        const dataEscolhida = document.getElementById("dataManutencao").value;
        const payload = {
            dataRegistro: dataEscolhida,
            descricao: document.getElementById("descricaoManutencao").value.trim()
        };

        try {
            formCadastroHistorico.setAttribute("aria-busy", "true");
            const resp = await PLANTAE_AUTH.fetchAutenticado("/manutencoes", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (resp.ok) {
                if (dataEscolhida && dataEscolhida.includes("-")) {
                    const partes = dataEscolhida.split("-").map(Number);
                    if (partes[0] && partes[1]) {
                        anoSelecionado = partes[0];
                        mesSelecionado = partes[1] - 1;
                    }
                }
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
