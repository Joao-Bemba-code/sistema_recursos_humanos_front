"use client";

import { useState, useEffect, useRef } from "react";
import api from "@/lib/api";
import helpers from "@/lib/helpers";
import { getT } from "@/lib/translations";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import LiveSearchInput from "@/components/ui/LiveSearchInput";

function getNotaFinal(notaTecnica, notaComportamental) {
  var t = parseFloat(notaTecnica) || 0;
  var c = parseFloat(notaComportamental) || 0;
  return ((t + c) / 2).toFixed(1);
}

function getClassificacao(notaFinal) {
  var n = parseFloat(notaFinal) || 0;
  if (n >= 18) return "Excelente";
  if (n >= 15) return "Bom";
  if (n >= 12) return "Suficiente";
  if (n >= 8) return "Insuficiente";
  return "Mau";
}

function classificacaoBadge(cls) {
  switch (cls) {
    case "Excelente": return "badge-success";
    case "Bom": return "badge-primary";
    case "Suficiente": return "badge-warning";
    case "Insuficiente": return "badge-secondary";
    case "Mau": return "badge-danger";
    default: return "badge-secondary";
  }
}

function estadoCicloBadge(estado) {
  switch (estado) {
    case "Em_curso": return "badge-success";
    case "Planeado": return "badge-warning";
    case "Concluido": return "badge-primary";
    case "Cancelado": return "badge-secondary";
    default: return "badge-secondary";
  }
}

function estadoAvaliacaoBadge(estado) {
  switch (estado) {
    case "Rascunho": return "badge-secondary";
    case "Submetida": return "badge-warning";
    case "Validada": return "badge-success";
    case "Arquivada": return "badge-primary";
    default: return "badge-secondary";
  }
}

export default function AvaliacaoPage() {
  var t = getT();
  var [aba, setAba] = useState("ciclos");

  var [ciclos, setCiclos] = useState([]);
  var [ciclosLoading, setCiclosLoading] = useState(true);
  var [ciclosSearch, setCiclosSearch] = useState("");
  var [filtroEstadoCiclo, setFiltroEstadoCiclo] = useState("");
  var [ciclosPaginacao, setCiclosPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });
  var [showCicloModal, setShowCicloModal] = useState(false);
  var [cicloEditando, setCicloEditando] = useState(null);
  var [cicloForm, setCicloForm] = useState({ nome: "", descricao: "", data_inicio: "", data_fim: "", estado: "Planeado" });
  var [savingCiclo, setSavingCiclo] = useState(false);
  var [msgCiclo, setMsgCiclo] = useState(null);
  var [confirmDeleteCiclo, setConfirmDeleteCiclo] = useState({ open: false, id: null, nome: "" });
  var [showCicloView, setShowCicloView] = useState(false);
  var [cicloView, setCicloView] = useState(null);

  var [avaliacoes, setAvaliacoes] = useState([]);
  var [avaliacoesLoading, setAvaliacoesLoading] = useState(true);
  var [filtroCicloId, setFiltroCicloId] = useState("");
  var [filtroColaboradorId, setFiltroColaboradorId] = useState("");
  var [filtroEstadoAval, setFiltroEstadoAval] = useState("");
  var [filtroClassificacao, setFiltroClassificacao] = useState("");
  var [avaliacoesPaginacao, setAvaliacoesPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });
  var [showAvalModal, setShowAvalModal] = useState(false);
  var [avalEditando, setAvalEditando] = useState(null);
  var [avalForm, setAvalForm] = useState({
    colaborador_id: "", ciclo_id: "",
    pontos_fortes: "", pontos_melhoria: "", plano_melhoria: "",
    feedback_avaliador: "", feedback_avaliado: "", estado: "Rascunho"
  });
  var [savingAval, setSavingAval] = useState(false);
  var [msgAval, setMsgAval] = useState(null);
  var [confirmDeleteAval, setConfirmDeleteAval] = useState({ open: false, id: null, nome: "" });
  var [showAvalView, setShowAvalView] = useState(false);
  var [avalView, setAvalView] = useState(null);

  // Acoes enviadas ao colaborador (convite para reuniao, feedback, ...).
  var [showAcaoModal, setShowAcaoModal] = useState(false);
  var [acaoAvaliacao, setAcaoAvaliacao] = useState(null);
  var [acoes, setAcoes] = useState([]);
  var [acoesLoading, setAcoesLoading] = useState(false);
  var [acaoForm, setAcaoForm] = useState({ tipo: "reuniao", assunto: "", mensagem: "", data_reuniao: "", local_reuniao: "" });
  var [savingAcao, setSavingAcao] = useState(false);
  var [msgAcao, setMsgAcao] = useState(null);

  var [colaboradores, setColaboradores] = useState([]);
  var [ciclosParaSelect, setCiclosParaSelect] = useState([]);
  var [autoCalc, setAutoCalc] = useState(null);
  var [autoCalcLoading, setAutoCalcLoading] = useState(false);
  var autoCalcSeq = useRef(0);

  var carregarCiclos = async function (page) {
    page = page || 1;
    setCiclosLoading(true);
    try {
      var url = "/api/avaliacao/ciclos?page=" + page + "&limit=15";
      if (ciclosSearch) url += "&search=" + encodeURIComponent(ciclosSearch);
      if (filtroEstadoCiclo) url += "&estado=" + filtroEstadoCiclo;
      var data = await api.get(url);
      setCiclos(data.dados);
      setCiclosPaginacao(data.paginacao);
    } catch (e) {
      setMsgCiclo({ tipo: "erro", texto: e.message });
    } finally {
      setCiclosLoading(false);
    }
  };

  var carregarAvaliacoes = async function (page) {
    page = page || 1;
    setAvaliacoesLoading(true);
    try {
      var url = "/api/avaliacao/avaliacoes?page=" + page + "&limit=15";
      if (filtroCicloId) url += "&ciclo_id=" + filtroCicloId;
      if (filtroColaboradorId) url += "&colaborador_id=" + filtroColaboradorId;
      if (filtroEstadoAval) url += "&estado=" + filtroEstadoAval;
      if (filtroClassificacao) url += "&classificacao=" + filtroClassificacao;
      var data = await api.get(url);
      setAvaliacoes(data.dados);
      setAvaliacoesPaginacao(data.paginacao);
    } catch (e) {
      setMsgAval({ tipo: "erro", texto: e.message });
    } finally {
      setAvaliacoesLoading(false);
    }
  };

  var carregarColaboradores = async function () {
    try {
      var data = await api.get("/api/colaboradores?page=1&limit=9999");
      setColaboradores(data.dados || []);
    } catch (e) {
      setColaboradores([]);
    }
  };

  var carregarCiclosParaSelect = async function () {
    try {
      var data = await api.get("/api/avaliacao/ciclos?page=1&limit=9999");
      setCiclosParaSelect(data.dados || []);
    } catch (e) {
      setCiclosParaSelect([]);
    }
  };

  // Painel automatico: pede as notas calculadas a partir das tarefas
  // validadas no periodo do ciclo. A sequencia evita respostas trocadas
  // quando o admin muda rapido de colaborador/ciclo.
  var carregarAutoCalc = function (colaboradorId, cicloId) {
    autoCalcSeq.current += 1;
    var seq = autoCalcSeq.current;
    if (!colaboradorId || !cicloId) {
      setAutoCalc(null);
      setAutoCalcLoading(false);
      return;
    }
    setAutoCalcLoading(true);
    setAutoCalc(null);
    api.get("/api/avaliacao/auto-calculo?colaborador_id=" + colaboradorId + "&ciclo_id=" + cicloId)
      .then(function (data) {
        if (autoCalcSeq.current === seq) setAutoCalc(data.dados || null);
      })
      .catch(function () {
        if (autoCalcSeq.current === seq) setAutoCalc(null);
      })
      .finally(function () {
        if (autoCalcSeq.current === seq) setAutoCalcLoading(false);
      });
  };

  useEffect(function () {
    Promise.resolve().then(function () {
      carregarColaboradores();
      carregarCiclosParaSelect();
    });
  }, []);

  // Recarrega os ciclos quando a pesquisa/filtros mudam (debounce na pesquisa)
  useEffect(function () {
    if (aba !== "ciclos") return;
    var timer = setTimeout(function () { carregarCiclos(1); }, ciclosSearch ? 400 : 0);
    return function () { clearTimeout(timer); };
  }, [aba, ciclosSearch, filtroEstadoCiclo]);

  // Recarrega as avaliacoes quando os filtros mudam
  useEffect(function () {
    if (aba !== "avaliacoes") return;
    Promise.resolve().then(function () { carregarAvaliacoes(1); });
  }, [aba, filtroCicloId, filtroColaboradorId, filtroEstadoAval, filtroClassificacao]);

  var cicloEstadoOptions = ["Planeado", "Em_curso", "Concluido", "Cancelado"];
  var avalEstadoOptions = ["Rascunho", "Submetida", "Validada", "Arquivada"];
  var classificacaoOptions = ["Excelente", "Bom", "Suficiente", "Insuficiente", "Mau"];

  var abrirNovoCiclo = function () {
    setCicloEditando(null);
    setCicloForm({ nome: "", descricao: "", data_inicio: "", data_fim: "", estado: "Planeado" });
    setMsgCiclo(null);
    setShowCicloModal(true);
  };

  var abrirEditarCiclo = function (c) {
    setCicloEditando(c);
    setCicloForm({
      nome: c.nome || "",
      descricao: c.descricao || "",
      data_inicio: c.data_inicio ? c.data_inicio.substring(0, 10) : "",
      data_fim: c.data_fim ? c.data_fim.substring(0, 10) : "",
      estado: c.estado || "Planeado",
    });
    setMsgCiclo(null);
    setShowCicloModal(true);
  };

  var abrirVerCiclo = function (c) {
    setCicloView(c);
    setShowCicloView(true);
  };

  var guardarCiclo = async function (e) {
    e.preventDefault();
    setSavingCiclo(true);
    setMsgCiclo(null);
    try {
      if (cicloEditando) {
        await api.put("/api/avaliacao/ciclos/" + cicloEditando.id, cicloForm);
        setMsgCiclo({ tipo: "sucesso", texto: "Ciclo atualizado com sucesso" });
      } else {
        await api.post("/api/avaliacao/ciclos", cicloForm);
        setMsgCiclo({ tipo: "sucesso", texto: "Ciclo criado com sucesso" });
      }
      setShowCicloModal(false);
      carregarCiclos(ciclosPaginacao.pagina);
      carregarCiclosParaSelect();
    } catch (e) {
      setMsgCiclo({ tipo: "erro", texto: e.message });
    } finally {
      setSavingCiclo(false);
    }
  };

  var eliminarCiclo = async function () {
    try {
      await api.delete("/api/avaliacao/ciclos/" + confirmDeleteCiclo.id);
      setMsgCiclo({ tipo: "sucesso", texto: "Ciclo eliminado com sucesso" });
      setConfirmDeleteCiclo({ open: false, id: null, nome: "" });
      carregarCiclos(ciclosPaginacao.pagina);
      carregarCiclosParaSelect();
    } catch (e) {
      setMsgCiclo({ tipo: "erro", texto: e.message });
    }
  };

  var handleCicloInput = function (e) {
    setCicloForm(function (prev) { return Object.assign({}, prev, { [e.target.name]: e.target.value }); });
  };

  var abrirNovaAvaliacao = function () {
    setAvalEditando(null);
    setAvalForm({
      colaborador_id: "", ciclo_id: "",
      pontos_fortes: "", pontos_melhoria: "", plano_melhoria: "",
      feedback_avaliador: "", feedback_avaliado: "", estado: "Rascunho"
    });
    setAutoCalc(null);
    setMsgAval(null);
    setShowAvalModal(true);
  };

  var abrirEditarAvaliacao = function (a) {
    setAvalEditando(a);
    setAvalForm({
      colaborador_id: a.colaborador ? (a.colaborador.id || "") : "",
      ciclo_id: a.ciclo ? (a.ciclo.id || "") : "",
      pontos_fortes: a.pontos_fortes || "",
      pontos_melhoria: a.pontos_melhoria || "",
      plano_melhoria: a.plano_melhoria || "",
      feedback_avaliador: a.feedback_avaliador || "",
      feedback_avaliado: a.feedback_avaliado || "",
      estado: a.estado || "Rascunho",
    });
    setAutoCalc(null);
    setMsgAval(null);
    setShowAvalModal(true);
    carregarAutoCalc(a.colaborador ? (a.colaborador.id || "") : "", a.ciclo ? (a.ciclo.id || "") : "");
  };

  var abrirVerAvaliacao = function (a) {
    setAvalView(a);
    setShowAvalView(true);
  };

  var guardarAvaliacao = async function (e) {
    e.preventDefault();
    setSavingAval(true);
    setMsgAval(null);
    if (!avalForm.colaborador_id) { setSavingAval(false); setMsgAval({ tipo: "erro", texto: "Selecione o colaborador" }); return; }
    if (!avalForm.ciclo_id) { setSavingAval(false); setMsgAval({ tipo: "erro", texto: "Selecione o ciclo de avaliação" }); return; }
    try {
      var body = {
        colaborador_id: avalForm.colaborador_id,
        ciclo_id: avalForm.ciclo_id,
        pontos_fortes: avalForm.pontos_fortes,
        pontos_melhoria: avalForm.pontos_melhoria,
        plano_melhoria: avalForm.plano_melhoria,
        feedback_avaliador: avalForm.feedback_avaliador,
        feedback_avaliado: avalForm.feedback_avaliado,
        estado: avalForm.estado || "Rascunho",
      };
      if (avalEditando) {
        await api.put("/api/avaliacao/avaliacoes/" + avalEditando.id, body);
        setMsgAval({ tipo: "sucesso", texto: "Avaliação atualizada com sucesso" });
      } else {
        await api.post("/api/avaliacao/avaliacoes", body);
        setMsgAval({ tipo: "sucesso", texto: "Avaliação criada com sucesso" });
      }
      setShowAvalModal(false);
      carregarAvaliacoes(avaliacoesPaginacao.pagina);
    } catch (e) {
      setMsgAval({ tipo: "erro", texto: e.message });
    } finally {
      setSavingAval(false);
    }
  };

  var eliminarAvaliacao = async function () {
    try {
      await api.delete("/api/avaliacao/avaliacoes/" + confirmDeleteAval.id);
      setMsgAval({ tipo: "sucesso", texto: "Avaliação eliminada com sucesso" });
      setConfirmDeleteAval({ open: false, id: null, nome: "" });
      carregarAvaliacoes(avaliacoesPaginacao.pagina);
    } catch (e) {
      setMsgAval({ tipo: "erro", texto: e.message });
    }
  };

  var tipoAcaoOptions = [
    { valor: "reuniao", label: "Convite para reuniao" },
    { valor: "feedback", label: "Pedido de feedback / auto-avaliacao" },
    { valor: "plano_melhoria", label: "Plano de melhoria" },
    { valor: "reconhecimento", label: "Reconhecimento" },
    { valor: "outro", label: "Outro assunto" },
  ];

  var carregarAcoes = async function (avaliacaoId) {
    if (!avaliacaoId) { setAcoes([]); return; }
    setAcoesLoading(true);
    try {
      var data = await api.get("/api/avaliacao/avaliacoes/" + avaliacaoId + "/acoes");
      setAcoes(data.dados || []);
    } catch (e) {
      setAcoes([]);
    } finally {
      setAcoesLoading(false);
    }
  };

  var abrirAcao = function (a) {
    setAcaoAvaliacao(a);
    setAcaoForm({ tipo: "reuniao", assunto: "", mensagem: "", data_reuniao: "", local_reuniao: "" });
    setMsgAcao(null);
    setShowAvalView(false);
    setShowAcaoModal(true);
    carregarAcoes(a.id);
  };

  var guardarAcao = async function (e) {
    e.preventDefault();
    if (!acaoAvaliacao) return;
    setSavingAcao(true);
    setMsgAcao(null);
    try {
      var data = await api.post("/api/avaliacao/avaliacoes/" + acaoAvaliacao.id + "/acoes", {
        tipo: acaoForm.tipo,
        assunto: acaoForm.assunto,
        mensagem: acaoForm.mensagem,
        data_reuniao: acaoForm.tipo === "reuniao" ? acaoForm.data_reuniao : null,
        local_reuniao: acaoForm.tipo === "reuniao" ? acaoForm.local_reuniao : null,
      });
      setMsgAcao({ tipo: "sucesso", texto: data.mensagem || "Aviso enviado ao colaborador" });
      setAcaoForm({ tipo: acaoForm.tipo, assunto: "", mensagem: "", data_reuniao: "", local_reuniao: "" });
      carregarAcoes(acaoAvaliacao.id);
    } catch (e) {
      setMsgAcao({ tipo: "erro", texto: e.message });
    } finally {
      setSavingAcao(false);
    }
  };

  var handleAcaoInput = function (e) {
    setAcaoForm(function (prev) { return Object.assign({}, prev, { [e.target.name]: e.target.value }); });
  };

  var handleAvalInput = function (e) {
    var nome = e.target.name;
    var valor = e.target.value;
    setAvalForm(function (prev) { return Object.assign({}, prev, { [nome]: valor }); });
    if (nome === "colaborador_id") carregarAutoCalc(valor, avalForm.ciclo_id);
    if (nome === "ciclo_id") carregarAutoCalc(avalForm.colaborador_id, valor);
  };

  var inputClass = "w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all";

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmDeleteCiclo.open}
        titulo="Eliminar Ciclo"
        mensagem={"Tem certeza que deseja eliminar o ciclo \"" + confirmDeleteCiclo.nome + "\"? Esta ação não pode ser desfeita."}
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Manter"
        variante="perigo"
        onConfirm={eliminarCiclo}
        onCancel={function () { setConfirmDeleteCiclo({ open: false, id: null, nome: "" }); }}
      />

      <ConfirmDialog
        open={confirmDeleteAval.open}
        titulo="Eliminar Avaliação"
        mensagem={"Tem certeza que deseja eliminar esta avaliação? Esta ação não pode ser desfeita."}
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Manter"
        variante="perigo"
        onConfirm={eliminarAvaliacao}
        onCancel={function () { setConfirmDeleteAval({ open: false, id: null, nome: "" }); }}
      />

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <nav className="flex items-center gap-2 text-[12px] text-on-surface-variant/60 font-medium uppercase tracking-wide">
            <span>Desenvolvimento</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary/70">Avaliação</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">Avaliação de Desempenho</h1>
        </div>
        <div className="flex items-center gap-3">
          {aba === "ciclos" && (
            <button onClick={abrirNovoCiclo} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95">
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Novo Ciclo
            </button>
          )}
          {aba === "avaliacoes" && (
            <button onClick={abrirNovaAvaliacao} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95">
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Nova Avaliação
            </button>
          )}
        </div>
      </section>

      <div className="flex gap-1 border-b border-outline-variant/20">
        <button
          onClick={function () { setAba("ciclos"); }}
          className={"flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap border-b-2 " + (aba === "ciclos" ? "text-primary border-primary bg-primary/5" : "text-on-surface-variant hover:text-on-surface border-transparent")}
        >
          <span className="material-symbols-outlined text-[18px]">calendar_month</span>
          Ciclos
        </button>
        <button
          onClick={function () { setAba("avaliacoes"); }}
          className={"flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap border-b-2 " + (aba === "avaliacoes" ? "text-primary border-primary bg-primary/5" : "text-on-surface-variant hover:text-on-surface border-transparent")}
        >
          <span className="material-symbols-outlined text-[18px]">star</span>
          Avaliações
        </button>
      </div>

      {aba === "ciclos" && (
        <>
          {msgCiclo && (
            <div className={"p-3 rounded-lg text-[13px] font-medium flex items-center gap-2 " + (msgCiclo.tipo === "sucesso" ? "badge-success border border-success/10" : "badge-danger border border-error/10")}>
              <span className="material-symbols-outlined text-[18px]">{msgCiclo.tipo === "sucesso" ? "check_circle" : "error"}</span>
              {msgCiclo.texto}
              <button onClick={function () { setMsgCiclo(null); }} className="ml-auto hover:opacity-60">
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          )}

          <section className="glass-panel p-5 rounded-xl border border-outline-variant/30 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-4 items-end">
              <div className="flex-grow space-y-2 w-full lg:w-auto">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Buscar Ciclo</label>
                <LiveSearchInput
                  value={ciclosSearch}
                  onChange={setCiclosSearch}
                  placeholder="Nome do ciclo..."
                  loading={ciclosLoading}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 w-full lg:w-auto">
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Estado</label>
                  <select value={filtroEstadoCiclo} onChange={function (e) { setFiltroEstadoCiclo(e.target.value); }} className={inputClass}>
                    <option value="">Todos</option>
                    {cicloEstadoOptions.map(function (e) { return <option key={e} value={e}>{e.replace("_", " ")}</option>; })}
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse data-grid-tight">
                <thead>
                  <tr className="bg-background/50 border-b border-outline-variant/20">
                    <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Nome</th>
                    <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Período</th>
                    <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {ciclosLoading && ciclos.length === 0 ? (
                    [1, 2, 3, 4, 5].map(function (i) {
                      return (
                        <tr key={i}><td colSpan={4} className="px-6 py-4"><div className="animate-pulse h-10 bg-surface-container rounded-lg" /></td></tr>
                      );
                    })
                  ) : ciclos.length === 0 ? (
                    <tr><td colSpan={4} className="px-6 py-12 text-center">
                      <span className="material-symbols-outlined text-[48px] text-outline-variant/40 block mb-3">calendar_month</span>
                      <p className="text-on-surface-variant font-medium">Nenhum ciclo encontrado</p>
                      <p className="text-[13px] text-outline mt-1">Clique em &quot;Novo Ciclo&quot; para adicionar</p>
                    </td></tr>
                  ) : (
                    ciclos.map(function (c) {
                      return (
                        <tr key={c.id} className="hover:bg-primary/[0.02] transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-on-surface">{c.nome}</span>
                              {c.descricao && <span className="text-[12px] text-on-surface-variant/70 truncate max-w-[280px]">{c.descricao}</span>}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1.5 text-[13px] text-on-surface-variant">
                              <span className="material-symbols-outlined text-[16px]">event</span>
                              <span>{c.data_inicio ? helpers.formatDate(c.data_inicio) : "—"}</span>
                              <span className="text-outline">—</span>
                              <span>{c.data_fim ? helpers.formatDate(c.data_fim) : "—"}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span className={"inline-flex items-center w-fit gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + estadoCicloBadge(c.estado)}>
                              <span className="w-1.5 h-1.5 rounded-full" />
                              {(c.estado || "").replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end">
                              <button onClick={function () { abrirVerCiclo(c); }} className="p-[3px] text-on-surface-variant hover:text-success hover:bg-success/10 rounded transition-all" title="Ver">
                                <span className="material-symbols-outlined text-[15px]">visibility</span>
                              </button>
                              <button onClick={function () { abrirEditarCiclo(c); }} className="p-[3px] text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-all" title="Editar">
                                <span className="material-symbols-outlined text-[15px]">edit</span>
                              </button>
                              <button onClick={function () { setConfirmDeleteCiclo({ open: true, id: c.id, nome: c.nome }); }} className="p-[3px] text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all" title="Eliminar">
                                <span className="material-symbols-outlined text-[15px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-outline-variant/10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-[12px] font-semibold text-on-surface-variant/70 uppercase tracking-wide">
                Exibindo {ciclos.length} de {ciclosPaginacao.total} ciclos
              </div>
              {ciclosPaginacao.total_paginas > 1 && (
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: Math.min(ciclosPaginacao.total_paginas, 5) }, function (_, i) { return i + 1; }).map(function (p) {
                    return (
                      <button key={p} onClick={function () { carregarCiclos(p); }} className={"w-8 h-8 rounded-lg text-[13px] font-medium transition-all " + (p === ciclosPaginacao.pagina ? "bg-primary text-white font-bold" : "hover:bg-primary/5 text-on-surface-variant")}>
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {aba === "avaliacoes" && (
        <>
          {msgAval && (
            <div className={"p-3 rounded-lg text-[13px] font-medium flex items-center gap-2 " + (msgAval.tipo === "sucesso" ? "badge-success border border-success/10" : "badge-danger border border-error/10")}>
              <span className="material-symbols-outlined text-[18px]">{msgAval.tipo === "sucesso" ? "check_circle" : "error"}</span>
              {msgAval.texto}
              <button onClick={function () { setMsgAval(null); }} className="ml-auto hover:opacity-60">
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          )}

          <section className="glass-panel p-5 rounded-xl border border-outline-variant/30 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-4 items-end">
              <div className="space-y-2 w-full lg:w-auto lg:flex-grow">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Ciclo</label>
                <select value={filtroCicloId} onChange={function (e) { setFiltroCicloId(e.target.value); }} className={inputClass}>
                  <option value="">Todos</option>
                  {ciclosParaSelect.map(function (c) { return <option key={c.id} value={c.id}>{c.nome}</option>; })}
                </select>
              </div>
              <div className="space-y-2 w-full lg:w-auto lg:flex-grow">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Colaborador</label>
                <select value={filtroColaboradorId} onChange={function (e) { setFiltroColaboradorId(e.target.value); }} className={inputClass}>
                  <option value="">Todos</option>
                  {colaboradores.map(function (c) { return <option key={c.id} value={c.id}>{c.nome_completo}</option>; })}
                </select>
              </div>
              <div className="space-y-2 w-full lg:w-auto">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Estado</label>
                <select value={filtroEstadoAval} onChange={function (e) { setFiltroEstadoAval(e.target.value); }} className={inputClass}>
                  <option value="">Todos</option>
                  {avalEstadoOptions.map(function (e) { return <option key={e} value={e}>{e}</option>; })}
                </select>
              </div>
              <div className="space-y-2 w-full lg:w-auto">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Classificação</label>
                <select value={filtroClassificacao} onChange={function (e) { setFiltroClassificacao(e.target.value); }} className={inputClass}>
                  <option value="">Todas</option>
                  {classificacaoOptions.map(function (c) { return <option key={c} value={c}>{c}</option>; })}
                </select>
              </div>
            </div>
          </section>

          <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse data-grid-tight">
                <thead>
                  <tr className="bg-background/50 border-b border-outline-variant/20">
                    <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider w-[220px]">Colaborador</th>
                    <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Ciclo</th>
                    <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Nota Final</th>
                    <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Classificação</th>
                    <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {avaliacoesLoading && avaliacoes.length === 0 ? (
                    [1, 2, 3, 4, 5].map(function (i) {
                      return (
                        <tr key={i}><td colSpan={6} className="px-6 py-4"><div className="animate-pulse h-10 bg-surface-container rounded-lg" /></td></tr>
                      );
                    })
                  ) : avaliacoes.length === 0 ? (
                    <tr><td colSpan={6} className="px-6 py-12 text-center">
                      <span className="material-symbols-outlined text-[48px] text-outline-variant/40 block mb-3">star</span>
                      <p className="text-on-surface-variant font-medium">Nenhuma avaliação encontrada</p>
                      <p className="text-[13px] text-outline mt-1">Clique em &quot;Nova Avaliação&quot; para adicionar</p>
                    </td></tr>
                  ) : (
                    avaliacoes.map(function (a) {
                      var nf = a.nota_final != null ? parseFloat(a.nota_final).toFixed(1) : (a.nota_tecnica != null || a.nota_comportamental != null ? getNotaFinal(a.nota_tecnica, a.nota_comportamental) : "—");
                      var cls = a.classificacao || (nf !== "—" ? getClassificacao(nf) : "—");
                      return (
                        <tr key={a.id} className="hover:bg-primary/[0.02] transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-on-surface">{a.colaborador ? a.colaborador.nome_completo : "—"}</span>
                              <span className="text-[12px] text-on-surface-variant/70">{a.colaborador ? a.colaborador.numero_colaborador : ""}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-on-surface">{a.ciclo ? a.ciclo.nome : "—"}</span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-[15px] font-bold text-on-surface">{nf}</span>
                            <span className="text-[11px] text-on-surface-variant/60 ml-1">/20</span>
                          </td>
                          <td className="px-4 py-4">
                            <span className={"inline-flex items-center w-fit gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + classificacaoBadge(cls)}>
                              {cls}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className={"inline-flex items-center w-fit gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + estadoAvaliacaoBadge(a.estado)}>
                              <span className="w-1.5 h-1.5 rounded-full" />
                              {a.estado}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end">
                              <button onClick={function () { abrirVerAvaliacao(a); }} className="p-[3px] text-on-surface-variant hover:text-success hover:bg-success/10 rounded transition-all" title="Ver">
                                <span className="material-symbols-outlined text-[15px]">visibility</span>
                              </button>
                              <button onClick={function () { abrirEditarAvaliacao(a); }} className="p-[3px] text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-all" title="Editar">
                                <span className="material-symbols-outlined text-[15px]">edit</span>
                              </button>
                              <button onClick={function () { setConfirmDeleteAval({ open: true, id: a.id, nome: (a.colaborador ? a.colaborador.nome_completo : "esta avaliação") }); }} className="p-[3px] text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all" title="Eliminar">
                                <span className="material-symbols-outlined text-[15px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-outline-variant/10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-[12px] font-semibold text-on-surface-variant/70 uppercase tracking-wide">
                Exibindo {avaliacoes.length} de {avaliacoesPaginacao.total} avaliações
              </div>
              {avaliacoesPaginacao.total_paginas > 1 && (
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: Math.min(avaliacoesPaginacao.total_paginas, 5) }, function (_, i) { return i + 1; }).map(function (p) {
                    return (
                      <button key={p} onClick={function () { carregarAvaliacoes(p); }} className={"w-8 h-8 rounded-lg text-[13px] font-medium transition-all " + (p === avaliacoesPaginacao.pagina ? "bg-primary text-white font-bold" : "hover:bg-primary/5 text-on-surface-variant")}>
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {showCicloModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowCicloModal(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">{cicloEditando ? "Editar Ciclo" : "Novo Ciclo"}</h3>
              <button onClick={function () { setShowCicloModal(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={guardarCiclo} className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Nome *</label>
                  <input name="nome" value={cicloForm.nome} onChange={handleCicloInput} required className={inputClass} placeholder="Ex: Avaliação Trimestral Q1 2026" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Descrição</label>
                  <textarea name="descricao" value={cicloForm.descricao} onChange={handleCicloInput} rows={3} className={inputClass} placeholder="Descrição do ciclo de avaliação..." />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Data de Início</label>
                  <input name="data_inicio" type="date" value={cicloForm.data_inicio} onChange={handleCicloInput} className={inputClass} />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Data Fim</label>
                  <input name="data_fim" type="date" value={cicloForm.data_fim} onChange={handleCicloInput} className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Estado</label>
                  <select name="estado" value={cicloForm.estado} onChange={handleCicloInput} className={inputClass}>
                    {cicloEstadoOptions.map(function (e) { return <option key={e} value={e}>{e.replace("_", " ")}</option>; })}
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-5 mt-5 border-t border-outline-variant/20">
                <button type="button" onClick={function () { setShowCicloModal(false); }} className="px-4 py-2 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">Cancelar</button>
                <button type="submit" disabled={savingCiclo} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95">
                  <span className="material-symbols-outlined text-[18px]">{savingCiclo ? "hourglass_empty" : "save"}</span>
                  {savingCiclo ? "A guardar..." : cicloEditando ? "Atualizar" : "Criar Ciclo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCicloView && cicloView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowCicloView(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">Detalhes do Ciclo</h3>
              <button onClick={function () { setShowCicloView(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[28px] text-primary">calendar_month</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">{cicloView.nome}</h2>
                  <div className="flex items-center gap-3 mt-1">
                    <span className={"inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + estadoCicloBadge(cicloView.estado)}>
                      <span className="w-1.5 h-1.5 rounded-full" />
                      {(cicloView.estado || "").replace("_", " ")}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">info</span>
                  Informações
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    ["Nome", cicloView.nome],
                    ["Data de Início", cicloView.data_inicio ? helpers.formatDate(cicloView.data_inicio) : null],
                    ["Data Fim", cicloView.data_fim ? helpers.formatDate(cicloView.data_fim) : null],
                    ["Estado", (cicloView.estado || "").replace("_", " ")],
                  ].map(function (pair) {
                    return (
                      <div key={pair[0]} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                        <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">{pair[0]}</p>
                        <p className="text-[13px] font-semibold text-on-surface">{pair[1] || "—"}</p>
                      </div>
                    );
                  })}
                </div>
                {cicloView.descricao && (
                  <div className="mt-3 bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">Descrição</p>
                    <p className="text-[13px] text-on-surface">{cicloView.descricao}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button onClick={function () { setShowCicloView(false); abrirEditarCiclo(cicloView); }} className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-primary/30 text-primary text-[13px] font-semibold hover:bg-primary/5 transition-all">
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                  Editar
                </button>
                <button onClick={function () { setShowCicloView(false); }} className="px-4 py-2.5 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAvalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowAvalModal(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">{avalEditando ? "Editar Avaliação" : "Nova Avaliação"}</h3>
              <button onClick={function () { setShowAvalModal(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={guardarAvaliacao} className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Colaborador *</label>
                  <select name="colaborador_id" value={avalForm.colaborador_id} onChange={handleAvalInput} required disabled={!!avalEditando} className={inputClass}>
                    <option value="">Selecionar...</option>
                    {colaboradores.map(function (c) { return <option key={c.id} value={c.id}>{c.nome_completo}</option>; })}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Ciclo *</label>
                  <select name="ciclo_id" value={avalForm.ciclo_id} onChange={handleAvalInput} required disabled={!!avalEditando} className={inputClass}>
                    <option value="">Selecionar...</option>
                    {ciclosParaSelect.map(function (c) { return <option key={c.id} value={c.id}>{c.nome}</option>; })}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Notas (automáticas)</label>
                  {!avalForm.colaborador_id || !avalForm.ciclo_id ? (
                    <div className="bg-surface-container-low border border-outline-variant/30 rounded-lg p-4 flex items-center gap-3">
                      <span className="material-symbols-outlined text-[20px] text-on-surface-variant/60">calculate</span>
                      <p className="text-[12px] text-on-surface-variant/70">Selecione o colaborador e o ciclo para ver as notas automáticas.</p>
                    </div>
                  ) : autoCalcLoading ? (
                    <div className="bg-primary/5 border border-primary/10 rounded-lg p-4 flex items-center gap-3">
                      <div className="w-5 h-5 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                      <span className="text-[12px] text-on-surface-variant">A calcular notas a partir das tarefas...</span>
                    </div>
                  ) : !autoCalc || autoCalc.total_tarefas === 0 ? (
                    <div className="bg-surface-container-low border border-outline-variant/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="material-symbols-outlined text-[18px] text-on-surface-variant/60">info</span>
                        <span className="text-[13px] font-semibold text-on-surface">Sem tarefas no período</span>
                      </div>
                      <p className="text-[12px] text-on-surface-variant/70">Não há tarefas validadas deste colaborador dentro do ciclo. As notas ficam em branco até existirem tarefas concluídas e validadas.</p>
                    </div>
                  ) : (
                    <div className="bg-primary/5 border border-primary/10 rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-primary">auto_awesome</span>
                        <span className="text-[12px] font-bold text-on-surface uppercase tracking-wide">Notas calculadas pelo sistema</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-background/70 rounded-lg p-3 border border-outline-variant/20 text-center">
                          <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide">Tarefas validadas</p>
                          <p className="text-lg font-bold text-on-surface">{autoCalc.total_tarefas}</p>
                        </div>
                        <div className="bg-background/70 rounded-lg p-3 border border-outline-variant/20 text-center">
                          <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide">Dentro do prazo</p>
                          <p className="text-lg font-bold text-on-surface">{autoCalc.dentro_prazo}</p>
                        </div>
                        <div className="bg-background/70 rounded-lg p-3 border border-outline-variant/20 text-center">
                          <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide">Nota técnica</p>
                          <p className="text-lg font-bold text-primary">{autoCalc.nota_tecnica != null ? parseFloat(autoCalc.nota_tecnica).toFixed(1) : "—"}</p>
                        </div>
                        <div className="bg-background/70 rounded-lg p-3 border border-outline-variant/20 text-center">
                          <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide">Nota comportamental</p>
                          <p className="text-lg font-bold text-primary">{autoCalc.nota_comportamental != null ? parseFloat(autoCalc.nota_comportamental).toFixed(1) : "—"}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-3 bg-background/70 rounded-lg p-3 border border-outline-variant/20">
                        <span className="text-[12px] font-bold text-on-surface-variant uppercase tracking-wide">Nota final:</span>
                        <span className="text-lg font-bold text-primary">{autoCalc.nota_final != null ? parseFloat(autoCalc.nota_final).toFixed(1) : "—"}</span>
                        {autoCalc.classificacao && (
                          <span className={"inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + classificacaoBadge(autoCalc.classificacao)}>
                            {autoCalc.classificacao}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Estado</label>
                  <select name="estado" value={avalForm.estado} onChange={handleAvalInput} className={inputClass}>
                    {avalEstadoOptions.map(function (e) { return <option key={e} value={e}>{e}</option>; })}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Pontos Fortes</label>
                  <textarea name="pontos_fortes" value={avalForm.pontos_fortes} onChange={handleAvalInput} rows={3} className={inputClass} placeholder="Descreva os pontos fortes do colaborador..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Pontos de Melhoria</label>
                  <textarea name="pontos_melhoria" value={avalForm.pontos_melhoria} onChange={handleAvalInput} rows={3} className={inputClass} placeholder="Descreva os pontos que necessitam de melhoria..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Plano de Melhoria</label>
                  <textarea name="plano_melhoria" value={avalForm.plano_melhoria} onChange={handleAvalInput} rows={3} className={inputClass} placeholder="Plano de ação para desenvolvimento..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Feedback do Avaliador</label>
                  <textarea name="feedback_avaliador" value={avalForm.feedback_avaliador} onChange={handleAvalInput} rows={3} className={inputClass} placeholder="Feedback geral do avaliador..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Feedback do Avaliado</label>
                  <textarea name="feedback_avaliado" value={avalForm.feedback_avaliado} onChange={handleAvalInput} rows={3} className={inputClass} placeholder="Auto-avaliação ou feedback do colaborador..." />
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-5 mt-5 border-t border-outline-variant/20">
                <button type="button" onClick={function () { setShowAvalModal(false); }} className="px-4 py-2 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">Cancelar</button>
                <button type="submit" disabled={savingAval} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95">
                  <span className="material-symbols-outlined text-[18px]">{savingAval ? "hourglass_empty" : "save"}</span>
                  {savingAval ? "A guardar..." : avalEditando ? "Atualizar" : "Criar Avaliação"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAcaoModal && acaoAvaliacao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowAcaoModal(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-2xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-on-surface tracking-tight">Ação para o colaborador</h3>
                <p className="text-[12px] text-on-surface-variant/70">{acaoAvaliacao.colaborador ? acaoAvaliacao.colaborador.nome_completo : ""}</p>
              </div>
              <button onClick={function () { setShowAcaoModal(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={guardarAcao} className="p-6 space-y-4">
              {msgAcao && (
                <div className={"p-3 rounded-lg text-[13px] font-medium flex items-center gap-2 " + (msgAcao.tipo === "sucesso" ? "badge-success border border-success/10" : "badge-danger border border-error/10")}>
                  <span className="material-symbols-outlined text-[18px]">{msgAcao.tipo === "sucesso" ? "check_circle" : "error"}</span>
                  {msgAcao.texto}
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Tipo de ação</label>
                <select name="tipo" value={acaoForm.tipo} onChange={handleAcaoInput} className={inputClass}>
                  {tipoAcaoOptions.map(function (op) { return <option key={op.valor} value={op.valor}>{op.label}</option>; })}
                </select>
              </div>

              {acaoForm.tipo === "reuniao" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Data e hora *</label>
                    <input name="data_reuniao" type="datetime-local" value={acaoForm.data_reuniao} onChange={handleAcaoInput} required className={inputClass} />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Local</label>
                    <input name="local_reuniao" value={acaoForm.local_reuniao} onChange={handleAcaoInput} className={inputClass} placeholder="Sala de reunioes, videochamada..." />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Assunto</label>
                <input name="assunto" value={acaoForm.assunto} onChange={handleAcaoInput} className={inputClass} placeholder="Ex: Reuniao de feedback do ciclo" />
              </div>

              <div>
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Mensagem *</label>
                <textarea name="mensagem" value={acaoForm.mensagem} onChange={handleAcaoInput} rows={4} required className={inputClass} placeholder="Escreva o aviso que o colaborador vai receber..." />
              </div>

              <p className="text-[12px] text-on-surface-variant/60 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">notifications_active</span>
                O colaborador recebe esta ação no sino de notificações. Se o dispositivo estiver subscrito, recebe também push.
              </p>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button type="button" onClick={function () { setShowAcaoModal(false); }} className="px-4 py-2.5 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">Fechar</button>
                <button type="submit" disabled={savingAcao} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95">
                  <span className="material-symbols-outlined text-[18px]">{savingAcao ? "hourglass_empty" : "send"}</span>
                  {savingAcao ? "A enviar..." : "Enviar ao colaborador"}
                </button>
              </div>

              <div className="pt-2 border-t border-outline-variant/20">
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-2">Ações já enviadas</h4>
                {acoesLoading ? (
                  <div className="animate-pulse h-10 bg-surface-container rounded-lg" />
                ) : acoes.length === 0 ? (
                  <p className="text-[12px] text-on-surface-variant/60">Nenhuma ação enviada para esta avaliação.</p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {acoes.map(function (ac) {
                      return (
                        <div key={ac.id} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold text-on-surface">{ac.tipo_label}{ac.assunto ? " · " + ac.assunto : ""}</span>
                            <span className="text-[11px] text-on-surface-variant/60">{ac.criado_em ? helpers.formatDate(ac.criado_em) : ""}</span>
                          </div>
                          {ac.data_reuniao && (
                            <p className="text-[11px] font-semibold text-primary mt-0.5">Reunião: {new Date(ac.data_reuniao).toLocaleString("pt-PT")}{ac.local_reuniao ? " · " + ac.local_reuniao : ""}</p>
                          )}
                          <p className="text-[12px] text-on-surface-variant mt-1 whitespace-pre-wrap">{ac.mensagem}</p>
                          <p className={"text-[11px] mt-1 " + (ac.notificado ? "text-success" : "text-on-surface-variant/60")}>
                            {ac.notificado ? "Colaborador avisado" : "Colaborador sem conta de acesso"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {showAvalView && avalView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowAvalView(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">Detalhes da Avaliação</h3>
              <button onClick={function () { setShowAvalView(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[32px] text-primary">star</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">{avalView.colaborador ? avalView.colaborador.nome_completo : "—"}</h2>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <span className="text-[13px] text-on-surface-variant/70">{avalView.colaborador ? avalView.colaborador.numero_colaborador : ""}</span>
                    <span className={"inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + estadoAvaliacaoBadge(avalView.estado)}>
                      <span className="w-1.5 h-1.5 rounded-full" />
                      {avalView.estado}
                    </span>
                    {avalView.ciclo && (
                      <span className="text-[12px] text-on-surface-variant/60 badge-primary px-2 py-0.5 rounded">
                        {avalView.ciclo.nome}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">calculate</span>
                  Notas e Classificação
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">Nota Técnica</p>
                    <p className="text-[15px] font-bold text-on-surface">{avalView.nota_tecnica != null ? parseFloat(avalView.nota_tecnica).toFixed(1) : "—"}<span className="text-[11px] text-on-surface-variant/60 ml-0.5">/20</span></p>
                  </div>
                  <div className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">Nota Comportamental</p>
                    <p className="text-[15px] font-bold text-on-surface">{avalView.nota_comportamental != null ? parseFloat(avalView.nota_comportamental).toFixed(1) : "—"}<span className="text-[11px] text-on-surface-variant/60 ml-0.5">/20</span></p>
                  </div>
                  <div className="bg-primary/5 rounded-lg p-3 border border-primary/10">
                    <p className="text-[10px] font-bold text-primary/70 uppercase tracking-wide mb-0.5">Nota Final</p>
                    <p className="text-[18px] font-bold text-primary">{avalView.nota_final != null ? parseFloat(avalView.nota_final).toFixed(1) : (avalView.nota_tecnica != null || avalView.nota_comportamental != null ? getNotaFinal(avalView.nota_tecnica, avalView.nota_comportamental) : "—")}<span className="text-[11px] text-primary/60 ml-0.5">/20</span></p>
                  </div>
                  <div className="bg-background/50 rounded-lg p-3 border border-outline-variant/20 flex flex-col items-center justify-center">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-1">Classificação</p>
                    <span className={"inline-flex items-center px-2.5 py-1 rounded text-[12px] font-bold uppercase tracking-wider " + classificacaoBadge(avalView.classificacao)}>
                      {avalView.classificacao || "—"}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">thumb_up</span>
                  Pontos Fortes
                </h4>
                <div className="bg-background/50 rounded-lg p-4 border border-outline-variant/20">
                  <p className="text-[13px] text-on-surface whitespace-pre-wrap">{avalView.pontos_fortes || "—"}</p>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">trending_up</span>
                  Pontos de Melhoria
                </h4>
                <div className="bg-background/50 rounded-lg p-4 border border-outline-variant/20">
                  <p className="text-[13px] text-on-surface whitespace-pre-wrap">{avalView.pontos_melhoria || "—"}</p>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">route</span>
                  Plano de Melhoria
                </h4>
                <div className="bg-background/50 rounded-lg p-4 border border-outline-variant/20">
                  <p className="text-[13px] text-on-surface whitespace-pre-wrap">{avalView.plano_melhoria || "—"}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-primary">rate_review</span>
                    Feedback do Avaliador
                  </h4>
                  <div className="bg-background/50 rounded-lg p-4 border border-outline-variant/20">
                    <p className="text-[13px] text-on-surface whitespace-pre-wrap">{avalView.feedback_avaliador || "—"}</p>
                  </div>
                </div>
                <div>
                  <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-primary">record_voice_over</span>
                    Feedback do Avaliado
                  </h4>
                  <div className="bg-background/50 rounded-lg p-4 border border-outline-variant/20">
                    <p className="text-[13px] text-on-surface whitespace-pre-wrap">{avalView.feedback_avaliado || "—"}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button onClick={function () { abrirAcao(avalView); }} className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-success/30 text-success text-[13px] font-semibold hover:bg-success/5 transition-all">
                  <span className="material-symbols-outlined text-[18px]">campaign</span>
                  Ação ao colaborador
                </button>
                <button onClick={function () { setShowAvalView(false); abrirEditarAvaliacao(avalView); }} className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-primary/30 text-primary text-[13px] font-semibold hover:bg-primary/5 transition-all">
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                  Editar
                </button>
                <button onClick={function () { setShowAvalView(false); }} className="px-4 py-2.5 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}