
/* =========================================================
   SISSOCIAL - SISTEMA DEMONSTRATIVO
   Projeto de Extensão - Gestão de Benefícios Eventuais
   ========================================================= */

/* ---------------------------------------------------------
   1. DADOS DEMONSTRATIVOS
--------------------------------------------------------- */

const demoFamilias = [
    {
        id: 1,
        nome: "Maria da Silva Santos",
        cpf: "111.222.333-44",
        nis: "10823910293",
        bairro: "Vila Nova",
        unidade: "CRAS Central",
        telefone: "",
        dependentes: 3,
        renda: 150,
        obs: "Mãe solo, desempregada."
    },
    {
        id: 2,
        nome: "João Pedro Oliveira",
        cpf: "222.333.444-55",
        nis: "20938102931",
        bairro: "Centro",
        unidade: "CRAS Central",
        telefone: "",
        dependentes: 2,
        renda: 450,
        obs: "Trabalhador informal."
    },
    {
        id: 3,
        nome: "Ana Lucia Ferreira",
        cpf: "333.444.555-66",
        nis: "30192830192",
        bairro: "Vila Nova",
        unidade: "CRAS Norte",
        telefone: "",
        dependentes: 5,
        renda: 0,
        obs: "Família em situação de vulnerabilidade."
    },
    {
        id: 4,
        nome: "Carlos Eduardo Souza",
        cpf: "444.555.666-77",
        nis: "40192830192",
        bairro: "São Francisco",
        unidade: "CRAS Sul",
        telefone: "",
        dependentes: 1,
        renda: 200,
        obs: "Idoso sem aposentadoria."
    }
];

const demoEntregas = [
    {
        id: 101,
        familiaId: 1,
        tipo: "Cesta Básica Completa",
        data: "2026-11-10",
        responsavel: "Assistente Social Clara",
        quantidade: 1,
        legado: true
    },
    {
        id: 102,
        familiaId: 1,
        tipo: "Cesta Básica Completa",
        data: "2026-12-01",
        responsavel: "Técnico Roberto",
        quantidade: 1,
        legado: true
    },
    {
        id: 103,
        familiaId: 2,
        tipo: "Vale Gás",
        data: "2026-11-20",
        responsavel: "Assistente Social Clara",
        quantidade: 1,
        legado: true
    },
    {
        id: 104,
        familiaId: 3,
        tipo: "Cesta Básica Completa",
        data: "2026-12-03",
        responsavel: "Técnico Roberto",
        quantidade: 1,
        legado: true
    },
    {
        id: 105,
        familiaId: 4,
        tipo: "Kit Higiene e Limpeza",
        data: "2026-11-28",
        responsavel: "Assistente Social Clara",
        quantidade: 1,
        legado: true
    }
];

const TIPOS_BENEFICIO = [
    "Cesta Básica Completa",
    "Vale Gás",
    "Kit Higiene e Limpeza",
    "Auxílio Alimentação Emergencial"
];

/* ---------------------------------------------------------
   2. ARMAZENAMENTO
--------------------------------------------------------- */

function carregarStorage(chave, padrao = []) {
    try {
        const salvo = localStorage.getItem(chave);

        if (salvo === null) {
            return [...padrao];
        }

        const dados = JSON.parse(salvo);

        return Array.isArray(dados) ? dados : [...padrao];

    } catch (erro) {
        console.error(`Erro ao carregar ${chave}:`, erro);
        return [...padrao];
    }
}

let familias = carregarStorage("sis_familias", demoFamilias);
let entregas = carregarStorage("sis_entregas", demoEntregas);

let encaminhamentos = carregarStorage("sis_encaminhamentos");
let concessoes = carregarStorage("sis_concessoes");
let historico = carregarStorage("sis_historico");

let perfilAtual = "CRAS";
let encaminhamentoEmAnalise = null;

let chartStatusInstance = null;
let chartBeneficiosInstance = null;

let relatorioAtual = [];

function gerarId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

function salvarStorage() {
    try {
        localStorage.setItem("sis_familias", JSON.stringify(familias));
        localStorage.setItem("sis_entregas", JSON.stringify(entregas));
        localStorage.setItem("sis_encaminhamentos", JSON.stringify(encaminhamentos));
        localStorage.setItem("sis_concessoes", JSON.stringify(concessoes));
        localStorage.setItem("sis_historico", JSON.stringify(historico));

        return true;

    } catch (erro) {
        console.error("Erro ao salvar dados:", erro);
        mostrarAlerta("Não foi possível salvar os dados no navegador.", "error");
        return false;
    }
}

/* ---------------------------------------------------------
   3. FUNÇÕES AUXILIARES
--------------------------------------------------------- */

function obterDataLocal() {
    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

function dataParaISO(data) {
    if (!data) return "";

    if (typeof data === "string") {
        return data.slice(0, 10);
    }

    const d = new Date(data);

    if (Number.isNaN(d.getTime())) return "";

    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

function formatarData(data) {
    const iso = dataParaISO(data);

    if (!iso) return "-";

    const [ano, mes, dia] = iso.split("-");

    return `${dia}/${mes}/${ano}`;
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function obterFamilia(id) {
    return familias.find(f => String(f.id) === String(id));
}

function obterNomeFamilia(id) {
    const familia = obterFamilia(id);

    return familia ? familia.nome : "Família não identificada";
}

function criarSnapshotFamilia(familia) {
    if (!familia) return null;

    return {
        nome: familia.nome || "",
        bairro: familia.bairro || "",
        unidade: familia.unidade || "Não informada",
        nis: familia.nis || "",
        dependentes: Number(familia.dependentes) || 0,
        renda: Number(familia.renda) || 0
    };
}

function obterEncaminhamento(id) {
    return encaminhamentos.find(e => String(e.id) === String(id));
}

function obterResponsavel(valor) {
    return String(valor || "Não informado").trim() || "Não informado";
}

function obterStatusClasse(status) {
    const classes = {
        "Encaminhado": "bg-blue-100 text-blue-800",
        "Recebido": "bg-indigo-100 text-indigo-800",
        "Em análise": "bg-amber-100 text-amber-800",
        "Aguardando complementação": "bg-orange-100 text-orange-800",
        "Reencaminhado": "bg-cyan-100 text-cyan-800",
        "Deferido": "bg-emerald-100 text-emerald-800",
        "Indeferido": "bg-red-100 text-red-800",
        "Parcialmente deferido": "bg-amber-100 text-amber-800",
        "Decidido": "bg-emerald-100 text-emerald-800",
        "Encerrado": "bg-slate-200 text-slate-700"
    };

    return classes[status] || "bg-slate-100 text-slate-700";
}

function badgeStatus(status) {
    return `
        <span class="inline-block px-2 py-1 rounded-full text-xs font-semibold ${obterStatusClasse(status)}">
            ${escaparHTML(status)}
        </span>
    `;
}

/*
    Classifica o encaminhamento considerando as decisões
    individuais dos benefícios solicitados.
*/

function calcularStatusDecisao(beneficios) {
    if (!beneficios || beneficios.length === 0) {
        return "Em análise";
    }

    if (beneficios.some(b => b.decisao === "Pendente")) {
        return "Em análise";
    }

    if (beneficios.every(b => b.decisao === "Aprovado")) {
        return "Deferido";
    }

    if (beneficios.every(b => b.decisao === "Não aprovado")) {
        return "Indeferido";
    }

    return "Parcialmente deferido";
}

function registrarHistorico(encaminhamentoId, setor, responsavel, acao, observacao = "") {
    historico.push({
        id: gerarId(),
        encaminhamentoId,
        data: obterDataLocal(),
        setor,
        responsavel: obterResponsavel(responsavel),
        acao,
        observacao
    });
}

function exigirPerfil(perfil) {
    if (perfilAtual !== perfil) {
        mostrarAlerta(
            `Esta ação está disponível apenas no perfil ${perfil === "CRAS" ? "CRAS" : "Departamento"}.`,
            "error"
        );

        return false;
    }

    return true;
}

/* ---------------------------------------------------------
   4. ALERTAS
--------------------------------------------------------- */

let alertaTimeout = null;

function mostrarAlerta(mensagem, tipo = "success") {
    const box = document.getElementById("alert-box");
    const texto = document.getElementById("alert-message");

    if (!box || !texto) return;

    box.className =
        "mb-6 p-4 rounded-lg shadow-sm flex items-center justify-between text-white " +
        (tipo === "success" ? "bg-emerald-600" : "bg-red-600");

    texto.textContent = mensagem;
    box.classList.remove("hidden");

    clearTimeout(alertaTimeout);

    alertaTimeout = setTimeout(() => {
        box.classList.add("hidden");
    }, 4500);
}

function closeAlert() {
    document.getElementById("alert-box")?.classList.add("hidden");
}

/* ---------------------------------------------------------
   5. PERFIL DEMONSTRATIVO
--------------------------------------------------------- */

function alterarPerfil() {
    perfilAtual = document.getElementById("perfil-atual").value;

    document.getElementById("perfil-aviso-texto").textContent =
        perfilAtual === "CRAS" ? "CRAS" : "Departamento";

    atualizarPermissoes();
    atualizarTelas();
    atualizarDashboard();

    mostrarAlerta(
        `Perfil demonstrativo alterado para ${perfilAtual === "CRAS" ? "CRAS" : "Departamento"}.`,
        "success"
    );
}

function atualizarPermissoes() {
    const botaoEncaminhamento = document.getElementById("btn-encaminhamentos");
    const botaoAnalise = document.getElementById("btn-departamento");
    const botaoEntregas = document.getElementById("btn-entregas");

    if (botaoEncaminhamento) {
        botaoEncaminhamento.classList.toggle("hidden", perfilAtual !== "CRAS");
    }

    if (botaoAnalise) {
        botaoAnalise.classList.toggle("hidden", perfilAtual !== "DEPARTAMENTO");
    }

    if (botaoEntregas) {
        botaoEntregas.classList.toggle("hidden", perfilAtual !== "DEPARTAMENTO");
    }
}

function atualizarTelas() {
    renderizarFamilias();
    popularFamiliasEncaminhamento();
    renderizarEncaminhamentos();
    renderizarAnalise();
    renderizarConcessoes();
    renderizarEntregas();
}

/* ---------------------------------------------------------
   6. NAVEGAÇÃO
--------------------------------------------------------- */

function switchTab(tabId) {
    const permitidos = {
        dashboard: true,
        familias: true,
        encaminhamentos: perfilAtual === "CRAS",
        departamento: perfilAtual === "DEPARTAMENTO",
        entregas: perfilAtual === "DEPARTAMENTO",
        relatorios: true
    };

    if (!permitidos[tabId]) {
        mostrarAlerta("Seu perfil demonstrativo não possui acesso a este módulo.", "error");
        return;
    }

    document.querySelectorAll(".tab-content").forEach(secao => {
        secao.classList.add("hidden");
    });

    document.querySelectorAll(".tab-btn").forEach(botao => {
        botao.classList.remove(
            "border-emerald-600",
            "text-emerald-700",
            "bg-emerald-50"
        );

        botao.classList.add("border-transparent", "text-slate-600");
    });

    const secao = document.getElementById(`tab-${tabId}`);
    const botao = document.getElementById(`btn-${tabId}`);

    if (!secao || !botao) return;

    secao.classList.remove("hidden");

    botao.classList.add(
        "border-emerald-600",
        "text-emerald-700",
        "bg-emerald-50"
    );

    botao.classList.remove("border-transparent", "text-slate-600");

    if (tabId === "dashboard") atualizarDashboard();
    if (tabId === "familias") renderizarFamilias();

    if (tabId === "encaminhamentos") {
        popularFamiliasEncaminhamento();
        renderizarEncaminhamentos();
    }

    if (tabId === "departamento") renderizarAnalise();

    if (tabId === "entregas") {
        renderizarConcessoes();
        renderizarEntregas();
    }

    if (tabId === "relatorios") gerarRelatorio();
}

/* ---------------------------------------------------------
   7. CADASTRO DE FAMÍLIAS
--------------------------------------------------------- */

function salvarFamilia(event) {
    event.preventDefault();

    const nome = document.getElementById("fam-nome").value.trim();
    const cpf = document.getElementById("fam-cpf").value.trim();
    const cpfNumeros = cpf.replace(/\D/g, "");
    const nis = document.getElementById("fam-nis").value.trim();
    const bairro = document.getElementById("fam-bairro").value.trim();
    const unidade = document.getElementById("fam-unidade").value;
    const telefone = document.getElementById("fam-telefone").value.trim();
    const dependentes = Number(document.getElementById("fam-dependentes").value);
    const renda = Number(document.getElementById("fam-renda").value);
    const obs = document.getElementById("fam-obs").value.trim();

    if (!nome || !bairro || !unidade) {
        mostrarAlerta("Preencha os campos obrigatórios.", "error");
        return;
    }

    if (cpfNumeros.length !== 11) {
        mostrarAlerta("O CPF deve conter 11 dígitos.", "error");
        return;
    }

    const cpfExiste = familias.some(f =>
        String(f.cpf || "").replace(/\D/g, "") === cpfNumeros
    );

    if (cpfExiste) {
        mostrarAlerta("Já existe uma família cadastrada com esse CPF.", "error");
        return;
    }

    if (!Number.isFinite(dependentes) || dependentes < 0) {
        mostrarAlerta("Informe uma quantidade válida de dependentes.", "error");
        return;
    }

    if (!Number.isFinite(renda) || renda < 0) {
        mostrarAlerta("Informe uma renda válida.", "error");
        return;
    }

    const novaFamilia = {
        id: gerarId(),
        nome,
        cpf,
        nis: nis || "Não informado",
        bairro,
        unidade,
        telefone: telefone || "",
        dependentes,
        renda,
        obs: obs || ""
    };

    familias.push(novaFamilia);

    if (!salvarStorage()) {
        familias.pop();
        return;
    }

    document.getElementById("form-familia").reset();

    mostrarAlerta("Família cadastrada com sucesso!", "success");

    renderizarFamilias();
    popularFamiliasEncaminhamento();
    atualizarDashboard();
}

function renderizarFamilias() {
    const tbody = document.getElementById("tabela-familias");

    if (!tbody) return;

    const busca = (
        document.getElementById("busca-familias")?.value || ""
    ).toLowerCase();

    const filtradas = familias.filter(f => {
        const texto = [
            f.nome,
            f.cpf,
            f.bairro,
            f.unidade
        ].join(" ").toLowerCase();

        return texto.includes(busca);
    });

    if (filtradas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="p-4 text-center text-slate-500">
                    Nenhuma família encontrada.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = filtradas.map(f => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-semibold">${escaparHTML(f.nome)}</td>
            <td class="p-3">${escaparHTML(f.bairro || "-")}</td>
            <td class="p-3">${escaparHTML(f.unidade || "Não informada")}</td>
            <td class="p-3">${formatarMoeda(f.renda)}</td>
        </tr>
    `).join("");
}

/* ---------------------------------------------------------
   8. CRIAÇÃO DE ENCAMINHAMENTOS
--------------------------------------------------------- */

function popularFamiliasEncaminhamento() {
    const select = document.getElementById("enc-familia");

    if (!select) return;

    const valorAtual = select.value;

    select.innerHTML = '<option value="">Selecione uma família</option>';

    familias.forEach(f => {
        const option = document.createElement("option");

        option.value = f.id;
        option.textContent = `${f.nome} — ${f.bairro || "Bairro não informado"}`;

        select.appendChild(option);
    });

    if (familias.some(f => String(f.id) === valorAtual)) {
        select.value = valorAtual;
    }
}

function adicionarBeneficioSolicitado() {
    const lista = document.getElementById("lista-beneficios-solicitados");

    if (!lista) return;

    const linha = document.createElement("div");

    linha.className =
        "beneficio-solicitado grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-3 rounded-lg border";

    linha.innerHTML = `
        <div class="sm:col-span-8">
            <label class="form-label">Tipo de benefício</label>
            <select class="beneficio-tipo form-input">
                ${TIPOS_BENEFICIO.map(tipo =>
                    `<option value="${escaparHTML(tipo)}">${escaparHTML(tipo)}</option>`
                ).join("")}
            </select>
        </div>

        <div class="sm:col-span-2">
            <label class="form-label">Quantidade</label>
            <input type="number" min="1" step="1" value="1"
                class="beneficio-quantidade form-input">
        </div>

        <div class="sm:col-span-2 flex items-end">
            <button type="button" onclick="removerBeneficioSolicitado(this)"
                class="w-full bg-red-100 text-red-700 rounded-lg px-3 py-2 text-sm">
                <i class="fa-solid fa-trash"></i> Remover
            </button>
        </div>
    `;

    lista.appendChild(linha);
}

function removerBeneficioSolicitado(botao) {
    botao.closest(".beneficio-solicitado")?.remove();
}

function criarEncaminhamento(event) {
    event.preventDefault();

    if (!exigirPerfil("CRAS")) return;

    const familiaId = document.getElementById("enc-familia").value;
    const responsavel = document.getElementById("enc-responsavel").value.trim();
    const justificativa = document.getElementById("enc-justificativa").value.trim();

    const familia = obterFamilia(familiaId);

    if (!familia) {
        mostrarAlerta("Selecione uma família válida.", "error");
        return;
    }

    if (!responsavel || !justificativa) {
        mostrarAlerta("Informe o profissional e a justificativa técnica.", "error");
        return;
    }

    const linhas = [
        ...document.querySelectorAll(".beneficio-solicitado")
    ];

    if (linhas.length === 0) {
        mostrarAlerta("Adicione pelo menos um benefício solicitado.", "error");
        return;
    }

    const beneficios = linhas.map(linha => ({
        id: gerarId(),
        tipo: linha.querySelector(".beneficio-tipo").value,
        quantidadeSolicitada: Number(
            linha.querySelector(".beneficio-quantidade").value
        ),
        decisao: "Pendente",
        quantidadeAprovada: 0,
        justificativaDecisao: ""
    }));

    if (beneficios.some(b =>
        !Number.isInteger(b.quantidadeSolicitada) ||
        b.quantidadeSolicitada < 1
    )) {
        mostrarAlerta("Todas as quantidades devem ser números inteiros maiores que zero.", "error");
        return;
    }

    const protocolo = `SS-${new Date().getFullYear()}-${String(encaminhamentos.length + 1).padStart(4, "0")}`;

    const novoEncaminhamento = {
        id: gerarId(),
        protocolo,
        familiaId: familia.id,
        familiaSnapshot: criarSnapshotFamilia(familia),
        unidadeOrigem: familia.unidade || "CRAS não informado",
        dataCriacao: obterDataLocal(),
        responsavelOrigem: responsavel,
        justificativaOriginal: justificativa,
        status: "Encaminhado",
        beneficios,
        complementacoes: [],
        dataDecisao: null,
        responsavelConcessao: ""
    };

    encaminhamentos.push(novoEncaminhamento);

    registrarHistorico(
        novoEncaminhamento.id,
        "CRAS",
        responsavel,
        "Encaminhamento enviado ao Departamento",
        `Protocolo ${protocolo} criado com ${beneficios.length} benefício(s).`
    );

    if (!salvarStorage()) {
        encaminhamentos.pop();
        historico.pop();
        return;
    }

    document.getElementById("form-encaminhamento").reset();
    document.getElementById("lista-beneficios-solicitados").innerHTML = "";

    adicionarBeneficioSolicitado();

    mostrarAlerta(`Encaminhamento ${protocolo} enviado com sucesso!`, "success");

    renderizarEncaminhamentos();
    renderizarAnalise();
    atualizarDashboard();
}

/* ---------------------------------------------------------
   9. LISTAGEM E ACOMPANHAMENTO DO CRAS
--------------------------------------------------------- */

function renderizarEncaminhamentos() {
    const tbody = document.getElementById("tabela-encaminhamentos");

    if (!tbody) return;

    let lista = [...encaminhamentos];

    if (perfilAtual === "CRAS") {
        lista = lista.filter(e =>
            !e.unidadeOrigem ||
            e.unidadeOrigem === "CRAS" ||
            e.unidadeOrigem.startsWith("CRAS")
        );
    }

    lista.sort((a, b) =>
        dataParaISO(b.dataCriacao).localeCompare(dataParaISO(a.dataCriacao))
    );

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="p-4 text-center text-slate-500">
                    Nenhum encaminhamento registrado.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = lista.map(e => {
        const familia = e.familiaSnapshot?.nome || obterNomeFamilia(e.familiaId);

        const podeComplementar =
            e.status === "Aguardando complementação";

        return `
            <tr class="hover:bg-slate-50">
                <td class="p-3 font-semibold">${escaparHTML(e.protocolo)}</td>
                <td class="p-3">${escaparHTML(familia)}</td>
                <td class="p-3">${formatarData(e.dataCriacao)}</td>
                <td class="p-3">${badgeStatus(e.status)}</td>
                <td class="p-3">
                    <button onclick="visualizarEncaminhamento('${e.id}')"
                        class="text-blue-700 font-semibold mr-2">
                        Visualizar
                    </button>

                    ${podeComplementar && perfilAtual === "CRAS" ? `
                        <button onclick="responderComplementacao('${e.id}')"
                            class="text-emerald-700 font-semibold">
                            Complementar
                        </button>
                    ` : ""}
                </td>
            </tr>
        `;
    }).join("");
}

function visualizarEncaminhamento(id) {
    const e = obterEncaminhamento(id);

    if (!e) return;

    const beneficios = e.beneficios.map(b => `
        <li class="mb-1">
            ${escaparHTML(b.tipo)} — solicitado: ${b.quantidadeSolicitada};
            decisão: ${escaparHTML(b.decisao)};
            aprovado: ${b.quantidadeAprovada || 0};
            ${escaparHTML(b.justificativaDecisao || "")}
        </li>
    `).join("");

    const complementos = (e.complementacoes || []).map(c => `
        <div class="border-l-4 border-amber-400 pl-3 py-2 mb-2">
            <p class="text-xs text-slate-500">${formatarData(c.data)} — ${escaparHTML(c.autor)}</p>
            <p>${escaparHTML(c.texto)}</p>
            ${c.resposta ? `
                <p class="mt-2 text-emerald-700">
                    <strong>Resposta do CRAS:</strong> ${escaparHTML(c.resposta)}
                </p>
            ` : ""}
        </div>
    `).join("");

    const movimentos = historico
        .filter(h => h.encaminhamentoId === e.id)
        .map(h => `
            <li class="mb-2">
                <strong>${formatarData(h.data)} — ${escaparHTML(h.acao)}</strong>
                <p class="text-xs text-slate-500">${escaparHTML(h.setor)} | ${escaparHTML(h.responsavel)}</p>
                <p>${escaparHTML(h.observacao)}</p>
            </li>
        `).join("");

    const conteudo = `
        <div class="space-y-3 text-sm">
            <p><strong>Protocolo:</strong> ${escaparHTML(e.protocolo)}</p>
            <p><strong>Família:</strong> ${escaparHTML(e.familiaSnapshot?.nome || obterNomeFamilia(e.familiaId))}</p>
            <p><strong>Unidade de origem:</strong> ${escaparHTML(e.unidadeOrigem)}</p>
            <p><strong>Encaminhado por:</strong> ${escaparHTML(e.responsavelOrigem || "Não informado")}</p>
            <p><strong>Concedido por:</strong> ${escaparHTML(e.responsavelConcessao || "Não informado")}</p>
            <p><strong>Data:</strong> ${formatarData(e.dataCriacao)}</p>
            <p><strong>Situação:</strong> ${escaparHTML(e.status)}</p>
            <div>
                <strong>Justificativa original:</strong>
                <p class="mt-1 whitespace-pre-wrap">${escaparHTML(e.justificativaOriginal)}</p>
            </div>
            <div><strong>Benefícios:</strong><ul class="list-disc pl-5 mt-1">${beneficios}</ul></div>
            <div><strong>Complementações:</strong>${complementos || "<p>Nenhuma.</p>"}</div>
            <div><strong>Histórico:</strong><ul class="border-l pl-4 mt-2">${movimentos || "<li>Sem movimentações.</li>"}</ul></div>
        </div>
    `;

    abrirModal("Detalhes do encaminhamento", conteudo);
}

/* ---------------------------------------------------------
   10. COMPLEMENTAÇÃO SOLICITADA PELO DEPARTAMENTO
--------------------------------------------------------- */

function responderComplementacao(id) {
    if (!exigirPerfil("CRAS")) return;

    const e = obterEncaminhamento(id);

    if (!e || e.status !== "Aguardando complementação") {
        mostrarAlerta("Este encaminhamento não está aguardando complementação.", "error");
        return;
    }

    const pendente = [...(e.complementacoes || [])]
        .reverse()
        .find(c => !c.resposta);

    if (!pendente) {
        mostrarAlerta("Não foi localizada uma solicitação pendente.", "error");
        return;
    }

    const resposta = prompt(
        `Solicitação do Departamento:\n\n${pendente.texto}\n\nDigite a complementação da equipe do CRAS:`
    );

    if (!resposta || !resposta.trim()) return;

    pendente.resposta = resposta.trim();
    pendente.dataResposta = obterDataLocal();
    pendente.autorResposta = "Equipe de referência do CRAS";

    e.status = "Reencaminhado";

    registrarHistorico(
        e.id,
        "CRAS",
        "Equipe de referência",
        "Complementação enviada ao Departamento",
        resposta.trim()
    );

    if (!salvarStorage()) return;

    mostrarAlerta("Complementação registrada. O encaminhamento retornou ao Departamento.", "success");

    renderizarEncaminhamentos();
    renderizarAnalise();
    atualizarDashboard();
}

/* ---------------------------------------------------------
   11. CENTRAL DE ANÁLISE DO DEPARTAMENTO
--------------------------------------------------------- */

function renderizarAnalise() {
    const tbody = document.getElementById("tabela-analise");

    if (!tbody) return;

    const lista = [...encaminhamentos].sort((a, b) =>
        dataParaISO(b.dataCriacao).localeCompare(dataParaISO(a.dataCriacao))
    );

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="p-4 text-center text-slate-500">
                    Nenhum encaminhamento recebido.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = lista.map(e => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-semibold">${escaparHTML(e.protocolo)}</td>
            <td class="p-3">${escaparHTML(e.familiaSnapshot?.nome || obterNomeFamilia(e.familiaId))}</td>
            <td class="p-3">${escaparHTML(e.unidadeOrigem)}</td>
            <td class="p-3">${formatarData(e.dataCriacao)}</td>
            <td class="p-3">${badgeStatus(e.status)}</td>
            <td class="p-3">
                <button onclick="abrirAnalise('${e.id}')"
                    class="text-blue-700 font-semibold">
                    Analisar
                </button>
            </td>
        </tr>
    `).join("");
}

function abrirAnalise(id) {
    if (!exigirPerfil("DEPARTAMENTO")) return;

    const e = obterEncaminhamento(id);

    if (!e) return;

    encaminhamentoEmAnalise = id;

    if (e.status === "Encaminhado" || e.status === "Reencaminhado") {
        e.status = "Em análise";
    }

    const snapshot = e.familiaSnapshot || {};

    document.getElementById("analise-protocolo").textContent =
        `${e.protocolo} — ${snapshot.nome || obterNomeFamilia(e.familiaId)}`;

    document.getElementById("analise-dados-familia").innerHTML = `
        <strong>Dados da família no momento do encaminhamento</strong>
        <p>Responsável: ${escaparHTML(snapshot.nome || "-")}</p>
        <p>Bairro: ${escaparHTML(snapshot.bairro || "-")}</p>
        <p>Unidade de origem: ${escaparHTML(e.unidadeOrigem)}</p>
        <p>Renda familiar informada: ${formatarMoeda(snapshot.renda)}</p>
    `;

    document.getElementById("analise-justificativa").innerHTML = `
        <strong>Justificativa original do CRAS</strong>
        <p class="mt-2 whitespace-pre-wrap">${escaparHTML(e.justificativaOriginal)}</p>
    `;

    const painel = document.getElementById("analise-beneficios");

    painel.innerHTML = e.beneficios.map(b => `
        <div class="border rounded-lg p-4 beneficio-analise" data-beneficio-id="${b.id}">
            <h4 class="font-bold">${escaparHTML(b.tipo)}</h4>
            <p class="text-sm text-slate-500 mb-3">
                Quantidade solicitada: ${b.quantidadeSolicitada}
            </p>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                    <label class="form-label">Decisão</label>
                    <select class="decisao-beneficio form-input">
                        <option value="Pendente" ${b.decisao === "Pendente" ? "selected" : ""}>Pendente</option>
                        <option value="Aprovado" ${b.decisao === "Aprovado" ? "selected" : ""}>Aprovado integralmente</option>
                        <option value="Aprovado parcialmente" ${b.decisao === "Aprovado parcialmente" ? "selected" : ""}>Aprovado parcialmente</option>
                        <option value="Não aprovado" ${b.decisao === "Não aprovado" ? "selected" : ""}>Não aprovado</option>
                    </select>
                </div>

                <div>
                    <label class="form-label">Quantidade aprovada</label>
                    <input type="number" min="0" step="1"
                        max="${b.quantidadeSolicitada}"
                        value="${b.quantidadeAprovada || 0}"
                        class="quantidade-aprovada form-input">
                </div>

                <div>
                    <label class="form-label">Justificativa da decisão</label>
                    <input type="text"
                        value="${escaparHTML(b.justificativaDecisao || "")}"
                        class="justificativa-decisao form-input"
                        placeholder="Motivo ou observação">
                </div>
            </div>
        </div>
    `).join("");

    document.getElementById("analise-responsavel-concessao").value =
        e.responsavelConcessao || "";

    document.getElementById("analise-complementacao").classList.add("hidden");
    document.getElementById("painel-analise").classList.remove("hidden");

    registrarHistorico(
        e.id,
        "Departamento",
        "Equipe do Departamento",
        "Encaminhamento aberto para análise",
        "Registro consultado na central de análise."
    );

    salvarStorage();
    renderizarAnalise();

    document.getElementById("painel-analise").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function fecharAnalise() {
    encaminhamentoEmAnalise = null;
    document.getElementById("painel-analise").classList.add("hidden");
}

function mostrarCampoComplementacao() {
    document.getElementById("analise-complementacao").classList.toggle("hidden");
}

function solicitarComplementacao() {
    if (!exigirPerfil("DEPARTAMENTO")) return;

    const e = obterEncaminhamento(encaminhamentoEmAnalise);

    if (!e) return;

    const texto = document.getElementById("texto-complementacao").value.trim();

    if (!texto) {
        mostrarAlerta("Descreva quais informações precisam ser complementadas.", "error");
        return;
    }

    if (!Array.isArray(e.complementacoes)) {
        e.complementacoes = [];
    }

    e.complementacoes.push({
        id: gerarId(),
        data: obterDataLocal(),
        autor: "Equipe do Departamento",
        texto,
        resposta: "",
        dataResposta: null
    });

    e.status = "Aguardando complementação";

    registrarHistorico(
        e.id,
        "Departamento",
        "Equipe do Departamento",
        "Complementação solicitada ao CRAS",
        texto
    );

    if (!salvarStorage()) return;

    document.getElementById("texto-complementacao").value = "";
    document.getElementById("analise-complementacao").classList.add("hidden");

    fecharAnalise();

    mostrarAlerta("Solicitação de complementação enviada ao CRAS.", "success");

    renderizarAnalise();
    renderizarEncaminhamentos();
    atualizarDashboard();
}

/* ---------------------------------------------------------
   12. DECISÃO POR BENEFÍCIO
--------------------------------------------------------- */

function salvarDecisaoEncaminhamento() {
    if (!exigirPerfil("DEPARTAMENTO")) return;

    const e = obterEncaminhamento(encaminhamentoEmAnalise);

    if (!e) return;

    const responsavelConcessao = document
        .getElementById("analise-responsavel-concessao")
        .value.trim();

    if (!responsavelConcessao) {
        mostrarAlerta("Informe o profissional responsável pela decisão/concessão.", "error");
        return;
    }

    const linhas = [
        ...document.querySelectorAll(".beneficio-analise")
    ];

    const novasDecisoes = [];

    for (const linha of linhas) {
        const beneficioId = linha.dataset.beneficioId;

        const decisao = linha.querySelector(".decisao-beneficio").value;
        const quantidade = Number(
            linha.querySelector(".quantidade-aprovada").value
        );
        const justificativa = linha.querySelector(".justificativa-decisao").value.trim();

        const beneficio = e.beneficios.find(b => b.id === beneficioId);

        if (!beneficio) continue;

        if (!Number.isInteger(quantidade) || quantidade < 0) {
            mostrarAlerta("Informe uma quantidade aprovada válida.", "error");
            return;
        }

        if (quantidade > beneficio.quantidadeSolicitada) {
            mostrarAlerta("A quantidade aprovada não pode superar a quantidade solicitada.", "error");
            return;
        }

        if (decisao === "Pendente") {
            mostrarAlerta("Conclua a decisão de todos os benefícios antes de salvar.", "error");
            return;
        }

        if (decisao === "Aprovado" && quantidade !== beneficio.quantidadeSolicitada) {
            mostrarAlerta("Para aprovação integral, a quantidade aprovada deve ser igual à solicitada.", "error");
            return;
        }

        if (decisao === "Aprovado parcialmente" &&
            (quantidade <= 0 || quantidade >= beneficio.quantidadeSolicitada)) {
            mostrarAlerta("A aprovação parcial deve ser maior que zero e menor que a quantidade solicitada.", "error");
            return;
        }

        if (decisao === "Não aprovado" && quantidade !== 0) {
            mostrarAlerta("Um benefício não aprovado deve ter quantidade aprovada igual a zero.", "error");
            return;
        }

        if (decisao === "Não aprovado" && !justificativa) {
            mostrarAlerta("Informe a justificativa para a não aprovação.", "error");
            return;
        }

        if (decisao === "Aprovado parcialmente" && !justificativa) {
            mostrarAlerta("Informe a justificativa para a aprovação parcial.", "error");
            return;
        }

        novasDecisoes.push({
            beneficio,
            decisao,
            quantidade,
            justificativa
        });
    }

    if (novasDecisoes.length !== e.beneficios.length) {
        mostrarAlerta("Não foi possível identificar todos os benefícios do encaminhamento.", "error");
        return;
    }

    novasDecisoes.forEach(item => {
        item.beneficio.decisao = item.decisao;
        item.beneficio.quantidadeAprovada = item.quantidade;
        item.beneficio.justificativaDecisao = item.justificativa;

        const concessaoExistente = concessoes.find(c =>
            c.encaminhamentoId === e.id &&
            c.beneficioId === item.beneficio.id
        );

        if (item.quantidade > 0) {
            if (concessaoExistente) {
                concessaoExistente.quantidadeAprovada = item.quantidade;
                concessaoExistente.responsavelConcessao = responsavelConcessao;
            } else {
                concessoes.push({
                    id: gerarId(),
                    encaminhamentoId: e.id,
                    beneficioId: item.beneficio.id,
                    familiaId: e.familiaId,
                    familiaSnapshot: e.familiaSnapshot,
                    unidadeOrigem: e.unidadeOrigem,
                    tipo: item.beneficio.tipo,
                    quantidadeAprovada: item.quantidade,
                    dataConcessao: obterDataLocal(),
                    responsavelConcessao
                });
            }
        } else if (concessaoExistente) {
            concessoes = concessoes.filter(c => c.id !== concessaoExistente.id);
        }
    });

    e.status = calcularStatusDecisao(e.beneficios);
    e.dataDecisao = obterDataLocal();
    e.responsavelConcessao = responsavelConcessao;

    registrarHistorico(
        e.id,
        "Departamento",
        responsavelConcessao,
        `Decisão registrada: ${e.status}`,
        "Decisões individuais dos benefícios foram registradas."
    );

    if (!salvarStorage()) return;

    fecharAnalise();

    mostrarAlerta("Decisões registradas com sucesso.", "success");

    renderizarAnalise();
    renderizarEncaminhamentos();
    renderizarConcessoes();
    atualizarDashboard();
}

/* ---------------------------------------------------------
   13. CONCESSÕES E ENTREGAS
--------------------------------------------------------- */

function quantidadeEntregue(concessaoId) {
    return entregas
        .filter(e => String(e.concessaoId) === String(concessaoId))
        .reduce((total, e) => total + (Number(e.quantidade) || 0), 0);
}

function renderizarConcessoes() {
    const tbody = document.getElementById("tabela-concessoes");

    if (!tbody) return;

    if (concessoes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="p-4 text-center text-slate-500">
                    Nenhuma concessão aprovada registrada.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = concessoes.map(c => {
        const entregue = quantidadeEntregue(c.id);
        const saldo = Math.max(0, c.quantidadeAprovada - entregue);

        return `
            <tr class="hover:bg-slate-50">
                <td class="p-3">${escaparHTML(c.familiaSnapshot?.nome || obterNomeFamilia(c.familiaId))}</td>
                <td class="p-3">${escaparHTML(c.tipo)}</td>
                <td class="p-3">${c.quantidadeAprovada}</td>
                <td class="p-3">${entregue}</td>
                <td class="p-3 font-bold ${saldo > 0 ? "text-amber-700" : "text-emerald-700"}">${saldo}</td>
                <td class="p-3">
                    ${saldo > 0 ? `
                        <button onclick="registrarEntrega('${c.id}')"
                            class="bg-emerald-600 text-white rounded px-3 py-1.5 text-xs font-semibold">
                            Registrar entrega
                        </button>
                    ` : `
                        <span class="text-emerald-700 text-xs font-semibold">Concluído</span>
                    `}
                </td>
            </tr>
        `;
    }).join("");
}

function registrarEntrega(concessaoId) {
    if (!exigirPerfil("DEPARTAMENTO")) return;

    const concessao = concessoes.find(c =>
        String(c.id) === String(concessaoId)
    );

    if (!concessao) return;

    const entregue = quantidadeEntregue(concessao.id);
    const saldo = concessao.quantidadeAprovada - entregue;

    if (saldo <= 0) {
        mostrarAlerta("Esta concessão já foi totalmente entregue.", "error");
        return;
    }

    const quantidadeTexto = prompt(
        `Benefício: ${concessao.tipo}\nQuantidade aprovada: ${concessao.quantidadeAprovada}\nJá entregue: ${entregue}\nSaldo: ${saldo}\n\nInforme a quantidade desta entrega:`,
        String(saldo)
    );

    if (quantidadeTexto === null) return;

    const quantidade = Number(quantidadeTexto);

    if (!Number.isInteger(quantidade) || quantidade <= 0 || quantidade > saldo) {
        mostrarAlerta("Quantidade inválida. Informe um número inteiro dentro do saldo disponível.", "error");
        return;
    }

    const responsavel = prompt("Nome do servidor responsável pela entrega:");

    if (!responsavel || !responsavel.trim()) {
        mostrarAlerta("Informe o responsável pela entrega.", "error");
        return;
    }

    const novaEntrega = {
        id: gerarId(),
        concessaoId: concessao.id,
        encaminhamentoId: concessao.encaminhamentoId,
        familiaId: concessao.familiaId,
        familiaSnapshot: concessao.familiaSnapshot,
        unidadeOrigem: concessao.unidadeOrigem || "",
        tipo: concessao.tipo,
        quantidade,
        data: obterDataLocal(),
        responsavel: responsavel.trim(),
        legado: false
    };

    entregas.push(novaEntrega);

    registrarHistorico(
        concessao.encaminhamentoId,
        "Departamento",
        responsavel.trim(),
        "Entrega de benefício registrada",
        `${quantidade} unidade(s) de ${concessao.tipo}.`
    );

    if (!salvarStorage()) {
        entregas.pop();
        return;
    }

    mostrarAlerta("Entrega registrada com sucesso.", "success");

    renderizarConcessoes();
    renderizarEntregas();
    atualizarDashboard();
}

function renderizarEntregas() {
    const tbody = document.getElementById("tabela-entregas");

    if (!tbody) return;

    const lista = [...entregas].sort((a, b) =>
        dataParaISO(b.data).localeCompare(dataParaISO(a.data))
    );

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="p-4 text-center text-slate-500">
                    Nenhuma entrega registrada.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = lista.map(e => `
        <tr class="hover:bg-slate-50">
            <td class="p-3">${formatarData(e.data)}</td>
            <td class="p-3">${escaparHTML(e.familiaSnapshot?.nome || obterNomeFamilia(e.familiaId))}</td>
            <td class="p-3">${escaparHTML(e.tipo)}</td>
            <td class="p-3">${Number(e.quantidade) || 1}</td>
            <td class="p-3">${escaparHTML(e.responsavel || "Não informado")}</td>
        </tr>
    `).join("");
}
function somarUnidadesEntregues(lista) {
    return lista.reduce((total, entrega) => {
        const quantidade = Number(entrega.quantidade);

        if (!Number.isFinite(quantidade) || quantidade <= 0) {
            return total;
        }

        return total + quantidade;
    }, 0);
}

/* ---------------------------------------------------------
   14. DASHBOARD
--------------------------------------------------------- */

function atualizarDashboard() {
    const elFamilias = document.getElementById("stat-familias");

    if (!elFamilias) return;

    document.getElementById("stat-familias").textContent = familias.length;
    document.getElementById("stat-encaminhamentos").textContent = encaminhamentos.length;

    const pendentes = encaminhamentos.filter(e =>
        ["Encaminhado", "Recebido", "Em análise", "Reencaminhado"].includes(e.status)
    ).length;

    document.getElementById("stat-pendentes").textContent = pendentes;
    document.getElementById("stat-entregas").textContent = entregas.length;

    atualizarGraficos();
    renderizarHistoricoDashboard();
}

function atualizarGraficos() {
    if (typeof Chart === "undefined") return;

    const contagemStatus = {};

    encaminhamentos.forEach(e => {
        contagemStatus[e.status] = (contagemStatus[e.status] || 0) + 1;
    });

    const ctxStatus = document.getElementById("chartStatus");

    if (ctxStatus) {
        if (chartStatusInstance) chartStatusInstance.destroy();

        chartStatusInstance = new Chart(ctxStatus, {
            type: "doughnut",
            data: {
                labels: Object.keys(contagemStatus),
                datasets: [{
                    data: Object.values(contagemStatus),
                    backgroundColor: [
                        "#2563eb",
                        "#4f46e5",
                        "#d97706",
                        "#ea580c",
                        "#0891b2",
                        "#059669",
                        "#dc2626",
                        "#64748b"
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    const contagemBeneficios = {};

    entregas.forEach(e => {
        contagemBeneficios[e.tipo] =
            (contagemBeneficios[e.tipo] || 0) + (Number(e.quantidade) || 1);
    });

    const ctxBeneficios = document.getElementById("chartBeneficios");

    if (ctxBeneficios) {
        if (chartBeneficiosInstance) chartBeneficiosInstance.destroy();

        chartBeneficiosInstance = new Chart(ctxBeneficios, {
            type: "bar",
            data: {
                labels: Object.keys(contagemBeneficios),
                datasets: [{
                    label: "Unidades entregues",
                    data: Object.values(contagemBeneficios),
                    backgroundColor: "#10b981",
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
}

function renderizarHistoricoDashboard() {
    const container = document.getElementById("dashboard-historico");

    if (!container) return;

    const recentes = [...historico]
        .sort((a, b) => dataParaISO(b.data).localeCompare(dataParaISO(a.data)))
        .slice(0, 6);

    if (recentes.length === 0) {
        container.innerHTML = `<p class="text-slate-500">Nenhuma movimentação registrada.</p>`;
        return;
    }

    container.innerHTML = recentes.map(h => `
        <div class="border-l-4 border-emerald-500 pl-3 py-1">
            <p class="font-semibold">${escaparHTML(h.acao)}</p>
            <p class="text-xs text-slate-500">
                ${formatarData(h.data)} · ${escaparHTML(h.setor)} · ${escaparHTML(h.responsavel)}
            </p>
            <p class="text-slate-600">${escaparHTML(h.observacao)}</p>
        </div>
    `).join("");
}

/* ---------------------------------------------------------
   15. RELATÓRIOS
--------------------------------------------------------- */

function obterFiltrosRelatorio() {
    return {
        inicio: document.getElementById("rel-inicio").value,
        fim: document.getElementById("rel-fim").value,
        unidade: document.getElementById("rel-unidade").value
    };
}

function dataDentroDoPeriodo(data, inicio, fim) {
    const iso = dataParaISO(data);

    if (!iso) return false;
    if (inicio && iso < inicio) return false;
    if (fim && iso > fim) return false;

    return true;
}

function unidadeCompativel(registro, unidade) {
    if (unidade === "todos") return true;

    const origem =
        registro.unidadeOrigem ||
        registro.familiaSnapshot?.unidade ||
        "";

    return origem === unidade;
}

function obterRegistrosRelatorio() {
    const filtros = obterFiltrosRelatorio();

    const registros = [];

    encaminhamentos.forEach(e => {
        if (!dataDentroDoPeriodo(e.dataCriacao, filtros.inicio, filtros.fim)) {
            return;
        }

        if (!unidadeCompativel(e, filtros.unidade)) return;

        registros.push({
            data: e.dataCriacao,
            tipo: "Encaminhamento",
            familia: e.familiaSnapshot?.nome || obterNomeFamilia(e.familiaId),
            familiaId: e.familiaId,
            descricao: `${e.protocolo} — ${e.beneficios.map(b => b.tipo).join(", ")}`,
            responsavel: obterResponsavel(e.responsavelOrigem),
            situacao: e.status
        });
    });

    concessoes.forEach(c => {
        if (!dataDentroDoPeriodo(c.dataConcessao, filtros.inicio, filtros.fim)) {
            return;
        }

        if (!unidadeCompativel(c, filtros.unidade)) return;

        registros.push({
            data: c.dataConcessao,
            tipo: "Concessão",
            familia: c.familiaSnapshot?.nome || obterNomeFamilia(c.familiaId),
            familiaId: c.familiaId,
            descricao: `${c.tipo} — ${c.quantidadeAprovada} unidade(s) concedida(s)`,
            responsavel: obterResponsavel(c.responsavelConcessao),
            situacao: "Concedido"
        });
    });

    entregas.forEach(e => {
        if (!dataDentroDoPeriodo(e.data, filtros.inicio, filtros.fim)) {
            return;
        }

        if (!unidadeCompativel(e, filtros.unidade)) return;

        registros.push({
            data: e.data,
            tipo: "Entrega",
            familia: e.familiaSnapshot?.nome || obterNomeFamilia(e.familiaId),
            familiaId: e.familiaId,
            descricao: `${e.tipo} — ${Number(e.quantidade) || 1} unidade(s)`,
            responsavel: obterResponsavel(e.responsavel),
            situacao: e.legado ? "Registro anterior ao novo fluxo" : "Entregue"
        });
    });

    return registros.sort((a, b) =>
        dataParaISO(b.data).localeCompare(dataParaISO(a.data))
    );
}

function obterEncaminhamentosFiltrados() {
    const filtros = obterFiltrosRelatorio();

    return encaminhamentos.filter(e =>
        dataDentroDoPeriodo(e.dataCriacao, filtros.inicio, filtros.fim) &&
        unidadeCompativel(e, filtros.unidade)
    );
}

function obterConcessoesFiltradas() {
    const filtros = obterFiltrosRelatorio();

    return concessoes.filter(c =>
        dataDentroDoPeriodo(c.dataConcessao, filtros.inicio, filtros.fim) &&
        unidadeCompativel(c, filtros.unidade)
    );
}

function obterEntregasFiltradas() {
    const filtros = obterFiltrosRelatorio();

    return entregas.filter(e =>
        dataDentroDoPeriodo(e.data, filtros.inicio, filtros.fim) &&
        unidadeCompativel(e, filtros.unidade)
    );
}

function definirPeriodoRelatorio() {
    const { inicio, fim } = obterFiltrosRelatorio();

    let periodo = "Todo o período";

    if (inicio && fim) {
        periodo = `${formatarData(inicio)} a ${formatarData(fim)}`;
    } else if (inicio) {
        periodo = `A partir de ${formatarData(inicio)}`;
    } else if (fim) {
        periodo = `Até ${formatarData(fim)}`;
    }

    document.getElementById("rel-periodo").textContent = periodo;
}

function renderizarResumoGerencial() {
    const encaminhamentosPeriodo = obterEncaminhamentosFiltrados();
    const concessoesPeriodo = obterConcessoesFiltradas();
    const entregasPeriodo = obterEntregasFiltradas();

    const familiasIdentificadas = new Set();

    encaminhamentosPeriodo.forEach(e => familiasIdentificadas.add(String(e.familiaId)));
    concessoesPeriodo.forEach(c => familiasIdentificadas.add(String(c.familiaId)));
    entregasPeriodo.forEach(e => familiasIdentificadas.add(String(e.familiaId)));

    document.getElementById("rel-encaminhamentos").textContent =
        encaminhamentosPeriodo.length;

    document.getElementById("rel-concessoes").textContent =
        concessoesPeriodo.length;

    document.getElementById("rel-unidades-entregues").textContent =
        entregasPeriodo.reduce((total, e) =>
            total + (Number(e.quantidade) || 1), 0
        );

    document.getElementById("rel-familias").textContent =
        familiasIdentificadas.size;

    document.getElementById("rel-deferidos").textContent =
        encaminhamentosPeriodo.filter(e => e.status === "Deferido").length;

    document.getElementById("rel-parciais").textContent =
        encaminhamentosPeriodo.filter(e => e.status === "Parcialmente deferido").length;

    document.getElementById("rel-indeferidos").textContent =
        encaminhamentosPeriodo.filter(e => e.status === "Indeferido").length;
}

function renderizarRelatorioBeneficios() {
    const tbody = document.getElementById("tabela-rel-beneficios");

    if (!tbody) return;

    const concessoesPeriodo = obterConcessoesFiltradas();
    const entregasPeriodo = obterEntregasFiltradas();

    const tipos = [...new Set([
        ...concessoesPeriodo.map(c => c.tipo),
        ...entregasPeriodo.map(e => e.tipo)
    ])].sort();

    if (tipos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="p-4 text-center text-slate-500">
                    Nenhuma concessão ou entrega encontrada no período.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = tipos.map(tipo => {
        const concessoesTipo = concessoesPeriodo.filter(c => c.tipo === tipo);
        const entregasTipo = entregasPeriodo.filter(e => e.tipo === tipo);

        const unidadesConcedidas = concessoesTipo.reduce(
            (total, c) => total + (Number(c.quantidadeAprovada) || 0),
            0
        );

        const unidadesEntregues = entregasTipo.reduce(
            (total, e) => total + (Number(e.quantidade) || 1),
            0
        );

        return `
            <tr class="hover:bg-slate-50">
                <td class="p-3 font-semibold">${escaparHTML(tipo)}</td>
                <td class="p-3">${concessoesTipo.length}</td>
                <td class="p-3">${unidadesConcedidas}</td>
                <td class="p-3">${unidadesEntregues}</td>
            </tr>
        `;
    }).join("");
}

function renderizarRelatorioProfissionais() {
    const tbody = document.getElementById("tabela-rel-profissionais");

    if (!tbody) return;

    const encaminhamentosPeriodo = obterEncaminhamentosFiltrados();
    const concessoesPeriodo = obterConcessoesFiltradas();
    const entregasPeriodo = obterEntregasFiltradas();

    const mapa = new Map();

    function obterContador(nome) {
        const chave = obterResponsavel(nome);

        if (!mapa.has(chave)) {
            mapa.set(chave, {
                nome: chave,
                encaminhamentos: 0,
                concessoes: 0,
                entregas: 0
            });
        }

        return mapa.get(chave);
    }

    encaminhamentosPeriodo.forEach(e => {
        obterContador(e.responsavelOrigem).encaminhamentos++;
    });

    concessoesPeriodo.forEach(c => {
        obterContador(c.responsavelConcessao).concessoes++;
    });

    entregasPeriodo.forEach(e => {
        obterContador(e.responsavel).entregas++;
    });

    const lista = [...mapa.values()].sort((a, b) =>
        a.nome.localeCompare(b.nome, "pt-BR")
    );

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="p-4 text-center text-slate-500">
                    Nenhuma movimentação profissional encontrada.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = lista.map(p => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-semibold">${escaparHTML(p.nome)}</td>
            <td class="p-3">${p.encaminhamentos}</td>
            <td class="p-3">${p.concessoes}</td>
            <td class="p-3">${p.entregas}</td>
        </tr>
    `).join("");
}

function renderizarRelatorioNominal() {
    const tbody = document.getElementById("tabela-rel-nominal");

    if (!tbody) return;

    const encaminhamentosPeriodo = obterEncaminhamentosFiltrados();
    const concessoesPeriodo = obterConcessoesFiltradas();
    const entregasPeriodo = obterEntregasFiltradas();

    const mapa = new Map();

    function obterFamiliaRelatorio(id, snapshot = null) {
        const chave = String(id);

        if (!mapa.has(chave)) {
            const familia = obterFamilia(id);

            mapa.set(chave, {
                id,
                nome: snapshot?.nome || familia?.nome || "Família não identificada",
                unidade: snapshot?.unidade || familia?.unidade || "Não informada",
                encaminhamentos: 0,
                beneficios: 0,
                unidadesConcedidas: 0,
                unidadesEntregues: 0
            });
        }

        return mapa.get(chave);
    }

    encaminhamentosPeriodo.forEach(e => {
        const registro = obterFamiliaRelatorio(e.familiaId, e.familiaSnapshot);
        registro.encaminhamentos++;
    });

    concessoesPeriodo.forEach(c => {
        const registro = obterFamiliaRelatorio(c.familiaId, c.familiaSnapshot);

        registro.beneficios++;
        registro.unidadesConcedidas += Number(c.quantidadeAprovada) || 0;
    });

    entregasPeriodo.forEach(e => {
        const registro = obterFamiliaRelatorio(e.familiaId, e.familiaSnapshot);

        registro.unidadesEntregues += Number(e.quantidade) || 1;
    });

    const lista = [...mapa.values()].sort((a, b) =>
        a.nome.localeCompare(b.nome, "pt-BR")
    );

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="p-4 text-center text-slate-500">
                    Nenhuma família encontrada no período.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = lista.map(f => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-semibold">${escaparHTML(f.nome)}</td>
            <td class="p-3">${escaparHTML(f.unidade)}</td>
            <td class="p-3">${f.encaminhamentos}</td>
            <td class="p-3">${f.beneficios}</td>
            <td class="p-3">${f.unidadesConcedidas}</td>
            <td class="p-3">${f.unidadesEntregues}</td>
            <td class="p-3 no-print">
                <button onclick="visualizarHistoricoFamilia('${String(f.id).replace(/'/g, "\\'")}')"
                    class="text-blue-700 font-semibold">
                    Consultar
                </button>
            </td>
        </tr>
    `).join("");
}

function visualizarHistoricoFamilia(familiaId) {
    const familia = obterFamilia(familiaId);

    const encaminhamentosFamilia = encaminhamentos.filter(e =>
        String(e.familiaId) === String(familiaId)
    );

    const concessoesFamilia = concessoes.filter(c =>
        String(c.familiaId) === String(familiaId)
    );

    const entregasFamilia = entregas.filter(e =>
        String(e.familiaId) === String(familiaId)
    );

    const nome =
        familia?.nome ||
        encaminhamentosFamilia[0]?.familiaSnapshot?.nome ||
        concessoesFamilia[0]?.familiaSnapshot?.nome ||
        entregasFamilia[0]?.familiaSnapshot?.nome ||
        "Família não identificada";

    const listaEncaminhamentos = encaminhamentosFamilia.map(e => `
        <div class="border rounded-lg p-3 mb-3">
            <p class="font-bold">${escaparHTML(e.protocolo)}</p>
            <p class="text-xs text-slate-500">${formatarData(e.dataCriacao)} · ${escaparHTML(e.unidadeOrigem)}</p>
            <p class="mt-1"><strong>Situação:</strong> ${escaparHTML(e.status)}</p>
            <p><strong>Encaminhado por:</strong> ${escaparHTML(e.responsavelOrigem || "Não informado")}</p>
            <p><strong>Concedido por:</strong> ${escaparHTML(e.responsavelConcessao || "Não informado")}</p>
            <ul class="list-disc pl-5 mt-2">
                ${e.beneficios.map(b => `
                    <li>
                        ${escaparHTML(b.tipo)} — ${escaparHTML(b.decisao)};
                        solicitado: ${b.quantidadeSolicitada};
                        aprovado: ${b.quantidadeAprovada || 0}
                    </li>
                `).join("")}
            </ul>
        </div>
    `).join("");

    const listaEntregas = entregasFamilia.map(e => `
        <div class="border-b py-2">
            <p><strong>${escaparHTML(e.tipo)}</strong> — ${Number(e.quantidade) || 1} unidade(s)</p>
            <p class="text-xs text-slate-500">
                ${formatarData(e.data)} · Responsável: ${escaparHTML(e.responsavel || "Não informado")}
            </p>
        </div>
    `).join("");

    const conteudo = `
        <div class="space-y-4 text-sm">
            <div>
                <p><strong>Responsável familiar:</strong> ${escaparHTML(nome)}</p>
                <p><strong>Encaminhamentos registrados:</strong> ${encaminhamentosFamilia.length}</p>
                <p><strong>Benefícios concedidos:</strong> ${concessoesFamilia.length}</p>
                <p><strong>Unidades concedidas:</strong> ${concessoesFamilia.reduce((t, c) => t + (Number(c.quantidadeAprovada) || 0), 0)}</p>
                <p><strong>Unidades entregues:</strong> ${entregasFamilia.reduce((t, e) => t + (Number(e.quantidade) || 1), 0)}</p>
            </div>

            <div>
                <h4 class="font-bold mb-2">Histórico de encaminhamentos e decisões</h4>
                ${listaEncaminhamentos || "<p>Nenhum encaminhamento registrado.</p>"}
            </div>

            <div>
                <h4 class="font-bold mb-2">Histórico de entregas</h4>
                ${listaEntregas || "<p>Nenhuma entrega registrada.</p>"}
            </div>
        </div>
    `;

    abrirModal("Histórico da família", conteudo);
}

function renderizarHistoricoRelatorio() {
    const tbody = document.getElementById("tabela-relatorio");

    if (!tbody) return;

    relatorioAtual = obterRegistrosRelatorio();

    if (relatorioAtual.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="p-5 text-center text-slate-500">
                    Nenhum registro encontrado no período.
                </td>
            </tr>
        `;

        return;
    }

    tbody.innerHTML = relatorioAtual.map(r => `
        <tr class="hover:bg-slate-50">
            <td class="p-3">${formatarData(r.data)}</td>
            <td class="p-3">${escaparHTML(r.tipo)}</td>
            <td class="p-3">${escaparHTML(r.familia)}</td>
            <td class="p-3">${escaparHTML(r.descricao)}</td>
            <td class="p-3">${escaparHTML(r.responsavel)}</td>
            <td class="p-3">${escaparHTML(r.situacao)}</td>
        </tr>
    `).join("");
}

function gerarRelatorio() {
    const { inicio, fim } = obterFiltrosRelatorio();

    if (inicio && fim && inicio > fim) {
        mostrarAlerta("A data inicial não pode ser posterior à data final.", "error");
        return;
    }

    definirPeriodoRelatorio();
    renderizarResumoGerencial();
    renderizarRelatorioBeneficios();
    renderizarRelatorioProfissionais();
    renderizarRelatorioNominal();
    renderizarHistoricoRelatorio();
}

function limparRelatorio() {
    document.getElementById("rel-inicio").value = "";
    document.getElementById("rel-fim").value = "";
    document.getElementById("rel-unidade").value = "todos";

    gerarRelatorio();
}

/* ---------------------------------------------------------
   16. EXPORTAÇÃO CSV
--------------------------------------------------------- */

function exportarCSV() {
    if (relatorioAtual.length === 0) {
        mostrarAlerta("Não existem registros para exportar.", "error");
        return;
    }

    const cabecalho = [
        "Data",
        "Tipo de registro",
        "Responsável familiar",
        "Descrição",
        "Responsável pelo procedimento",
        "Situação"
    ];

    const protegerFormula = valor => {
        let texto = String(valor ?? "");

        if (/^[\s]*[=+\-@]/.test(texto)) {
            texto = "'" + texto;
        }

        return `"${texto.replace(/"/g, '""')}"`;
    };

    const linhas = relatorioAtual.map(r => [
        formatarData(r.data),
        r.tipo,
        r.familia,
        r.descricao,
        r.responsavel,
        r.situacao
    ]);

    const csv = [cabecalho, ...linhas]
        .map(linha => linha.map(protegerFormula).join(";"))
        .join("\n");

    const arquivo = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");

    link.href = url;
    link.download = "relatorio_sissocial.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

/* ---------------------------------------------------------
   17. MODAL SIMPLES
--------------------------------------------------------- */

function abrirModal(titulo, conteudo) {
    fecharModal();

    const modal = document.createElement("div");

    modal.id = "modal-sissocial";
    modal.className =
        "fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4";

    modal.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto">
            <div class="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                <h3 class="font-bold text-lg">${escaparHTML(titulo)}</h3>
                <button onclick="fecharModal()" class="text-2xl text-slate-500">&times;</button>
            </div>
            <div class="p-5">${conteudo}</div>
            <div class="border-t p-4 text-right">
                <button onclick="fecharModal()" class="bg-slate-700 text-white px-4 py-2 rounded-lg">
                    Fechar
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", event => {
        if (event.target === modal) fecharModal();
    });
}

function fecharModal() {
    document.getElementById("modal-sissocial")?.remove();
}

/* ---------------------------------------------------------
   18. MÁSCARAS
--------------------------------------------------------- */

function mascaraCPF(campo) {
    let valor = campo.value.replace(/\D/g, "").slice(0, 11);

    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d{1,2})$/, "$1-$2");

    campo.value = valor;
}

function mascaraTelefone(campo) {
    let valor = campo.value.replace(/\D/g, "").slice(0, 11);

    if (valor.length <= 10) {
        valor = valor.replace(/(\d{2})(\d)/, "($1) $2");
        valor = valor.replace(/(\d{4})(\d)/, "$1-$2");
    } else {
        valor = valor.replace(/(\d{2})(\d)/, "($1) $2");
        valor = valor.replace(/(\d{5})(\d)/, "$1-$2");
    }

    campo.value = valor;
}

function formatarNIS(campo) {
    let valor = campo.value.replace(/\D/g, "").slice(0, 11);

    if (valor.length > 3) {
        valor = valor.replace(/^(\d{3})(\d)/, "$1.$2");
    }

    if (valor.length > 9) {
        valor = valor.replace(/^(\d{3})\.(\d{5})(\d)/, "$1.$2.$3");
    }

    campo.value = valor;
}

/* ---------------------------------------------------------
   19. INICIALIZAÇÃO
--------------------------------------------------------- */

function inicializarSistema() {
    document.querySelectorAll(".form-input").forEach(campo => {
        campo.classList.add(
            "w-full",
            "px-3",
            "py-2",
            "border",
            "border-slate-300",
            "rounded-lg",
            "text-sm",
            "bg-white",
            "focus:ring-2",
            "focus:ring-emerald-500",
            "outline-none"
        );
    });

    document.querySelectorAll(".form-label").forEach(label => {
        label.classList.add(
            "block",
            "text-xs",
            "font-bold",
            "uppercase",
            "text-slate-600",
            "mb-1"
        );
    });

    if (document.getElementById("lista-beneficios-solicitados")) {
        adicionarBeneficioSolicitado();
    }

    atualizarPermissoes();
    atualizarTelas();
    atualizarDashboard();

    switchTab("dashboard");
}

/* =========================================================
   20. RELATÓRIOS SELECIONÁVEIS E CONSOLIDAÇÃO
========================================================= */

let relatorioSelecionado = null;

const titulosRelatorios = {
    gerencial: "Relatório gerencial",
    beneficios: "Relatório por benefício",
    nominal: "Relatório nominal",
    profissionais: "Responsáveis e tramitação"
};

function selecionarRelatorio(tipo) {
    if (!titulosRelatorios[tipo]) return;

    relatorioSelecionado = tipo;

    document.getElementById("rel-opcoes").classList.add("hidden");
    document.getElementById("rel-area-conteudo").classList.remove("hidden");

    document.getElementById("rel-titulo-atual").textContent =
        titulosRelatorios[tipo];

    document.querySelectorAll(".rel-painel").forEach(painel => {
        painel.classList.add("hidden");
    });

    document.getElementById(`rel-painel-${tipo}`).classList.remove("hidden");

    gerarRelatorio();
}

function voltarRelatorios() {
    relatorioSelecionado = null;

    document.getElementById("rel-area-conteudo").classList.add("hidden");
    document.getElementById("rel-opcoes").classList.remove("hidden");
}

function gerarRelatorio() {
    const { inicio, fim } = obterFiltrosRelatorio();

    if (inicio && fim && inicio > fim) {
        mostrarAlerta(
            "A data inicial não pode ser posterior à data final.",
            "error"
        );
        return;
    }

    definirPeriodoRelatorio();

    if (!relatorioSelecionado) return;

    // O CSV será atualizado conforme o relatório selecionado.
    relatorioAtual = obterRegistrosRelatorio();

    switch (relatorioSelecionado) {
        case "gerencial":
            renderizarResumoGerencial();
            renderizarHistoricoRelatorio();
            break;

        case "beneficios":
            renderizarRelatorioBeneficios();
            break;

        case "nominal":
            renderizarRelatorioNominal();
            break;

        case "profissionais":
            renderizarRelatorioProfissionais();
            break;
    }
}

/* ---------------------------------------------------------
   RELATÓRIO POR BENEFÍCIO
--------------------------------------------------------- */

function renderizarRelatorioBeneficios() {
    const tbody = document.getElementById("tabela-rel-beneficios");

    if (!tbody) return;

    const encaminhamentosPeriodo = obterEncaminhamentosFiltrados();
    const concessoesPeriodo = obterConcessoesFiltradas();
    const entregasPeriodo = obterEntregasFiltradas();

    /*
       A lista de modalidades considera as três etapas.
       Assim, um benefício solicitado e ainda não decidido
       também aparece no relatório.
    */

    const tipos = [...new Set([
        ...encaminhamentosPeriodo.flatMap(e =>
            (e.beneficios || []).map(b => b.tipo)
        ),
        ...concessoesPeriodo.map(c => c.tipo),
        ...entregasPeriodo.map(e => e.tipo)
    ])].sort((a, b) => a.localeCompare(b, "pt-BR"));

    if (tipos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="p-4 text-center text-slate-500">
                    Nenhuma movimentação encontrada no período.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = tipos.map(tipo => {

        let solicitacoes = 0;
        let unidadesSolicitadas = 0;

        encaminhamentosPeriodo.forEach(e => {
            (e.beneficios || [])
                .filter(b => b.tipo === tipo)
                .forEach(b => {
                    solicitacoes++;
                    unidadesSolicitadas +=
                        Number(b.quantidadeSolicitada) || 0;
                });
        });

        const concessoesTipo = concessoesPeriodo.filter(c =>
            c.tipo === tipo
        );

        const entregasTipo = entregasPeriodo.filter(e =>
            e.tipo === tipo
        );

        const unidadesConcedidas = concessoesTipo.reduce(
            (total, c) =>
                total + (Number(c.quantidadeAprovada) || 0),
            0
        );

        const unidadesEntregues = entregasTipo.reduce(
            (total, e) =>
                total + (Number(e.quantidade) || 1),
            0
        );

        return `
            <tr class="hover:bg-slate-50">
                <td class="p-3 font-semibold">
                    ${escaparHTML(tipo)}
                </td>

                <td class="p-3">${solicitacoes}</td>

                <td class="p-3">${unidadesSolicitadas}</td>

                <td class="p-3">${concessoesTipo.length}</td>

                <td class="p-3">${unidadesConcedidas}</td>

                <td class="p-3">${entregasTipo.length}</td>

                <td class="p-3">${unidadesEntregues}</td>
            </tr>
        `;
    }).join("");
}

/* ---------------------------------------------------------
   RESPONSÁVEIS E TRAMITAÇÃO
--------------------------------------------------------- */

function renderizarRelatorioProfissionais() {
    const tbody = document.getElementById("tabela-rel-profissionais");

    if (!tbody) return;

    const encaminhamentosPeriodo = obterEncaminhamentosFiltrados();
    const concessoesPeriodo = obterConcessoesFiltradas();
    const entregasPeriodo = obterEntregasFiltradas();

    const mapa = new Map();

    function obterContador(nome) {
        const chave = obterResponsavel(nome);

        if (!mapa.has(chave)) {
            mapa.set(chave, {
                nome: chave,
                encaminhamentos: 0,
                concessoes: 0,
                entregas: 0
            });
        }

        return mapa.get(chave);
    }

    // Profissional responsável pelo encaminhamento no CRAS.
    encaminhamentosPeriodo.forEach(e => {
        obterContador(e.responsavelOrigem).encaminhamentos++;
    });

    // Profissional responsável pela decisão/concessão no Departamento.
    concessoesPeriodo.forEach(c => {
        obterContador(c.responsavelConcessao).concessoes++;
    });

    // Servidor responsável pela entrega.
    entregasPeriodo.forEach(e => {
        obterContador(e.responsavel).entregas++;
    });

    const lista = [...mapa.values()].sort((a, b) =>
        a.nome.localeCompare(b.nome, "pt-BR")
    );

    if (lista.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="p-4 text-center text-slate-500">
                    Nenhuma movimentação profissional encontrada.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = lista.map(p => `
        <tr class="hover:bg-slate-50">
            <td class="p-3 font-semibold">
                ${escaparHTML(p.nome)}
            </td>

            <td class="p-3">${p.encaminhamentos}</td>

            <td class="p-3">${p.concessoes}</td>

            <td class="p-3">${p.entregas}</td>
        </tr>
    `).join("");
}

/* ---------------------------------------------------------
   EXPORTAÇÃO CSV CONFORME RELATÓRIO SELECIONADO
--------------------------------------------------------- */

function exportarCSV() {
    if (!relatorioSelecionado) {
        mostrarAlerta("Selecione um relatório antes de exportar.", "error");
        return;
    }

    const cabecalho = [
        "Data",
        "Tipo de registro",
        "Responsável familiar",
        "Descrição",
        "Responsável pelo procedimento",
        "Situação"
    ];

    let linhas = [];

    if (relatorioSelecionado === "gerencial") {

        linhas = obterRegistrosRelatorio().map(r => [
            formatarData(r.data),
            r.tipo,
            r.familia,
            r.descricao,
            r.responsavel,
            r.situacao
        ]);

    } else if (relatorioSelecionado === "beneficios") {

        const encaminhamentosPeriodo = obterEncaminhamentosFiltrados();
        const concessoesPeriodo = obterConcessoesFiltradas();
        const entregasPeriodo = obterEntregasFiltradas();

        const tipos = [...new Set([
            ...encaminhamentosPeriodo.flatMap(e =>
                (e.beneficios || []).map(b => b.tipo)
            ),
            ...concessoesPeriodo.map(c => c.tipo),
            ...entregasPeriodo.map(e => e.tipo)
        ])].sort((a, b) => a.localeCompare(b, "pt-BR"));

        linhas = tipos.map(tipo => {

            let solicitacoes = 0;
            let unidadesSolicitadas = 0;

            encaminhamentosPeriodo.forEach(e => {
                (e.beneficios || [])
                    .filter(b => b.tipo === tipo)
                    .forEach(b => {
                        solicitacoes++;
                        unidadesSolicitadas +=
                            Number(b.quantidadeSolicitada) || 0;
                    });
            });

            const concessoesTipo = concessoesPeriodo.filter(c =>
                c.tipo === tipo
            );

            const entregasTipo = entregasPeriodo.filter(e =>
                e.tipo === tipo
            );

            const unidadesConcedidas = concessoesTipo.reduce(
                (t, c) => t + (Number(c.quantidadeAprovada) || 0),
                0
            );

            const unidadesEntregues = entregasTipo.reduce(
                (t, e) => t + (Number(e.quantidade) || 1),
                0
            );

            return [
                "",
                tipo,
                "",
                `Solicitações: ${solicitacoes}; Unidades solicitadas: ${unidadesSolicitadas}; Concessões: ${concessoesTipo.length}; Unidades concedidas: ${unidadesConcedidas}; Entregas: ${entregasTipo.length}; Unidades entregues: ${unidadesEntregues}`,
                "",
                ""
            ];
        });

    } else if (relatorioSelecionado === "profissionais") {

        const profissionais = [...document.querySelectorAll(
            "#tabela-rel-profissionais tr"
        )];

        linhas = profissionais.map(tr => {
            const celulas = [...tr.querySelectorAll("td")].map(td =>
                td.textContent.trim()
            );

            return [
                "",
                "Movimentação profissional",
                "",
                `Encaminhamentos pelo CRAS: ${celulas[1] || 0}; Concessões pelo Departamento: ${celulas[2] || 0}; Entregas: ${celulas[3] || 0}`,
                celulas[0] || "",
                ""
            ];
        }).filter(linha =>
            linha[4] && !linha[4].includes("Nenhuma movimentação")
        );

    } else if (relatorioSelecionado === "nominal") {

        const familias = [...document.querySelectorAll(
            "#tabela-rel-nominal tr"
        )];

        linhas = familias.map(tr => {
            const celulas = [...tr.querySelectorAll("td")].map(td =>
                td.textContent.trim()
            );

            return [
                "",
                "Relatório nominal",
                celulas[0] || "",
                `CRAS: ${celulas[1] || ""}; Encaminhamentos: ${celulas[2] || 0}; Benefícios concedidos: ${celulas[3] || 0}; Unidades concedidas: ${celulas[4] || 0}; Unidades entregues: ${celulas[5] || 0}`,
                "",
                ""
            ];
        }).filter(linha =>
            linha[2] && !linha[2].includes("Nenhuma família")
        );
    }

    if (linhas.length === 0) {
        mostrarAlerta("Não existem registros para exportar.", "error");
        return;
    }

    const protegerFormula = valor => {
        let texto = String(valor ?? "");

        if (/^[\s]*[=+\-@]/.test(texto)) {
            texto = "'" + texto;
        }

        return `"${texto.replace(/"/g, '""')}"`;
    };

    const csv = [cabecalho, ...linhas]
        .map(linha => linha.map(protegerFormula).join(";"))
        .join("\n");

    const arquivo = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");

    link.href = url;
    link.download = `sissocial_${relatorioSelecionado}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    mostrarAlerta("Relatório exportado com sucesso.", "success");
}

/* ---------------------------------------------------------
   AJUSTE DA LIMPEZA DOS FILTROS
--------------------------------------------------------- */

function limparRelatorio() {
    document.getElementById("rel-inicio").value = "";
    document.getElementById("rel-fim").value = "";
    document.getElementById("rel-unidade").value = "todos";

    gerarRelatorio();
}


document.addEventListener("DOMContentLoaded", inicializarSistema);
