"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import AbasFormacao from "@/components/formacao/AbasFormacao";

var ESTADOS = [
  { value: "Pendente", label: "Pendente" },
  { value: "Aprovado", label: "Aprovado" },
  { value: "Rejeitado", label: "Rejeitado" },
];

var CATEGORIAS = [
  "Formação Técnica",
  "Formação Comportamental",
  "Segurança",
  "Informática",
  "Gestão",
  "Idiomas",
  "Outra",
];

function badgeEstado(estado) {
  if (estado === "Aprovado") return "badge-success";
  if (estado === "Rejeitado") return "badge-danger";
  return "badge-warning";
}

function rotuloEstado(estado) {
  return estado || "Pendente";
}

var FORM_VAZIO = {
  codigo: "",
  fase: "",
  unidade: "",
  emissao: "",
  nome: "",
  objetivo_geral: "",
  categoria: "",
  carga_horaria: "",
  vagas: "",
  periodo: "",
  horario: "",
  local: "",
  nota_minima: 10,
  equipa: "",
  modulos: [],
};

export default function ProgramasFormacaoPage() {
  var [programas, setProgramas] = useState([]);
  var [loading, setLoading] = useState(true);
  var [search, setSearch] = useState("");
  var [filtroEstado, setFiltroEstado] = useState("");
  var [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });

  var [showModal, setShowModal] = useState(false);
  var [editando, setEditando] = useState(null);
  var [form, setForm] = useState({ ...FORM_VAZIO });
  var [saving, setSaving] = useState(false);

  var [showVer, setShowVer] = useState(false);
  var [ver, setVer] = useState(null);

  var [decisao, setDecisao] = useState({ open: false, programa: null, estado: "", motivo: "" });
  var [savingDecisao, setSavingDecisao] = useState(false);

  var [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, nome: "" });
  var [msg, setMsg] = useState(null);

  var carregar = async function (page) {
    page = page || 1;
    setLoading(true);
    try {
      var url = "/api/formacao/programas?page=" + page + "&limit=15";
      if (search) url += "&search=" + encodeURIComponent(search);
      if (filtroEstado) url += "&estado=" + filtroEstado;
      var data = await api.get(url);
      setProgramas(data.dados || []);
      setPaginacao(data.paginacao || { total: 0, pagina: 1, total_paginas: 1 });
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(function () {
    var timer = setTimeout(function () { carregar(1); }, search ? 400 : 0);
    return function () { clearTimeout(timer); };
  }, [search, filtroEstado]);

  var abrirNovo = function () {
    setEditando(null);
    setForm({ ...FORM_VAZIO, modulos: [] });
    setShowModal(true);
    setMsg(null);
  };

  var abrirEditar = function (p) {
    setEditando(p);
    setForm({
      codigo: p.codigo || "",
      fase: p.fase || "",
      unidade: p.unidade || "",
      emissao: p.emissao || "",
      nome: p.nome || "",
      objetivo_geral: p.objetivo_geral || "",
      categoria: p.categoria || "",
      carga_horaria: p.carga_horaria || "",
      vagas: p.vagas || "",
      periodo: p.periodo || "",
      horario: p.horario || "",
      local: p.local || "",
      nota_minima: p.nota_minima == null ? 10 : Number(p.nota_minima),
      equipa: p.equipa || "",
      modulos: Array.isArray(p.modulos) ? p.modulos : [],
    });
    setShowModal(true);
    setMsg(null);
  };

  var guardar = async function (e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      var dados = Object.assign({}, form, {
        modulos: (form.modulos || []).filter(function (m) { return m && m.nome; }),
      });
      if (editando) {
        await api.put("/api/formacao/programas/" + editando.id, dados);
      } else {
        await api.post("/api/formacao/programas", dados);
      }
      setShowModal(false);
      setMsg({ tipo: "sucesso", texto: editando ? "Programa actualizado" : "Programa criado (pendente de aprovação)" });
      carregar(paginacao.pagina);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    } finally {
      setSaving(false);
    }
  };

  var abrirDecisao = function (programa, estado) {
    setDecisao({ open: true, programa: programa, estado: estado, motivo: "" });
  };

  var confirmarDecisao = async function () {
    setSavingDecisao(true);
    try {
      await api.put("/api/formacao/programas/" + decisao.programa.id + "/decisao", {
        estado: decisao.estado,
        motivo: decisao.motivo,
      });
      setDecisao({ open: false, programa: null, estado: "", motivo: "" });
      setMsg({ tipo: "sucesso", texto: "Programa " + (decisao.estado === "Aprovado" ? "aprovado" : "rejeitado") });
      carregar(paginacao.pagina);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    } finally {
      setSavingDecisao(false);
    }
  };

  var eliminar = async function () {
    try {
      await api.delete("/api/formacao/programas/" + confirmDelete.id);
      setConfirmDelete({ open: false, id: null, nome: "" });
      setMsg({ tipo: "sucesso", texto: "Programa eliminado" });
      carregar(1);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
  };

  var verPrograma = async function (p) {
    try {
      var data = await api.get("/api/formacao/programas/" + p.id);
      setVer(data.dados);
      setShowVer(true);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
  };

  var campo = function (nome, valor) {
    setForm(function (prev) { return Object.assign({}, prev, { [nome]: valor }); });
  };

  var modulo = function (indice, nome, valor) {
    setForm(function (prev) {
      var lista = (prev.modulos || []).slice();
      lista[indice] = Object.assign({}, lista[indice] || {}, { [nome]: valor });
      return Object.assign({}, prev, { modulos: lista });
    });
  };

  var adicionarModulo = function () {
    setForm(function (prev) {
      return Object.assign({}, prev, { modulos: (prev.modulos || []).concat([{ nome: "", horas: "", descricao: "" }]) });
    });
  };

  var removerModulo = function (indice) {
    setForm(function (prev) {
      var lista = (prev.modulos || []).slice();
      lista.splice(indice, 1);
      return Object.assign({}, prev, { modulos: lista });
    });
  };

  var inputClass = "w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20";

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmDelete.open}
        titulo="Eliminar Programa de Formação"
        mensagem={'Tem certeza que deseja eliminar o programa "' + confirmDelete.nome + '"? Os planos de execução ligados deixam de encontrar o programa.'}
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
            <span className="text-primary/70">Programa de Formação</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">Programa de Formação</h1>
          <p className="text-[13px] text-on-surface-variant">Primeiro passo: o programa é criado e fica pendente até ser aprovado.</p>
        </div>
        <button onClick={abrirNovo} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95">
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          Novo Programa
        </button>
      </section>

      <AbasFormacao ativa="programas" />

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
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Buscar Programa</label>
            <input value={search} onChange={function (e) { setSearch(e.target.value); }} placeholder="Nome, código ou objetivo..." className={inputClass} />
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
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Código / Nome</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Categoria</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Carga</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Período</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Planos</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading && programas.length === 0 ? (
                [1, 2, 3].map(function (i) {
                  return <tr key={i}><td colSpan={7} className="px-6 py-4"><div className="animate-pulse h-10 bg-surface-container rounded-lg" /></td></tr>;
                })
              ) : programas.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant/40 block mb-3">menu_book</span>
                  <p className="text-on-surface-variant font-medium">Nenhum programa encontrado</p>
                  <p className="text-[13px] text-outline mt-1">Crie o primeiro programa de formação.</p>
                </td></tr>
              ) : (
                programas.map(function (p) {
                  return (
                    <tr key={p.id} className="hover:bg-primary/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-on-surface">{p.nome}</span>
                          <span className="text-[12px] text-on-surface-variant/70">{p.codigo || "Sem código"}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{p.categoria || "—"}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{p.carga_horaria || "—"}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{p.periodo || "—"}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{p.total_planos || 0}</td>
                      <td className="px-4 py-4">
                        <span className={"inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + badgeEstado(p.estado)}>
                          {rotuloEstado(p.estado)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={function () { verPrograma(p); }} className="p-[3px] text-on-surface-variant hover:text-success hover:bg-success/10 rounded transition-all" title="Ver">
                            <span className="material-symbols-outlined text-[15px]">visibility</span>
                          </button>
                          <button onClick={function () { abrirEditar(p); }} className="p-[3px] text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-all" title="Editar">
                            <span className="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          {p.estado === "Pendente" && (
                            <>
                              <button onClick={function () { abrirDecisao(p, "Aprovado"); }} className="p-[3px] text-on-surface-variant hover:text-success hover:bg-success/10 rounded transition-all" title="Aprovar">
                                <span className="material-symbols-outlined text-[15px]">check_circle</span>
                              </button>
                              <button onClick={function () { abrirDecisao(p, "Rejeitado"); }} className="p-[3px] text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all" title="Rejeitar">
                                <span className="material-symbols-outlined text-[15px]">cancel</span>
                              </button>
                            </>
                          )}
                          <button onClick={function () { setConfirmDelete({ open: true, id: p.id, nome: p.nome }); }} className="p-[3px] text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all" title="Eliminar">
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
            Exibindo {programas.length} de {paginacao.total} programas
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
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">{editando ? "Editar Programa de Formação" : "Novo Programa de Formação"}</h3>
              <button onClick={function () { setShowModal(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={guardar} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Código</label>
                  <input value={form.codigo} onChange={function (e) { campo("codigo", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Fase</label>
                  <input value={form.fase} onChange={function (e) { campo("fase", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Unidade</label>
                  <input value={form.unidade} onChange={function (e) { campo("unidade", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Emissão</label>
                  <input value={form.emissao} onChange={function (e) { campo("emissao", e.target.value); }} className={inputClass} />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Nome <span className="text-error">*</span></label>
                <input required value={form.nome} onChange={function (e) { campo("nome", e.target.value); }} className={inputClass} />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Objetivo Geral <span className="text-error">*</span></label>
                <textarea required rows={3} value={form.objetivo_geral} onChange={function (e) { campo("objetivo_geral", e.target.value); }} className={inputClass} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Categoria</label>
                  <input list="categorias-programa" value={form.categoria} onChange={function (e) { campo("categoria", e.target.value); }} className={inputClass} />
                  <datalist id="categorias-programa">
                    {CATEGORIAS.map(function (c) { return <option key={c} value={c} />; })}
                  </datalist>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Carga Horária</label>
                  <input value={form.carga_horaria} onChange={function (e) { campo("carga_horaria", e.target.value); }} placeholder="Ex.: 40h" className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Vagas</label>
                  <input value={form.vagas} onChange={function (e) { campo("vagas", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Período</label>
                  <input value={form.periodo} onChange={function (e) { campo("periodo", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Horário</label>
                  <input value={form.horario} onChange={function (e) { campo("horario", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Nota Mínima</label>
                  <input type="number" min="0" max="20" step="0.5" value={form.nota_minima} onChange={function (e) { campo("nota_minima", e.target.value); }} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Local</label>
                  <input value={form.local} onChange={function (e) { campo("local", e.target.value); }} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Equipa</label>
                  <input value={form.equipa} onChange={function (e) { campo("equipa", e.target.value); }} className={inputClass} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Módulos</label>
                  <button type="button" onClick={adicionarModulo} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-primary/30 text-primary text-[12px] font-semibold hover:bg-primary/5">
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    Adicionar módulo
                  </button>
                </div>
                {(form.modulos || []).length === 0 ? (
                  <p className="text-[12px] text-outline">Sem módulos. O programa pode ser aprovado sem módulos definidos.</p>
                ) : (
                  <div className="space-y-2">
                    {(form.modulos || []).map(function (m, i) {
                      return (
                        <div key={i} className="flex flex-col md:flex-row gap-2 items-start md:items-center bg-background/50 border border-outline-variant/20 rounded-lg p-2">
                          <input value={m.nome || ""} onChange={function (e) { modulo(i, "nome", e.target.value); }} placeholder={"Módulo " + (i + 1)} className={inputClass + " md:flex-grow"} />
                          <input value={m.horas || ""} onChange={function (e) { modulo(i, "horas", e.target.value); }} placeholder="Horas" className={inputClass + " md:w-24"} />
                          <button type="button" onClick={function () { removerModulo(i); }} className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg" title="Remover">
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-background/60 border border-outline-variant/20 p-3 flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">info</span>
                <p className="text-[12px] text-on-surface-variant">
                  O programa fica <strong>Pendente</strong> até um gestor aprovar. Só depois pode ter plano de execução.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button type="button" onClick={function () { setShowModal(false); }} className="px-4 py-2 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors">Cancelar</button>
                <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95">
                  <span className="material-symbols-outlined text-[18px]">{saving ? "hourglass_empty" : "save"}</span>
                  {saving ? "A guardar..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showVer && ver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setShowVer(false); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">Detalhes do Programa</h3>
              <button onClick={function () { setShowVer(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-on-surface">{ver.nome}</h2>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <span className={"inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + badgeEstado(ver.estado)}>{rotuloEstado(ver.estado)}</span>
                  {ver.codigo && <span className="text-[12px] text-on-surface-variant">Código: {ver.codigo}</span>}
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-2">Objetivo Geral</h4>
                <p className="text-[13px] text-on-surface whitespace-pre-line">{ver.objetivo_geral}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  ["Fase", ver.fase],
                  ["Unidade", ver.unidade],
                  ["Emissão", ver.emissao],
                  ["Categoria", ver.categoria],
                  ["Carga Horária", ver.carga_horaria],
                  ["Vagas", ver.vagas],
                  ["Período", ver.periodo],
                  ["Horário", ver.horario],
                  ["Local", ver.local],
                  ["Nota Mínima", ver.nota_minima == null ? null : Number(ver.nota_minima) + " / 20"],
                  ["Equipa", ver.equipa],
                ].map(function (pair) {
                  return (
                    <div key={pair[0]} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                      <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">{pair[0]}</p>
                      <p className="text-[13px] font-semibold text-on-surface">{pair[1] || "—"}</p>
                    </div>
                  );
                })}
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-2">Módulos ({(ver.modulos || []).length})</h4>
                {(ver.modulos || []).length === 0 ? (
                  <p className="text-[13px] text-on-surface-variant">Sem módulos.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {ver.modulos.map(function (m, i) {
                      return (
                        <li key={i} className="flex items-center justify-between bg-background/50 rounded-lg px-3 py-2 border border-outline-variant/20 text-[13px]">
                          <span className="font-medium text-on-surface">{m.nome || "Módulo"}</span>
                          <span className="text-on-surface-variant">{m.horas ? m.horas + " h" : ""}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-2">Planos de Execução ({(ver.planos || []).length})</h4>
                {(ver.planos || []).length === 0 ? (
                  <p className="text-[13px] text-on-surface-variant">Ainda não existe plano de execução para este programa.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {ver.planos.map(function (pl) {
                      return (
                        <li key={pl.id} className="flex items-center justify-between bg-background/50 rounded-lg px-3 py-2 border border-outline-variant/20 text-[13px]">
                          <span className="font-medium text-on-surface">{pl.nome}</span>
                          <span className="text-on-surface-variant">{pl.responsavel || "—"} · {pl.estado}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {ver.estado !== "Pendente" && (ver.motivo || ver.decidido_em) && (
                <div className="rounded-lg bg-background/60 border border-outline-variant/20 p-3">
                  <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-1">Decisão</p>
                  <p className="text-[13px] text-on-surface">
                    {ver.estado} {ver.decidido_em ? "em " + new Date(ver.decidido_em).toLocaleString("pt-PT") : ""}
                  </p>
                  {ver.motivo && <p className="text-[12px] text-on-surface-variant mt-1">{ver.motivo}</p>}
                </div>
              )}

              <div className="flex items-center justify-end pt-4 border-t border-outline-variant/20">
                <button onClick={function () { setShowVer(false); }} className="px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg hover:bg-primary/90">Fechar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {decisao.open && decisao.programa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={function () { setDecisao({ open: false, programa: null, estado: "", motivo: "" }); }} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg border border-outline-variant/30">
            <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">{decisao.estado === "Aprovado" ? "Aprovar" : "Rejeitar"} Programa</h3>
              <button onClick={function () { setDecisao({ open: false, programa: null, estado: "", motivo: "" }); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-[13px] text-on-surface-variant">
                Programa: <strong className="text-on-surface">{decisao.programa.nome}</strong>
              </p>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Motivo {decisao.estado === "Rejeitado" && <span className="text-error">*</span>}</label>
                <textarea rows={3} value={decisao.motivo} onChange={function (e) { setDecisao(Object.assign({}, decisao, { motivo: e.target.value })); }} className={inputClass} />
              </div>
              <p className="text-[12px] text-outline">O autor do programa recebe uma notificação com esta decisão.</p>
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button onClick={function () { setDecisao({ open: false, programa: null, estado: "", motivo: "" }); }} className="px-4 py-2 rounded-lg text-[13px] font-semibold text-on-surface-variant hover:bg-black/5">Cancelar</button>
                <button onClick={confirmarDecisao} disabled={savingDecisao || (decisao.estado === "Rejeitado" && !decisao.motivo.trim())} className={"flex items-center gap-2 px-5 py-2.5 text-white text-[13px] font-semibold rounded-lg disabled:opacity-50 " + (decisao.estado === "Aprovado" ? "bg-success hover:bg-success/90" : "bg-error hover:bg-error/90")}>
                  <span className="material-symbols-outlined text-[18px]">{savingDecisao ? "hourglass_empty" : decisao.estado === "Aprovado" ? "check_circle" : "cancel"}</span>
                  {savingDecisao ? "A guardar..." : decisao.estado === "Aprovado" ? "Aprovar" : "Rejeitar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
