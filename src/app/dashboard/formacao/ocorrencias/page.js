"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import helpers from "@/lib/helpers";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import AbasFormacao from "@/components/formacao/AbasFormacao";

var TIPOS = [
  { value: "Falta", label: "Falta" },
  { value: "Atraso", label: "Atraso" },
  { value: "Desistencia", label: "Desistência" },
  { value: "Incidente", label: "Incidente" },
  { value: "Elogio", label: "Elogio" },
  { value: "Outro", label: "Outro" },
];

var GRAVIDADES = [
  { value: "Baixa", label: "Baixa" },
  { value: "Media", label: "Média" },
  { value: "Alta", label: "Alta" },
];

var ESTADOS = [
  { value: "Aberta", label: "Aberta" },
  { value: "Em_Analise", label: "Em Análise" },
  { value: "Resolvida", label: "Resolvida" },
  { value: "Arquivada", label: "Arquivada" },
];

function rotulo(lista, valor) {
  var encontrado = lista.filter(function (e) { return e.value === valor; })[0];
  return encontrado ? encontrado.label : valor || "—";
}

function badgeEstado(estado) {
  if (estado === "Resolvida") return "badge-success";
  if (estado === "Em_Analise") return "badge-info";
  if (estado === "Arquivada") return "badge-secondary";
  return "badge-warning";
}

function badgeGravidade(gravidade) {
  if (gravidade === "Alta") return "badge-danger";
  if (gravidade === "Baixa") return "badge-secondary";
  return "badge-warning";
}

var FORM_VAZIO = {
  programa_id: "",
  plano_id: "",
  curso_id: "",
  colaborador_id: "",
  tipo: "Outro",
  gravidade: "Media",
  data_ocorrencia: "",
  descricao: "",
  medidas: "",
  estado: "Aberta",
};

export default function OcorrenciasFormacaoPage() {
  var [ocorrencias, setOcorrencias] = useState([]);
  var [loading, setLoading] = useState(true);
  var [search, setSearch] = useState("");
  var [filtroTipo, setFiltroTipo] = useState("");
  var [filtroGravidade, setFiltroGravidade] = useState("");
  var [filtroEstado, setFiltroEstado] = useState("");
  var [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });

  var [programas, setProgramas] = useState([]);
  var [planos, setPlanos] = useState([]);
  var [cursos, setCursos] = useState([]);
  var [colaboradores, setColaboradores] = useState([]);

  var [showModal, setShowModal] = useState(false);
  var [editando, setEditando] = useState(null);
  var [form, setForm] = useState({ ...FORM_VAZIO });
  var [saving, setSaving] = useState(false);

  var [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  var [msg, setMsg] = useState(null);

  var carregar = async function (page) {
    page = page || 1;
    setLoading(true);
    try {
      var url = "/api/formacao/ocorrencias?page=" + page + "&limit=15";
      if (search) url += "&search=" + encodeURIComponent(search);
      if (filtroTipo) url += "&tipo=" + filtroTipo;
      if (filtroGravidade) url += "&gravidade=" + filtroGravidade;
      if (filtroEstado) url += "&estado=" + filtroEstado;
      var data = await api.get(url);
      setOcorrencias(data.dados || []);
      setPaginacao(data.paginacao || { total: 0, pagina: 1, total_paginas: 1 });
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setLoading(false);
    }
  };

  var carregarAuxiliares = async function () {
    var resultados = await Promise.all([
      api.get("/api/formacao/programas?limit=100").catch(function () { return { dados: [] }; }),
      api.get("/api/formacao/planos?limit=100").catch(function () { return { dados: [] }; }),
      api.get("/api/formacao/cursos?limit=200").catch(function () { return { dados: [] }; }),
      api.get("/api/colaboradores?limit=300").catch(function () { return { dados: [] }; }),
    ]);
    setProgramas(resultados[0].dados || []);
    setPlanos(resultados[1].dados || []);
    setCursos(resultados[2].dados || []);
    setColaboradores(resultados[3].dados || []);
  };

  useEffect(function () {
    var timer = setTimeout(function () { carregarAuxiliares(); }, 0);
    return function () { clearTimeout(timer); };
  }, []);

  useEffect(function () {
    var timer = setTimeout(function () { carregar(1); }, search ? 400 : 0);
    return function () { clearTimeout(timer); };
  }, [search, filtroTipo, filtroGravidade, filtroEstado]);

  var abrirNova = function () {
    setEditando(null);
    setForm({ ...FORM_VAZIO, data_ocorrencia: new Date().toISOString().substring(0, 10) });
    setShowModal(true);
    setMsg(null);
  };

  var abrirEditar = function (o) {
    setEditando(o);
    setForm({
      programa_id: o.programa_id || "",
      plano_id: o.plano_id || "",
      curso_id: o.curso_id || "",
      colaborador_id: o.colaborador_id || "",
      tipo: o.tipo || "Outro",
      gravidade: o.gravidade || "Media",
      data_ocorrencia: o.data_ocorrencia ? String(o.data_ocorrencia).substring(0, 10) : "",
      descricao: o.descricao || "",
      medidas: o.medidas || "",
      estado: o.estado || "Aberta",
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
        await api.put("/api/formacao/ocorrencias/" + editando.id, form);
      } else {
        await api.post("/api/formacao/ocorrencias", form);
      }
      setShowModal(false);
      setMsg({ tipo: "sucesso", texto: editando ? "Ocorrência actualizada" : "Ocorrência registada" });
      carregar(paginacao.pagina);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    } finally {
      setSaving(false);
    }
  };

  var eliminar = async function () {
    try {
      await api.delete("/api/formacao/ocorrencias/" + confirmDelete.id);
      setConfirmDelete({ open: false, id: null });
      setMsg({ tipo: "sucesso", texto: "Ocorrência eliminada" });
      carregar(1);
    } catch (err) {
      setMsg({ tipo: "erro", texto: err.message });
    }
  };

  var campo = function (nome, valor) {
    setForm(function (prev) {
      var novo = Object.assign({}, prev, { [nome]: valor });
      // O plano depende do programa escolhido.
      if (nome === "programa_id") novo.plano_id = "";
      return novo;
    });
  };

  var planosDoPrograma = form.programa_id
    ? planos.filter(function (pl) { return pl.programa_id === form.programa_id; })
    : planos;

  var inputClass = "w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20";

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmDelete.open}
        titulo="Eliminar Ocorrência"
        mensagem="Tem certeza que deseja eliminar esta ocorrência de formação?"
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={eliminar}
        onCancel={function () { setConfirmDelete({ open: false, id: null }); }}
      />

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <nav className="flex items-center gap-2 text-[12px] text-on-surface-variant/60 font-medium uppercase tracking-wide">
            <span>Formação e Desenvolvimento</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary/70">Ocorrência</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">Ocorrências de Formação</h1>
          <p className="text-[13px] text-on-surface-variant">Último passo: faltas, desistências, incidentes e elogios registados na formação.</p>
        </div>
        <button onClick={abrirNova} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95">
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          Nova Ocorrência
        </button>
      </section>

      <AbasFormacao ativa="ocorrencias" />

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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Buscar</label>
            <input value={search} onChange={function (e) { setSearch(e.target.value); }} placeholder="Descrição ou medidas..." className={inputClass} />
          </div>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Tipo</label>
            <select value={filtroTipo} onChange={function (e) { setFiltroTipo(e.target.value); }} className={inputClass}>
              <option value="">Todos</option>
              {TIPOS.map(function (t) { return <option key={t.value} value={t.value}>{t.label}</option>; })}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Gravidade</label>
            <select value={filtroGravidade} onChange={function (e) { setFiltroGravidade(e.target.value); }} className={inputClass}>
              <option value="">Todas</option>
              {GRAVIDADES.map(function (g) { return <option key={g.value} value={g.value}>{g.label}</option>; })}
            </select>
          </div>
          <div className="space-y-2">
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
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Data</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Tipo</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Colaborador</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Formação</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Descrição</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Gravidade</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading && ocorrencias.length === 0 ? (
                [1, 2, 3].map(function (i) {
                  return <tr key={i}><td colSpan={8} className="px-6 py-4"><div className="animate-pulse h-10 bg-surface-container rounded-lg" /></td></tr>;
                })
              ) : ocorrencias.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-12 text-center">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant/40 block mb-3">report</span>
                  <p className="text-on-surface-variant font-medium">Nenhuma ocorrência registada</p>
                  <p className="text-[13px] text-outline mt-1">Registe faltas, desistências ou elogios da formação.</p>
                </td></tr>
              ) : (
                ocorrencias.map(function (o) {
                  var formacao = o.programa ? o.programa.nome : o.plano ? o.plano.nome : o.curso ? o.curso.nome : "—";
                  return (
                    <tr key={o.id} className="hover:bg-primary/[0.02] transition-colors">
                      <td className="px-6 py-4 text-[13px] text-on-surface-variant">{o.data_ocorrencia ? helpers.formatDate(o.data_ocorrencia) : "—"}</td>
                      <td className="px-4 py-4 text-[13px] font-semibold text-on-surface">{rotulo(TIPOS, o.tipo)}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{o.colaborador ? o.colaborador.nome_completo : "—"}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant">{formacao}</td>
                      <td className="px-4 py-4 text-[13px] text-on-surface-variant max-w-[280px]">
                        <span className="line-clamp-2">{o.descricao}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={"inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + badgeGravidade(o.gravidade)}>
                          {rotulo(GRAVIDADES, o.gravidade)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={"inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider " + badgeEstado(o.estado)}>
                          {rotulo(ESTADOS, o.estado)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={function () { abrirEditar(o); }} className="p-[3px] text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-all" title="Editar">
                            <span className="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          <button onClick={function () { setConfirmDelete({ open: true, id: o.id }); }} className="p-[3px] text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all" title="Eliminar">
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
            Exibindo {ocorrencias.length} de {paginacao.total} ocorrências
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
              <h3 className="text-lg font-bold text-on-surface tracking-tight">{editando ? "Editar Ocorrência" : "Nova Ocorrência de Formação"}</h3>
              <button onClick={function () { setShowModal(false); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={guardar} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Programa</label>
                  <select value={form.programa_id} onChange={function (e) { campo("programa_id", e.target.value); }} className={inputClass}>
                    <option value="">Sem programa</option>
                    {programas.map(function (p) { return <option key={p.id} value={p.id}>{p.nome}</option>; })}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Plano de Execução</label>
                  <select value={form.plano_id} onChange={function (e) { campo("plano_id", e.target.value); }} className={inputClass}>
                    <option value="">Sem plano</option>
                    {planosDoPrograma.map(function (pl) { return <option key={pl.id} value={pl.id}>{pl.nome}</option>; })}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Curso</label>
                  <select value={form.curso_id} onChange={function (e) { campo("curso_id", e.target.value); }} className={inputClass}>
                    <option value="">Sem curso</option>
                    {cursos.map(function (c) { return <option key={c.id} value={c.id}>{c.nome}</option>; })}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Colaborador</label>
                  <select value={form.colaborador_id} onChange={function (e) { campo("colaborador_id", e.target.value); }} className={inputClass}>
                    <option value="">Sem colaborador</option>
                    {colaboradores.map(function (c) { return <option key={c.id} value={c.id}>{c.nome_completo}</option>; })}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Tipo</label>
                  <select value={form.tipo} onChange={function (e) { campo("tipo", e.target.value); }} className={inputClass}>
                    {TIPOS.map(function (t) { return <option key={t.value} value={t.value}>{t.label}</option>; })}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Gravidade</label>
                  <select value={form.gravidade} onChange={function (e) { campo("gravidade", e.target.value); }} className={inputClass}>
                    {GRAVIDADES.map(function (g) { return <option key={g.value} value={g.value}>{g.label}</option>; })}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Data da Ocorrência</label>
                  <input type="date" value={form.data_ocorrencia} onChange={function (e) { campo("data_ocorrencia", e.target.value); }} className={inputClass} />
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
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Descrição <span className="text-error">*</span></label>
                <textarea required rows={3} value={form.descricao} onChange={function (e) { campo("descricao", e.target.value); }} className={inputClass} />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase">Medidas Tomadas</label>
                <textarea rows={2} value={form.medidas} onChange={function (e) { campo("medidas", e.target.value); }} className={inputClass} />
              </div>

              <div className="rounded-lg bg-background/60 border border-outline-variant/20 p-3 flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">notifications</span>
                <p className="text-[12px] text-on-surface-variant">
                  Se escolher um colaborador com conta, ele recebe um aviso imediato no sino de notificações.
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
    </div>
  );
}
