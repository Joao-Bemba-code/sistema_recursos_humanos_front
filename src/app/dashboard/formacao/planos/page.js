"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import helpers from "@/lib/helpers";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import AbasFormacao from "@/components/formacao/AbasFormacao";

var ESTADOS = [
  { value: "Pendente", label: "Pendente" },
  { value: "Em_Execucao", label: "Em Execução" },
  { value: "Concluido", label: "Concluído" },
  { value: "Cancelado", label: "Cancelado" },
];

function badgeEstado(estado) {
  if (estado === "Concluido") return "badge-success";
  if (estado === "Em_Execucao") return "badge-info";
  if (estado === "Cancelado") return "badge-danger";
  return "badge-warning";
}

function rotuloEstado(estado) {
  var encontrado = ESTADOS.filter(function (e) { return e.value === estado; })[0];
  return encontrado ? encontrado.label : estado || "—";
}

var FORM_VAZIO = {
  programa_id: "",
  nome: "",
  responsavel: "",
  data_inicio: "",
  data_fim: "",
  local: "",
  vagas: "",
  estado: "Pendente",
  observacoes: "",
};

export default function PlanosExecucaoPage() {
  var [planos, setPlanos] = useState([]);
  var [loading, setLoading] = useState(true);
  var [search, setSearch] = useState("");
  var [filtroEstado, setFiltroEstado] = useState("");
  var [filtroPrograma, setFiltroPrograma] = useState("");
  var [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });

  var [programas, setProgramas] = useState([]);

  var [showModal, setShowModal] = useState(false);
  var [editando, setEditando] = useState(null);
  var [form, setForm] = useState({ ...FORM_VAZIO });
  var [saving, setSaving] = useState(false);

  var [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, nome: "" });
  var [msg, setMsg] = useState(null);

  var carregar = async function (page) {
    page = page || 1;
    setLoading(true);
    try {
      var url = "/api/formacao/planos?page=" + page + "&limit=15";
      if (search) url += "&search=" + encodeURIComponent(search);
      if (filtroEstado) url += "&estado=" + filtroEstado;
      if (filtroPrograma) url += "&programa_id=" + filtroPrograma;
      var data = await api.get(url);
      setPlanos(data.dados || []);
      setPaginacao(data.paginacao || { total: 0, pagina: 1, total_paginas: 1 });
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setLoading(false);
    }
  };

  // Só programas aprovados podem receber plano de execução.
  var carregarProgramas = async function () {
    try {
      var data = await api.get("/api/formacao/programas?estado=Aprovado&limit=100");
      setProgramas(data.dados || []);
    } catch (e) {
      setProgramas([]);
    }
  };

  useEffect(function () {
    var timer = setTimeout(function () { carregarProgramas(); }, 0);
    return function () { clearTimeout(timer); };
  }, []);

  useEffect(function () {
    var timer = setTimeout(function () { carregar(1); }, search ? 400 : 0);
    return function () { clearTimeout(timer); };
  }, [search, filtroEstado, filtroPrograma]);

  var abrirNovo = function () {
    setEditando(null);
    setForm({ ...FORM_VAZIO, programa_id: programas.length === 1 ? programas[0].id : "" });
    setShowModal(true);
    setMsg(null);
  };

  var abrirEditar = function (pl) {
    setEditando(pl);
    setForm({
      programa_id: pl.programa_id || "",
      nome: pl.nome || "",
      responsavel: pl.responsavel || "",
      data_inicio: pl.data_inicio ? String(pl.data_inicio).substring(0, 10) : "",
      data_fim: pl.data_fim ? String(pl.data_fim).substring(0, 10) : "",
      local: pl.local || "",
      vagas: pl.vagas == null ? "" : pl.vagas,
      estado: pl.estado || "Pendente",
      observacoes: pl.observacoes || "",
    });
    setShowModal(true);
    setMsg(null);
  };

  var guardar = async function (e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      if (editando) {
        var dados = Object.assign({}, form);
        await api.put("/api/formacao/planos/" + editando.id, dados);
      } else {
        await api.post("/api/formacao/planos", form);
      }
      setShowModal(false);
      setMsg({ tipo: "sucesso", texto: editando ? "Plano actualizado" : "Plano de execução criado" });
      carregar(paginacao.pagina);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    } finally {
      setSaving(false);
    }
  };

  var eliminar = async function () {
    try {
      await api.delete("/api/formacao/planos/" + confirmDelete.id);
      setConfirmDelete({ open: false, id: null, nome: "" });
      setMsg({ tipo: "sucesso", texto: "Plano eliminado" });
      carregar(1);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
  };

  var campo = function (nome, valor) {
    setForm(function (prev) { return Object.assign({}, prev, { [nome]: valor }); });
  };

  var inputClass = "w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20";

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmDelete.open}
        titulo="Eliminar Plano de Execução"
        mensagem={'Tem certeza que deseja eliminar o plano "' + confirmDelete.nome + '"?'}
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={eliminar}
        onCancel={function () { setConfirmDelete({ open: false, id: null, nome: "" }); }}
      />

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <nav className="flex items-center gap-2 text-[12px] text-on-surface-variant/60 font-medium uppercase tracking-wide">
            <span>Formação e Desenvolvimento</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary/70">Plano de Execução</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">Plano de Execução</h1>
          <p className="text-[13px] text-on-surface-variant">Segundo passo: como o programa aprovado vai ser executado (quem, quando e onde).</p>
        </div>
        <button onClick={abrirNovo} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95">
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          Novo Plano
        </button>
      </section>

      <AbasFormacao ativa="planos" />

      {msg && (
        <div className={"p-3 rounded-lg text-[13px] font-medium flex items-center gap-2 " + (msg.tipo === "sucesso" ? "badge-success border border-success/10" : "badge-danger border border-error/10")}>
          <span className="material-symbols-outlined text-[18px]">{msg.tipo === "sucesso" ? "check_circle" : "error"}</span>
          {msg.texto}
          <button onClick={function () { setMsg(null); }} className="ml-auto hover:opacity-60">
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      <section className="glass-panel p-5 rounded-xl border border-outline-variant/30 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4 items-end">
          <div className="flex-grow space-y-2 w-full lg:w-auto">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Buscar Plano</label>
            <input value={search} onChange={function (e) { setSearch(e.target.value); }} placeholder="Nome, responsável ou local..." className={inputClass} />
          </div>
          <div className="space-y-2 w-full lg:w-72">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Programa</label>
            <select value={filtroPrograma} onChange={function (e) { setFiltroPrograma(e.target.value); }} className={inputClass}>
              <option value="">Todos</option>
              {programas.map(function (p) { return <option key={p.id} value={p.id}>{p.nome}</option>; })}
            </select>
          </div>
          <div className="space-y-2 w-full lg:w-56">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Estado</label>
            <select value={filtroEstado} onChange={function (e) { setFiltroEstado(e.target.value); }} className={inputClass}>
              <option value="">Todos</option>
              {ESTADOS.map(function (e) { return <option key={e.value} value={e.value}>{e.label}</option>; })}
            </select>
          </div>
        </div>
      </section>

      <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse data-grid-tight">
            <thead>
              <tr className="bg-background/50 border-b border-outline-variant/20">
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Plano</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Programa</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Responsável</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Período</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Vagas</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading && planos.length === 0 ? (
                [1, 2, 3].map(function (i) {
                  return <tr key={i}><td colSpan={7} className="px-6 py-4"><div className="animate-pulse h-10 bg-surface-container rounded-lg" /></td></tr>;
                })
              ) : planos.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant/40 block mb-3">event_note</span>
                  <p className="text-on-surface-variant font-medium">Nenhum plano de execução</p>
                  <p className="text-[13px] text-outline mt-1">Aprove primeiro um programa de formação.</p>
                </td></tr>
              ) : (
                planos.map(function (pl) {
                  return (
                    <tr key={pl.id} className="hover:bg-primary/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-bold text-on-surface">{pl.nome}</span>
                        {pl.local && <span className="block text-[12px] text-on-surface-variant/70">{pl.local}</span>}
                      </td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{pl.programa ? pl.programa.nome : "—"}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{pl.responsavel || "—"}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">
                        {pl.data_inicio || pl.data_fim
                          ? helpers.formatDate(pl.data_inicio) + " - " + helpers.formatDate(pl.data_fim)
                          : "—"}
                      </td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{pl.vagas == null ? "—" : pl.vagas}</td>
                      <td className="px-4 py-4">
                        <span className={"inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + badgeEstado(pl.estado)}>
                          {rotuloEstado(pl.estado)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={function () { abrirEditar(pl); }} className="p-[3px] text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-all" title="Editar">
                            <span className="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          <button onClick={function () { setConfirmDelete({ open: true, id: pl.id, nome: pl.nome }); }} className="p-[3px] text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all" title="Eliminar">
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
        <div className="px-6 py-4 border-t border-outline-variant/10 flex items-center justify-between gap-4">
          <div className="text-[12px] font-semibold text-on-surface-variant/70 uppercase tracking-wide">
            Exibindo {planos.length} de {paginacao.total} planos
          </div>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: Math.min(paginacao.total_paginas, 7) }).map(function (_, i) {
              var p = i + 1;
              return (
                <button key={p} onClick={function () { carregar(p); }} className={"w-8 h-8 rounded-lg text-[13px] font-medium transition-all " + (p === paginacao.pagina ? "bg-primary text-white font-bold" : "hover:bg-primary/5 text-on-surface-variant")}>
                  {p}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowModal(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">{editando ? "Editar Plano de Execução" : "Novo Plano de Execução"}</h3>
              <button onClick={function () { setShowModal(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={guardar} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Programa <span className="text-error">*</span></label>
                <select required disabled={!!editando} value={form.programa_id} onChange={function (e) { campo("programa_id", e.target.value); }} className={inputClass + (editando ? " opacity-60" : "")}>
                  <option value="">Escolha o programa aprovado</option>
                  {programas.map(function (p) { return <option key={p.id} value={p.id}>{p.nome}</option>; })}
                </select>
                {programas.length === 0 && (
                  <p className="text-[11px] text-warning">Não há programas aprovados. Aprove um programa primeiro.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Nome do Plano <span className="text-error">*</span></label>
                <input required value={form.nome} onChange={function (e) { campo("nome", e.target.value); }} placeholder="Ex.: Turma 1 - 2027" className={inputClass} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Responsável</label>
                  <input value={form.responsavel} onChange={function (e) { campo("responsavel", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Local</label>
                  <input value={form.local} onChange={function (e) { campo("local", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Data de Início</label>
                  <input type="date" value={form.data_inicio} onChange={function (e) { campo("data_inicio", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Data de Fim</label>
                  <input type="date" value={form.data_fim} onChange={function (e) { campo("data_fim", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Vagas</label>
                  <input type="number" min="0" value={form.vagas} onChange={function (e) { campo("vagas", e.target.value); }} className={inputClass} />
                </div>
                {editando && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Estado</label>
                    <select value={form.estado} onChange={function (e) { campo("estado", e.target.value); }} className={inputClass}>
                      {ESTADOS.map(function (e) { return <option key={e.value} value={e.value}>{e.label}</option>; })}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Observações</label>
                <textarea rows={3} value={form.observacoes} onChange={function (e) { campo("observacoes", e.target.value); }} className={inputClass} />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button type="button" onClick={function () { setShowModal(false); }} className="px-4 py-2 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">Cancelar</button>
                <button type="submit" disabled={saving || programas.length === 0} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95">
                  <span className="material-symbols-outlined text-[18px]">{saving ? "hourglass_empty" : "save"}</span>
                  {saving ? "A guardar..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
