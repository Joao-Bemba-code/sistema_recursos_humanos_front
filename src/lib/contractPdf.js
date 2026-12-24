import { jsPDF } from "jspdf";

var MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

var MOEDAS = { AOA: "Kz", USD: "USD", EUR: "EUR" };

// Usado apenas quando o registo da organização não tem o campo preenchido.
var EMPREGADOR_PADRAO = {
  nome: "Kamatambu Oficina de Artes Gráficas – Prestação de Serviços, Lda. (Grupo Kamatambu)",
  curto: "GRUPO KAMATAMBU",
  nif: "5001191497",
  sede: "Rua 22 de Janeiro, junto ao SIAC de Cacuaco, Luanda – Angola",
  representante: "Gabriel Kiala Essoco Ukonda Mbangui",
  cargo: "Gerente Geral",
  local: "Luanda",
};

var CABECALHO_TITULO = "GRUPO KAMATAMBU";
var CABECALHO_SUBTITULO = "Direção Geral e Governança | Serviços Centrais Partilhados (KSCP)";

var PAGINA = { largura: 210, altura: 297 };
var MARGEM = { esquerda: 20, direita: 20, topo: 26, fundo: 32 };
var LARGURA = PAGINA.largura - MARGEM.esquerda - MARGEM.direita;
var FONTE = "helvetica";

function texto(valor, def) {
  if (valor === null || valor === undefined || valor === "") return def;
  return String(valor);
}

// O numero_colaborador ja inclui o prefixo (COL-00015): retira-se aqui para o
// documento nao sair com o codigo duplicado (COL-COL-00015).
function numeroColaborador(valor, def) {
  var codigo = valor === null || valor === undefined ? "" : String(valor).trim();
  if (!codigo) return def;
  return codigo.replace(/^COL[-_ ]*/i, "") || def;
}

function morada(col) {
  if (!col) return "";
  return listaUnica([col.endereco, col.cidade, col.provincia]).join(", ");
}

function parseData(d) {
  if (!d) return null;
  var partes = String(d).slice(0, 10).split("-");
  if (partes.length === 3) {
    var dt = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
    return isNaN(dt.getTime()) ? null : dt;
  }
  var outra = new Date(d);
  return isNaN(outra.getTime()) ? null : outra;
}

function dataExt(d) {
  var dt = parseData(d);
  if (!dt) return "____ de ______________ de ______";
  return dt.getDate() + " de " + MESES[dt.getMonth()] + " de " + dt.getFullYear();
}

function dataCurta(d) {
  var dt = parseData(d);
  if (!dt) return "____/____/______";
  var dia = String(dt.getDate()).padStart(2, "0");
  var mes = String(dt.getMonth() + 1).padStart(2, "0");
  return dia + "/" + mes + "/" + dt.getFullYear();
}

function formatarMoeda(valor, moeda) {
  if (valor === null || valor === undefined || valor === "") return null;
  var numero = Number(valor);
  if (isNaN(numero)) return null;
  return numero.toLocaleString("pt-AO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " " + (MOEDAS[moeda] || moeda || "Kz");
}

var UNIDADES = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
var DEZ_A_DEZANOVE = ["dez", "onze", "doze", "treze", "catorze", "quinze", "dezasseis", "dezassete", "dezoito", "dezanove"];
var DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];

function porExtenso(valor) {
  var n = Math.abs(parseInt(valor, 10) || 0);
  if (!n) return "zero";
  if (n < 10) return UNIDADES[n];
  if (n < 20) return DEZ_A_DEZANOVE[n - 10];
  var dezena = Math.floor(n / 10);
  var unidade = n % 10;
  return DEZENAS[dezena] + (unidade ? " e " + UNIDADES[unidade] : "");
}

function numeroPorExtenso(valor) {
  return valor + " (" + porExtenso(valor) + ")";
}

function mesesEntre(inicio, fim) {
  var ini = parseData(inicio);
  var termo = parseData(fim);
  if (!ini || !termo) return null;
  var dias = Math.round((termo.getTime() - ini.getTime()) / 86400000) + 1;
  if (dias <= 0) return null;
  return Math.max(1, Math.round(dias / 30.44));
}

function listaUnica(partes) {
  var vistos = {};
  return partes.filter(function (parte) {
    var chave = String(parte || "").trim().toLowerCase();
    if (!chave || vistos[chave]) return false;
    vistos[chave] = true;
    return true;
  });
}

function dadosEmpregador(organizacao) {
  var org = organizacao || {};
  var sede = listaUnica([org.endereco, org.cidade, org.provincia, org.pais]).join(", ");
  var curto = org.nome_curto || (org.nome ? org.nome : EMPREGADOR_PADRAO.curto);
  var grupo = /^grupo/i.test(curto) ? curto : "Grupo " + curto;
  return {
    nome: org.nome || EMPREGADOR_PADRAO.nome,
    curto: curto,
    grupo: curto === EMPREGADOR_PADRAO.curto ? "Grupo Kamatambu" : grupo,
    nif: org.nif || EMPREGADOR_PADRAO.nif,
    sede: sede || EMPREGADOR_PADRAO.sede,
    email: org.email || "",
    telefone: org.telefone || "",
    website: org.website || "",
    representante: org.representante_nome || EMPREGADOR_PADRAO.representante,
    cargo: org.representante_cargo || EMPREGADOR_PADRAO.cargo,
    local: [org.cidade, org.provincia].filter(Boolean).join(", ") || EMPREGADOR_PADRAO.local,
  };
}

function codigoDocumento(contrato, prefixo, original) {
  var numero = String(contrato.numero || "").match(/(\d+)(?!.*\d)/);
  var sequencia = numero ? numero[1].slice(-2).padStart(2, "0") : "01";
  var inicio = parseData(contrato.data_inicio) || new Date();
  var revisao = original ? "Original. 00" : "Rev. 00";
  return "Cód.: " + prefixo + "-" + sequencia + "/" + inicio.getFullYear() + " | " + revisao;
}

function comSede(sede) {
  return /^(rua|avenida|av\.?|largo|travessa|praça|estrada|beco)/i.test(sede) ? "na " + sede : "em " + sede;
}

function linhaVencimento(rotulo, valor) {
  if (valor) return rotulo + ": " + valor + ";";
  return rotulo + ": _____________________,00 Kz (________________________________________ Kwanzas);";
}

function linhaSubsidio(rotulo, valor) {
  if (valor) return rotulo + ": " + valor + ";";
  return rotulo + ": _____________________,00 Kz (________________________________________ Kwanzas);";
}

// Horario do contrato lido da escala semanal do colaborador (dias da API
// /api/escalas: 0=domingo ... 6=sabado). Sem escala, usa o horario padrao da
// empresa: segunda a sexta, 08h00 as 16h00.
var DIAS_SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
var ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];

function escalaPadrao() {
  return [1, 2, 3, 4, 5].map(function (d) {
    return { dia_semana: d, hora_entrada: "08:00", hora_saida: "16:00", tem_almoco: true };
  });
}

function horaCurta(v) {
  if (!v) return "";
  return String(v).slice(0, 5);
}

function horaFmt(v) {
  var h = horaCurta(v);
  if (!/^\d{2}:\d{2}$/.test(h)) return h;
  return h.slice(0, 2) + "h" + h.slice(3, 5);
}

function paraMinutos(v) {
  var h = horaCurta(v);
  if (!/^\d{2}:\d{2}$/.test(h)) return null;
  var p = h.split(":");
  return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
}

function minutosTrabalhados(d) {
  var ini = paraMinutos(d.hora_entrada);
  var fim = paraMinutos(d.hora_saida);
  if (ini === null || fim === null) return 0;
  var duracao = Number(d.duracao_dias) || 0;
  var total = fim - ini;
  if (duracao > 0) total += duracao * 1440;
  else if (total <= 0) total += 1440;
  return total;
}

function juntarPartes(partes) {
  if (partes.length <= 1) return partes.join("");
  return partes.slice(0, -1).join(", ") + " e " + partes[partes.length - 1];
}

function descreverDias(nums) {
  var ordenados = ORDEM_SEMANA.filter(function (d) { return nums.indexOf(d) !== -1; });
  var partes = [];
  var i = 0;
  while (i < ordenados.length) {
    var bloco = [ordenados[i]];
    while (i + 1 < ordenados.length && ORDEM_SEMANA.indexOf(ordenados[i + 1]) === ORDEM_SEMANA.indexOf(ordenados[i]) + 1) {
      i++;
      bloco.push(ordenados[i]);
    }
    var a = bloco[0];
    var b = bloco[bloco.length - 1];
    if (bloco.length === 1) {
      partes.push((a >= 1 && a <= 5 ? "à " : "ao ") + DIAS_SEMANA[a]);
    } else {
      partes.push("de " + DIAS_SEMANA[a].replace("-feira", "") + " a " + (b >= 1 && b <= 5 ? DIAS_SEMANA[b] : DIAS_SEMANA[b].replace("-feira", "")));
    }
    i++;
  }
  return juntarPartes(partes);
}

function horarioDaEscala(dias) {
  if (!Array.isArray(dias) || !dias.length) return null;
  var grupos = [];
  var porChave = {};
  var temAlmoco = false;
  var totalMin = 0;
  dias.forEach(function (d) {
    if (!d) return;
    var dia = Number(d.dia_semana);
    if (isNaN(dia) || dia < 0 || dia > 6) return;
    var entrada = horaCurta(d.hora_entrada);
    var saida = horaCurta(d.hora_saida);
    if (!entrada || !saida) return;
    var duracao = Number(d.duracao_dias) || 0;
    if (d.tem_almoco !== false) temAlmoco = true;
    totalMin += minutosTrabalhados(d);
    var chave = entrada + "-" + saida + "-" + duracao;
    if (!porChave[chave]) {
      porChave[chave] = { entrada: entrada, saida: saida, duracao: duracao, dias: [] };
      grupos.push(porChave[chave]);
    }
    porChave[chave].dias.push(dia);
  });
  if (!grupos.length) return null;
  var frases = grupos.map(function (g) {
    var txt = descreverDias(g.dias) + ", das " + horaFmt(g.entrada) + " às " + horaFmt(g.saida);
    if (g.duracao > 0) txt += ", em turno de " + g.duracao + " dias";
    return txt;
  });
  var horas = totalMin / 60;
  var horasTexto = Math.round(horas) === horas
    ? numeroPorExtenso(Math.round(horas)) + " horas semanais"
    : String(horas.toFixed(1)).replace(".", ",") + " horas semanais";
  return { jornada: juntarPartes(frases), horas: horasTexto, temAlmoco: temAlmoco };
}

function textoHorario(ctx, estilo) {
  var h = horarioDaEscala(ctx.escala) || horarioDaEscala(escalaPadrao());
  var almoco = h.temAlmoco;
  if (estilo === "estagio") {
    return h.jornada + (almoco ? " (com 1 hora de intervalo para refeição)" : "") + ", registando diariamente a sua presença no sistema KAMR.H 1.0";
  }
  if (estilo === "indeterminado") {
    return "de " + h.horas + " (" + h.jornada + (almoco ? ", com 1 hora de intervalo" : "") + "), sendo obrigatório o registo diário no sistema KAMGEST 1.0";
  }
  return "de " + h.horas + ", distribuídas " + h.jornada + (almoco ? " (com 1 hora de intervalo para descanso/refeição)" : "") + ", com registo obrigatório no sistema biométrico/digital KAMGEST 1.0";
}

// Unidade Organica do contrato: usa o local de trabalho do contrato e, quando
// este esta vazio, a unidade/departamento do colaborador.
function unidadeOrganica(ctx) {
  var c = ctx.contrato || {};
  var col = ctx.col || {};
  if (c.local_trabalho) return c.local_trabalho;
  var u = col.unidade;
  if (u && typeof u === "object" && u.nome) return u.nome;
  if (typeof u === "string" && u) return u;
  var dep = col.departamento;
  if (dep && typeof dep === "object" && dep.nome) return dep.nome;
  return col.unidade_negocio || "";
}

function dadosTrabalhador(ctx, comEmissao) {
  var col = ctx.col || {};
  var partes = [
    texto(col.nome_completo, "_____________________________________________________________"),
    "de nacionalidade " + texto(col.nacionalidade, "____________________"),
    "estado civil " + texto(col.estado_civil, "_______________"),
    "portador(a) do Bilhete de Identidade n.º " + texto(col.bi, "________________________"),
  ];
  if (comEmissao && col.bi_emissao) partes.push("emitido em " + dataCurta(col.bi_emissao));
  partes.push("NIF n.º " + texto(col.nif, "____________________"));
  partes.push("residente em " + texto(morada(col), "______________________________________________________"));
  return partes.join(", ");
}

function modeloDeterminado(ctx) {
  var c = ctx.contrato;
  var meses = mesesEntre(c.data_inicio, c.data_fim);
  var prazo = meses ? numeroPorExtenso(meses) : "______ (__________)";
  var dias = Number(c.periodo_experimentacao) || 30;
  var unidade = unidadeOrganica(ctx);
  var local = unidade
    ? "em " + unidade
    : "nas instalações do " + ctx.emp.grupo + " em " + ctx.emp.local;
  var horario = c.horario_trabalho || textoHorario(ctx, "determinado");

  return {
    titulo: c.tipo === "Temporario"
      ? "CONTRATO DE TRABALHO TEMPORÁRIO"
      : "CONTRATO DE TRABALHO POR TEMPO DETERMINADO",
    codigo: codigoDocumento(c, "KSCP-CTR-TD", true),
    linhas: [
      "Entre:",
      "PRIMEIRO OUTORGANTE (EMPREGADOR): " + ctx.emp.nome + ", sociedade comercial de direito angolano, com sede " + comSede(ctx.emp.sede) + ", titular do NIF " + ctx.emp.nif + ", neste ato representada pelo seu " + ctx.emp.cargo + ", Sr. " + ctx.emp.representante + ", doravante designada por EMPREGADOR;",
      "SEGUNDO OUTORGANTE (TRABALHADOR): " + dadosTrabalhador(ctx, true) + ", doravante designado(a) por TRABALHADOR(A).",
      "É livremente e de boa-fé celebrado o presente Contrato de Trabalho por Tempo Determinado, ao abrigo da Lei Geral do Trabalho (Lei n.º 12/23, de 27 de dezembro), que se rege pelas cláusulas seguintes:",
      "",
      "CLÁUSULA PRIMEIRA (Objeto e Categoria Profissional)",
      "1. O EMPREGADOR admite ao seu serviço o(a) TRABALHADOR(A) para exercer as funções correspondentes à categoria profissional de " + texto(c.funcao, "____________________________________________") + ", integrado(a) na Unidade Orgânica " + texto(unidadeOrganica(ctx), "________________________") + " (Cód. Colaborador: COL-" + numeroColaborador(ctx.col.numero_colaborador, "______") + "), conforme o respetivo Termo Individual de Descrição de Funções anexo.",
      "",
      "CLÁUSULA SEGUNDA (Duração, Motivo Justificativo e Período Experimental)",
      "1. O presente contrato é celebrado pelo prazo determinado de " + prazo + " meses, com início em " + dataExt(c.data_inicio) + " e termo previsto em " + dataExt(c.data_fim) + ", justificado pela necessidade temporária de serviço / execução de projetos específicos da unidade (Art.º 16.º da LGT).",
      "2. Os primeiros " + numeroPorExtenso(dias) + " dias de execução constituem período experimental, durante o qual qualquer das partes pode fazer cessar o contrato sem aviso prévio nem indemnização.",
      "",
      "CLÁUSULA TERCEIRA (Local e Horário de Trabalho)",
      "1. O(A) TRABALHADOR(A) prestará a sua atividade " + local + ", podendo ser deslocado(a) temporariamente para outros locais onde o grupo execute serviços.",
      "2. O período normal de trabalho é " + horario + ".",
      "",
      "CLÁUSULA QUARTA (Remuneração e Subsídios)",
      "1. Pelo trabalho prestado, o EMPREGADOR pagará ao(à) TRABALHADOR(A) a remuneração mensal ilíquida composta por:",
      "a) " + linhaVencimento("Vencimento Base Mensal", ctx.salario),
      "b) " + linhaSubsidio("Subsídio de Alimentação Mensal", ctx.subAlim),
      "c) " + linhaSubsidio("Subsídio de Transporte Mensal", ctx.subTrans),
      "2. Sobre as remunerações incidirão os descontos legais obrigatórios (IRT e Segurança Social – INSS), sendo o pagamento efetuado por transferência bancária até ao dia 05 do mês seguinte.",
      "",
      "CLÁUSULA QUINTA (Deveres, Normas Internas e Confidencialidade)",
      "1. O(A) TRABALHADOR(A) obriga-se a cumprir rigorosamente o Manual de Normas e Conduta Interna, a Norma de Comunicação Interna (@kamatambu.com) e a utilizar o Portal do Colaborador para pedidos administrativos, dispensas ou justificações.",
      "2. O(A) TRABALHADOR(A) compromete-se a guardar sigilo absoluto sobre dados de clientes, orçamentos, processos gráficos e sistemas internos durante e após a vigência deste contrato.",
      "",
      "CLÁUSULA SEXTA (Cessação e Foro Competente)",
      "1. A caducidade, denúncia ou rescisão do presente contrato rege-se pelas disposições da Lei Geral do Trabalho de Angola, devendo o(a) TRABALHADOR(A) devolver de imediato equipamentos, chaves e contas corporativas.",
      "2. Para dirimir quaisquer litígios emergentes deste contrato, as partes elegem o Tribunal da Comarca de Luanda (Sala do Trabalho).",
    ],
  };
}

function modeloIndeterminado(ctx) {
  var c = ctx.contrato;
  var dias = Number(c.periodo_experimentacao) || 60;
  var unidade = unidadeOrganica(ctx);
  var local = unidade
    ? "em " + unidade
    : "na sede do " + ctx.emp.grupo + " em " + ctx.emp.local;
  var horario = c.horario_trabalho || textoHorario(ctx, "indeterminado");

  return {
    titulo: "CONTRATO DE TRABALHO POR TEMPO INDETERMINADO",
    codigo: codigoDocumento(c, "KSCP-CTR-TI", true),
    linhas: [
      "Entre:",
      "PRIMEIRO OUTORGANTE (EMPREGADOR): " + ctx.emp.nome + ", com sede " + comSede(ctx.emp.sede) + ", NIF " + ctx.emp.nif + ", representada pelo " + ctx.emp.cargo + ", Sr. " + ctx.emp.representante + ", doravante EMPREGADOR;",
      "SEGUNDO OUTORGANTE (TRABALHADOR): " + dadosTrabalhador(ctx, false) + ", doravante TRABALHADOR(A).",
      "É celebrado o presente Contrato de Trabalho por Tempo Indeterminado, nos termos da Lei Geral do Trabalho (Lei n.º 12/23, de 27 de dezembro), subordinado às cláusulas seguintes:",
      "",
      "CLÁUSULA PRIMEIRA (Admissão, Categoria e Enquadramento)",
      "1. O EMPREGADOR integra nos seus quadros efetivos o(a) TRABALHADOR(A) para o desempenho das funções inerentes à categoria de " + texto(c.funcao, "____________________________________________") + ", afeto(a) à Unidade Orgânica " + texto(unidadeOrganica(ctx), "________________________") + " (Cód. Colaborador: COL-" + numeroColaborador(ctx.col.numero_colaborador, "______") + "), com antiguidade reconhecida desde " + dataCurta(c.data_inicio) + ".",
      "",
      "CLÁUSULA SEGUNDA (Vigência e Período Experimental)",
      "1. O presente contrato vigora por tempo indeterminado, produzindo efeitos a partir de " + dataExt(c.data_inicio) + ".",
      "2. Caso não haja antiguidade anterior no grupo, os primeiros " + numeroPorExtenso(dias) + " dias constituem período experimental (Art.º 18.º da LGT), findo o qual o contrato se consolida definitivamente.",
      "",
      "CLÁUSULA TERCEIRA (Horário, Assiduidade e Local de Trabalho)",
      "1. O local habitual de trabalho situa-se " + local + ", sem prejuízo de deslocações em serviço.",
      "2. O horário normal de trabalho é " + horario + ".",
      "",
      "CLÁUSULA QUARTA (Retribuição Mensal e Regalias)",
      "1. O(A) TRABALHADOR(A) auferirá mensalmente a seguinte retribuição ilíquida:",
      "a) " + linhaVencimento("Vencimento Base Mensal", ctx.salario),
      "b) " + linhaSubsidio("Subsídio de Alimentação Mensal", ctx.subAlim),
      "c) " + linhaSubsidio("Subsídio de Transporte Mensal", ctx.subTrans),
      "2. O(A) TRABALHADOR(A) tem direito a férias anuais remuneradas (22 dias úteis), subsídio de férias e subsídio de Natal nos termos da LGT, sujeitos às retenções legais de IRT e INSS.",
      "",
      "CLÁUSULA QUINTA (Disciplina, Normas Internas e Sigilo)",
      "1. O(A) TRABALHADOR(A) declara conhecer e aceitar o Manual de Normas e Conduta Interna e a Norma de Comunicação Interna do " + ctx.emp.grupo + ", comprometendo-se a zelar pelos equipamentos, materiais e imagem institucional.",
      "2. Constitui obrigação essencial a confidencialidade absoluta sobre informações comerciais, financeiras, técnicas e dados pessoais tratados no exercício das funções.",
      "",
      "CLÁUSULA SEXTA (Disposições Finais)",
      "1. Em tudo o que não estiver expressamente previsto neste contrato, aplica-se a Lei Geral do Trabalho em vigor na República de Angola e as normas internas do " + ctx.emp.grupo + ".",
      "2. Para resolução de conflitos emergentes da presente relação jurídico-laboral é competente o Tribunal da Comarca de Luanda.",
    ],
  };
}

function modeloEstagio(ctx) {
  var c = ctx.contrato;
  var meses = mesesEntre(c.data_inicio, c.data_fim);
  var prazo = meses ? numeroPorExtenso(meses) : "______ (__________)";
  var unidadeEst = unidadeOrganica(ctx);
  var local = unidadeEst
    ? "junto da Unidade Orgânica " + unidadeEst
    : "junto da Unidade Orgânica ________________________";
  var horario = c.horario_trabalho || textoHorario(ctx, "estagio");

  return {
    titulo: "MINUTA 03 — ACORDO DE ESTÁGIO PROFISSIONAL / INTEGRAÇÃO",
    codigo: codigoDocumento(c, "KSCP-CTR-EST", false),
    linhas: [
      "Entre:",
      "PRIMEIRO OUTORGANTE (ENTIDADE ACOLHEDORA): " + ctx.emp.nome + ", com sede " + comSede(ctx.emp.sede) + ", NIF " + ctx.emp.nif + ", representada pelo " + ctx.emp.cargo + ", Sr. " + ctx.emp.representante + ", doravante ENTIDADE ACOLHEDORA;",
      "SEGUNDO OUTORGANTE (ESTAGIÁRIO): " + texto(ctx.col.nome_completo, "_____________________________________________________________") + ", nacionalidade " + texto(ctx.col.nacionalidade, "____________________") + ", portador(a) do Bilhete de Identidade n.º " + texto(ctx.col.bi, "________________________") + ", habilitações literárias " + texto(ctx.col.habilitacoes || c.funcao, "________________________") + ", residente em " + texto(morada(ctx.col), "_________________________________________________") + ", doravante ESTAGIÁRIO(A).",
      "É celebrado o presente Acordo de Estágio Profissional e Integração Prática, regido pelas cláusulas seguintes:",
      "",
      "CLÁUSULA PRIMEIRA (Objeto e Enquadramento Formativo)",
      "1. O presente acordo tem por objeto a realização de estágio profissional prático na área de " + texto(c.funcao, "____________________________________________") + ", " + local + " (Cód. Registo: COL-" + numeroColaborador(ctx.col.numero_colaborador, "______") + "), sob orientação direta do respetivo Coordenador de Unidade.",
      "",
      "CLÁUSULA SEGUNDA (Duração e Natureza do Vínculo)",
      "1. O estágio tem a duração de " + prazo + " meses, com início em " + dataExt(c.data_inicio) + " e termo em " + dataExt(c.data_fim) + ".",
      "2. O estágio possui natureza eminentemente formativa e de aprendizagem em contexto real de trabalho, não gerando vínculo laboral definitivo automático no seu termo, sem prejuízo de eventual proposta de contratação mediante avaliação de desempenho.",
      "",
      "CLÁUSULA TERCEIRA (Horário e Assiduidade)",
      "1. O(A) ESTAGIÁRIO(A) cumprirá o horário de aprendizagem " + horario + ".",
      "",
      "CLÁUSULA QUARTA (Bolsa de Estágio e Apoios)",
      "1. Durante o período de estágio, a ENTIDADE ACOLHEDORA atribuirá ao(à) ESTAGIÁRIO(A) uma bolsa mensal de apoio composta por:",
      "a) " + linhaVencimento("Bolsa Base de Estágio", ctx.salario),
      "b) " + linhaSubsidio("Subsídio de Alimentação", ctx.subAlim),
      "c) " + linhaSubsidio("Subsídio de Transporte", ctx.subTrans),
      "2. O(A) ESTAGIÁRIO(A) estará coberto(a) pela apólice de Seguro de Acidentes de Trabalho do " + ctx.emp.grupo + " durante toda a vigência do estágio.",
      "",
      "CLÁUSULA QUINTA (Deveres, Segurança e Confidencialidade)",
      "1. O(A) ESTAGIÁRIO(A) compromete-se a acatar as orientações técnicas da coordenação, cumprir as normas de higiene e segurança no trabalho, observar o Manual de Normas e Conduta Interna e manter sigilo absoluto sobre todos os documentos, sistemas e clientes da empresa.",
      "2. Qualquer das partes pode fazer cessar o presente acordo mediante comunicação escrita com antecedência mínima de 8 (oito) dias.",
    ],
  };
}

function modeloPrestacao(ctx) {
  var c = ctx.contrato;
  var local = c.local_trabalho || ctx.emp.local;

  return {
    titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS",
    codigo: codigoDocumento(c, "KSCP-CTR-PS", true),
    linhas: [
      "Entre:",
      "PRIMEIRO OUTORGANTE (PRESTATÁRIO): " + ctx.emp.nome + ", com sede " + comSede(ctx.emp.sede) + ", NIF " + ctx.emp.nif + ", representada pelo " + ctx.emp.cargo + ", Sr. " + ctx.emp.representante + ", doravante PRESTATÁRIO;",
      "SEGUNDO OUTORGANTE (PRESTADOR): " + texto(ctx.col.nome_completo, "_____________________________________________________________") + ", NIF n.º " + texto(ctx.col.nif, "____________________") + ", residente em " + texto(morada(ctx.col), "______________________________________________________") + ", doravante PRESTADOR(A).",
      "É celebrado o presente Contrato de Prestação de Serviços, que se rege pelas cláusulas seguintes:",
      "",
      "CLÁUSULA PRIMEIRA (Objeto)",
      "1. O(A) PRESTADOR(A) obriga-se a prestar ao PRESTATÁRIO os serviços de " + texto(c.funcao, "____________________________________________") + ", em " + local + ".",
      "",
      "CLÁUSULA SEGUNDA (Duração)",
      "1. O presente contrato tem início em " + dataExt(c.data_inicio) + " e termo em " + dataExt(c.data_fim) + ", podendo ser renovado por acordo escrito entre as partes.",
      "",
      "CLÁUSULA TERCEIRA (Preço e Pagamento)",
      "1. Pelos serviços prestados, o PRESTATÁRIO pagará ao(à) PRESTADOR(A) o valor mensal de " + (ctx.salario || "_____________________,00 Kz") + ".",
      "2. O pagamento será efetuado por transferência bancária até ao dia 05 do mês seguinte à prestação dos serviços.",
      "",
      "CLÁUSULA QUARTA (Obrigações e Confidencialidade)",
      "1. O(A) PRESTADOR(A) obriga-se a executar os serviços com diligência e a cumprir as normas internas do PRESTATÁRIO, mantendo sigilo absoluto sobre informações, dados de clientes e sistemas a que tenha acesso.",
      "",
      "CLÁUSULA QUINTA (Cessação e Foro Competente)",
      "1. Qualquer das partes pode fazer cessar o presente contrato mediante comunicação escrita com antecedência mínima de 30 (trinta) dias.",
      "2. Para dirimir quaisquer litígios emergentes deste contrato, as partes elegem o Tribunal da Comarca de Luanda.",
    ],
  };
}

function montarModelo(contrato, organizacao, escala) {
  var emp = dadosEmpregador(organizacao);
  var tipo = String(contrato.tipo || "Indeterminado").toLowerCase();

  var ctx = {
    contrato: contrato,
    col: contrato.colaborador || {},
    emp: emp,
    escala: escala || null,
    salario: formatarMoeda(contrato.salario_base, contrato.moeda || "AOA"),
    subAlim: formatarMoeda(contrato.subsidio_alimentacao, contrato.moeda || "AOA"),
    subTrans: formatarMoeda(contrato.subsidio_transporte, contrato.moeda || "AOA"),
  };

  var modelo;
  if (tipo.indexOf("estagio") !== -1) modelo = modeloEstagio(ctx);
  else if (tipo.indexOf("indeterminado") !== -1) modelo = modeloIndeterminado(ctx);
  else if (tipo.indexOf("prestacao") !== -1) modelo = modeloPrestacao(ctx);
  else modelo = modeloDeterminado(ctx);

  return {
    emp: emp,
    modelo: modelo,
    ehEstagio: tipo.indexOf("estagio") !== -1,
    dataDocumento: dataExt(contrato.data_assinatura || new Date()),
  };
}

var ALTURA_LINHA = 4.7;

function criarEscritor(doc) {
  var estado = { y: MARGEM.topo };

  function novaPagina() {
    doc.addPage();
    estado.y = MARGEM.topo - 6;
  }

  function garantir(altura) {
    if (estado.y + altura > PAGINA.altura - MARGEM.fundo) novaPagina();
  }

  function paragrafo(txt, opcoes) {
    var opt = opcoes || {};
    if (!txt) {
      estado.y += 2.5;
      return;
    }
    var clausula = /^CLÁUSULA/.test(txt);
    var item = /^[a-c]\)/.test(txt);
    var tamanho = opt.tamanho || (clausula ? 10.5 : 10);
    var indent = item ? 6 : 0;
    var largura = LARGURA - indent;

    doc.setFont(FONTE, clausula || opt.negrito ? "bold" : "normal");
    doc.setFontSize(tamanho);
    doc.setTextColor(0, 0, 0);

    var linhas = doc.splitTextToSize(txt, largura);
    var altura = linhas.length * ALTURA_LINHA;

    if (clausula) estado.y += 2.5;
    garantir(altura + 2);
    doc.text(linhas, MARGEM.esquerda + indent, estado.y, {
      maxWidth: largura,
      align: linhas.length > 1 ? "justify" : "left",
    });
    estado.y += altura + 2.2;
  }

  return { paragrafo: paragrafo, garantir: garantir, novaPagina: novaPagina, estado: estado };
}

export function construirContratoPdf(contrato, organizacao, escala) {
  var dados = montarModelo(contrato, organizacao, escala);
  var emp = dados.emp;
  var modelo = dados.modelo;

  var doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  var esc = criarEscritor(doc);

  // Cabeçalho institucional preto — apenas na primeira página. O cabeçalho e a
  // banda do título ficam na mesma coluna, um encostado ao outro (sem
  // intervalo); no cabeçalho o texto vai centrado.
  var X_BANDA = MARGEM.esquerda - 4;
  var W_BANDA = LARGURA + 8;
  var CENTRO = PAGINA.largura / 2;
  doc.setFillColor(0, 0, 0);
  doc.rect(X_BANDA, 10, W_BANDA, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont(FONTE, "bold");
  doc.setFontSize(15);
  doc.text(CABECALHO_TITULO, CENTRO, 20, { align: "center" });
  doc.setFont(FONTE, "normal");
  doc.setFontSize(8);
  doc.text(CABECALHO_SUBTITULO, CENTRO, 27, { align: "center" });
  doc.setTextColor(0, 0, 0);

  // Banda cinzenta do título, encostada ao cabeçalho e com a mesma largura.
  var tituloLinhas = doc.splitTextToSize(modelo.titulo, W_BANDA - 8);
  doc.setFont(FONTE, "bold");
  doc.setFontSize(11);
  var alturaBanda = 8 + tituloLinhas.length * 5.4 + 4;
  esc.estado.y = 32;
  esc.garantir(alturaBanda + 6);
  doc.setFillColor(217, 217, 217);
  doc.rect(X_BANDA, esc.estado.y, W_BANDA, alturaBanda, "F");
  doc.setTextColor(0, 0, 0);
  // Título e código ficam à esquerda, na mesma coluna.
  doc.text(tituloLinhas, MARGEM.esquerda, esc.estado.y + 6);
  doc.setFont(FONTE, "normal");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.text(modelo.codigo, MARGEM.esquerda, esc.estado.y + alturaBanda - 3.5);
  doc.setTextColor(0, 0, 0);
  esc.estado.y += alturaBanda + 7;

  modelo.linhas.forEach(function (linha) {
    esc.paragrafo(linha);
  });

  esc.paragrafo("Feito em " + emp.local + ", aos " + dados.dataDocumento + ", em dois exemplares de igual teor e valor legal, ficando um na posse de cada outorgante.");

  // Assinaturas.
  esc.garantir(40);
  esc.estado.y += 10;
  var yAssin = esc.estado.y;
  var colunaDireita = MARGEM.esquerda + LARGURA / 2;
  doc.setFont(FONTE, "bold");
  doc.setFontSize(9);
  doc.text("O EMPREGADOR", MARGEM.esquerda, yAssin);
  doc.text(dados.ehEstagio ? "O(A) ESTAGIÁRIO(A)" : "O(A) TRABALHADOR(A)", colunaDireita, yAssin);
  doc.setFont(FONTE, "normal");
  doc.text(emp.representante, MARGEM.esquerda, yAssin + 18);
  doc.text(emp.cargo + " (Carimbo e Assinatura)", MARGEM.esquerda, yAssin + 23);
  doc.text("_______________________________________", colunaDireita, yAssin + 18);
  doc.text("Assinatura conforme BI / Passaporte", colunaDireita, yAssin + 23);

  // Rodapé em todas as páginas.
  var partes = ["NIF: " + emp.nif, emp.sede];
  if (emp.email) partes.push("Email: " + emp.email);
  if (emp.telefone) partes.push("Tel.: " + emp.telefone);
  if (emp.website) partes.push(emp.website);
  var detalhe = doc.splitTextToSize(partes.join("  ·  "), LARGURA);
  var total = doc.getNumberOfPages();

  for (var p = 1; p <= total; p++) {
    doc.setPage(p);
    var base = PAGINA.altura - 16;
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.3);
    doc.line(MARGEM.esquerda, base, PAGINA.largura - MARGEM.direita, base);
    doc.setFont(FONTE, "bold");
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.text(CABECALHO_TITULO, MARGEM.esquerda, base + 5);
    doc.setFont(FONTE, "normal");
    doc.setFontSize(7);
    doc.setTextColor(70, 70, 70);
    doc.text(detalhe.slice(0, 2), MARGEM.esquerda, base + 9);
    doc.text("Página " + p + " de " + total, PAGINA.largura - MARGEM.direita, base + 5, { align: "right" });
  }
  doc.setTextColor(0, 0, 0);

  return doc.output("blob");
}
