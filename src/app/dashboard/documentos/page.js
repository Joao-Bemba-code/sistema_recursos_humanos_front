"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import ModelosDocumentais from "@/components/documentos/ModelosDocumentais";
import EmitidosDocumentais from "@/components/documentos/EmitidosDocumentais";
import ModeloContrato from "@/components/documentos/ModeloContrato";

var PASTAS = [
  { nome: "Identificação e Admissão", icon: "badge", desc: "BI, NIF, INSS, habilitações, registo criminal, CV" },
  { nome: "Contratual", icon: "history_edu", desc: "Contrato, adendas, confidencialidade, funções" },
  { nome: "Assiduidade e Férias", icon: "calendar_month", desc: "Mapas de férias, dispensas, faltas, atestados" },
  { nome: "Processamento Salarial e Fiscal", icon: "payments", desc: "Recibos, comprovativos IRT, mapas INSS" },
  { nome: "Avaliação e Formação", icon: "school", desc: "Avaliações, certificados, registos disciplinares" },
  { nome: "Desvinculação", icon: "logout", desc: "Demissão/aviso prévio, quitação, certificado, INSS" },
];

function StatCard({ label, value, icon, cor, loading, hint, onClick, ativo }) {
  var classe = "bg-surface rounded-xl border p-4 flex items-center gap-4 text-left w-full transition-colors " + (ativo ? "border-primary/30 ring-1 ring-primary/10" : "border-outline-variant/20");
  if (onClick) classe += " hover:bg-surface-container/40 cursor-pointer";
  var conteudo = (
    <>
      <div className={"w-11 h-11 rounded-xl flex items-center justify-center shrink-0 " + (cor || "bg-primary/10 text-primary")}>
        <span className="material-symbols-outlined text-[22px]">{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant/60">{label}</p>
        <p className="text-2xl font-bold text-on-surface mt-0.5">{loading ? "—" : value}</p>
        {hint ? <p className="text-[10px] text-on-surface-variant/50 mt-0.5">{hint}</p> : null}
      </div>
    </>
  );
  if (onClick) return <button type="button" onClick={onClick} className={classe}>{conteudo}</button>;
  return <div className={classe}>{conteudo}</div>;
}

export default function GestaoDocumentalPage() {
  var router = useRouter();
  var toast = useToast();
  var [loading, setLoading] = useState(true);
  var [dados, setDados] = useState({
    totais: { colaboradores: 0, documentos: 0, expirados: 0, a_expirar: 0, por_conferir: 0, a_corrigir: 0 },
    alertas: [],
    colaboradores: [],
  });
  var [filtro, setFiltro] = useState("");
  var [filtroDebounced, setFiltroDebounced] = useState("");
  var [filtroAlerta, setFiltroAlerta] = useState("todos");
  var [vista, setVista] = useState("colaboradores");
  var [pagina, setPagina] = useState(1);
  var [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, limit: 20, total_paginas: 1 });

  useEffect(function () {
    var t = setTimeout(function () { setFiltroDebounced(filtro); }, 350);
    return function () { clearTimeout(t); };
  }, [filtro]);

  var carregar = useCallback(async function (page, search, filtroEstado) {
    var p = page || 1;
    var s = search !== undefined ? search : "";
    var f = filtroEstado !== undefined ? filtroEstado : "todos";
    setLoading(true);
    try {
      var qs = "?page=" + encodeURIComponent(p) + "&limit=20&search=" + encodeURIComponent(s || "") + "&filtro=" + encodeURIComponent(f || "todos");
      var r = await api.get("/api/documentos/resumo" + qs);
      var d = (r && r.dados) || {};
      setDados({
        totais: d.totais || { colaboradores: 0, documentos: 0, expirados: 0, a_expirar: 0, por_conferir: 0, a_corrigir: 0 },
        alertas: Array.isArray(d.alertas) ? d.alertas : [],
        colaboradores: Array.isArray(d.colaboradores) ? d.colaboradores : [],
      });
      var pag = d.paginacao || { total: (Array.isArray(d.colaboradores) ? d.colaboradores.length : ((d.totais && d.totais.colaboradores) || 0)), pagina: p, limit: 20, total_paginas: 1 };
      setPaginacao(pag);
      setPagina(pag.pagina || p);
    } catch (e) {
      toast.addToast("error", e.message || "Erro ao carregar gestão documental");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(function () {
    // O carregamento fica num timer para nao mudar estado durante a renderizacao.
    var t = setTimeout(function () { carregar(1, filtroDebounced, filtroAlerta); }, 0);
    return function () { clearTimeout(t); };
  }, [filtroDebounced, filtroAlerta, carregar]);

  var totais = dados.totais || {};
  var alertasTodos = Array.isArray(dados.alertas) ? dados.alertas : [];
  var alertas = alertasTodos.filter(function (a) {
    if (filtroAlerta === "expirado") return a.tipo === "expirado";
    if (filtroAlerta === "a_expirar") return a.tipo === "a_expirar";
    return true;
  });
  var colaboradores = Array.isArray(dados.colaboradores) ? dados.colaboradores : [];
  var totalColaboradoresLista = colaboradores.length;
  if (paginacao && typeof paginacao.total === "number") {
    totalColaboradoresLista = paginacao.total;
  } else if (totais && typeof totais.colaboradores === "number") {
    totalColaboradoresLista = totais.colaboradores;
  }
  if (totalColaboradoresLista === 0 && colaboradores.length > 0) {
    totalColaboradoresLista = colaboradores.length;
  }

  var abrirColaborador = function (id) {
    if (!id) return;
    router.push("/dashboard/colaboradores?abrir=" + encodeURIComponent(id) + "&tab=documentos");
  };

  var mudarFiltro = function (k) {
    setFiltroAlerta(k);
    setPagina(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Gestão Documental"
        subtitulo="Controlo central dos documentos dos colaboradores: pastas, validade, banco de modelos reutilizáveis e documentos emitidos."
        breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Gestão Documental" }]}
        acoes={
          <div className="flex items-center gap-2">
            <button onClick={function () { carregar(pagina, filtroDebounced, filtroAlerta); }} className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface border border-outline-variant/40 text-on-surface text-[13px] font-semibold rounded-lg hover:bg-surface-container transition-all">
              <span className={"material-symbols-outlined text-[18px] " + (loading ? "animate-spin" : "")}>refresh</span>
              Atualizar
            </button>
            <button onClick={function () { router.push("/dashboard/colaboradores"); }} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all">
              <span className="material-symbols-outlined text-[18px]">group</span>
              Colaboradores
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="Colaboradores" value={totais.colaboradores || 0} icon="groups" cor="bg-primary/10 text-primary" loading={loading} onClick={function () { setVista("colaboradores"); setFiltroAlerta("todos"); setPagina(1); }} ativo={vista === "colaboradores" && filtroAlerta === "todos"} />
        <StatCard label="Documentos" value={totais.documentos || 0} icon="description" cor="bg-slate-100 text-slate-600" loading={loading} onClick={function () { setVista("colaboradores"); setFiltroAlerta("todos"); setPagina(1); }} ativo={false} />
        <StatCard label="Expirados" value={totais.expirados || 0} icon="error" cor="bg-red-50 text-red-600" loading={loading} hint="Validade ultrapassada" onClick={function () { setVista("alertas"); setFiltroAlerta("expirado"); }} ativo={vista === "alertas" && filtroAlerta === "expirado"} />
        <StatCard label="A expirar (30d)" value={totais.a_expirar || 0} icon="schedule" cor="bg-amber-50 text-amber-600" loading={loading} hint="Renovar em breve" onClick={function () { setVista("alertas"); setFiltroAlerta("a_expirar"); }} ativo={vista === "alertas" && filtroAlerta === "a_expirar"} />
        <StatCard label="Por conferir" value={totais.por_conferir || 0} icon="pending" cor="bg-amber-50 text-amber-600" loading={loading} hint="A aguardar validação" onClick={function () { setVista("colaboradores"); setFiltroAlerta("pendentes"); setPagina(1); }} ativo={vista === "colaboradores" && filtroAlerta === "pendentes"} />
        <StatCard label="A corrigir" value={totais.a_corrigir || 0} icon="rule" cor="bg-red-50 text-red-600" loading={loading} hint="RH pediu correção" onClick={function () { setVista("colaboradores"); setFiltroAlerta("pendentes"); setPagina(1); }} ativo={false} />
      </div>

      <div className="bg-surface rounded-xl border border-outline-variant/20 p-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-start gap-4 justify-between">
            <div>
              <h3 className="text-[14px] font-bold text-on-surface">Gestão de documentos</h3>
              <p className="text-[12px] text-on-surface-variant/60 mt-0.5">Escolha a vista e filtre para encontrar rapidamente o que precisa tratar.</p>
              <div className="mt-3 inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface-container/60 p-1 border border-outline-variant/10">
                {[
                  { k: "colaboradores", label: "Por colaborador", icon: "groups", count: totalColaboradoresLista },
                  { k: "alertas", label: "Alertas de validade", icon: "notification_important", count: alertasTodos.length },
                  { k: "estrutura", label: "Pastas padrão", icon: "folder_open", count: PASTAS.length },
                  { k: "modelos", label: "Banco de modelos", icon: "description" },
                  { k: "contrato", label: "Modelo de contrato", icon: "history_edu" },
                  { k: "emitidos", label: "Emitidos", icon: "task_alt" },
                ].map(function (v) {
                  var ativo = vista === v.k;
                  return (
                    <button key={v.k} onClick={function () { setVista(v.k); }}
                      className={"inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-[12px] font-semibold transition-colors " + (ativo ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface")}>
                      <span className="material-symbols-outlined text-[16px]">{v.icon}</span>
                      {v.label}
                      {v.count !== undefined && v.count !== null && (
                        <span className={"ml-0.5 text-[10px] px-1.5 py-0.5 rounded-full " + (ativo ? "bg-primary/10 text-primary" : "bg-surface text-on-surface-variant/60")}>{v.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {(vista === "colaboradores" || vista === "alertas") && [
                { k: "todos", label: "Todos" },
                { k: "expirado", label: "Expirados" },
                { k: "a_expirar", label: "A expirar" },
                { k: "pendentes", label: "Pendentes" },
              ].map(function (f) {
                var ativo = filtroAlerta === f.k;
                return (
                  <button key={f.k} onClick={function () { mudarFiltro(f.k); }}
                    className={"px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors " + (ativo ? "bg-primary text-white border-primary" : "bg-background text-on-surface-variant border-outline-variant/30 hover:bg-surface-container")}>
                    {f.label}
                  </button>
                );
              })}
              {vista === "colaboradores" && (
                <div className="relative">
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant/50 absolute left-3 top-1/2 -translate-y-1/2">search</span>
                  <input value={filtro} onChange={function (e) { setFiltro(e.target.value); setPagina(1); }} placeholder="Pesquisar colaborador ou nº..."
                    className="pl-9 pr-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] min-w-[260px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {vista === "alertas" && (
        <div className="bg-surface rounded-xl border border-outline-variant/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/10 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold text-on-surface">Alertas de validade</h3>
              <p className="text-[12px] text-on-surface-variant/60">Documentos expirados ou a expirar nos próximos 30 dias.</p>
            </div>
            <Badge variant={alertas.length ? "warning" : "secondary"}>{alertas.length}</Badge>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3, 4].map(function (i) { return <div key={i} className="h-14 rounded-lg bg-surface-container animate-pulse" />; })}
            </div>
          ) : alertas.length === 0 ? (
            <div className="p-6">
              <EmptyState icon="verified" title="Sem alertas de validade" description="Não há documentos expirados ou a expirar para este filtro. Defina datas de validade (BI, visto, exame médico, contrato a termo) para os alertas aparecerem." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="bg-surface-container/40 text-left">
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Colaborador</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Documento</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Validade</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Estado</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {alertas.map(function (a, idx) {
                    return (
                      <tr key={idx} className="hover:bg-primary/[0.02] transition-colors">
                        <td className="px-5 py-3 font-medium text-on-surface">{a.colaborador_nome || "—"}</td>
                        <td className="px-5 py-3 text-on-surface-variant">{a.documento || "—"}</td>
                        <td className="px-5 py-3 text-on-surface-variant">{a.data_validade || "—"}</td>
                        <td className="px-5 py-3">
                          <Badge variant={a.tipo === "expirado" ? "destructive" : "warning"}>
                            {a.tipo === "expirado" ? "Expirado" : (a.dias !== null && a.dias !== undefined ? "A expirar (" + a.dias + "d)" : "A expirar")}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={function () { abrirColaborador(a.colaborador_id); }} className="inline-flex items-center gap-1 text-primary font-semibold hover:underline">
                            <span className="material-symbols-outlined text-[16px]">folder_open</span>
                            Abrir ficha
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {vista === "estrutura" && (
        <div className="bg-surface rounded-xl border border-outline-variant/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/10">
            <h3 className="text-[15px] font-bold text-on-surface">Pastas padrão</h3>
            <p className="text-[12px] text-on-surface-variant/60">Estrutura usada na ficha de cada colaborador.</p>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {PASTAS.map(function (p) {
              return (
                <div key={p.nome} className="flex items-start gap-3 rounded-xl border border-outline-variant/15 bg-background/30 px-4 py-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">{p.icon}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-on-surface">{p.nome}</p>
                    <p className="text-[11px] text-on-surface-variant/65 leading-relaxed mt-0.5">{p.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-5 pb-5">
            <div className="rounded-lg border border-outline-variant/15 bg-surface-container/30 px-3 py-2.5">
              <p className="text-[11px] text-on-surface-variant/80"><strong className="text-on-surface">Dica:</strong> defina a data de validade (BI, passaporte, visto, carta de condução, exame médico, contrato a termo) para os alertas aparecerem automaticamente.</p>
            </div>
          </div>
        </div>
      )}

      {vista === "modelos" && <ModelosDocumentais toast={toast} />}

      {vista === "contrato" && <ModeloContrato toast={toast} />}

      {vista === "emitidos" && <EmitidosDocumentais toast={toast} />}

      {vista === "colaboradores" && (
        <div className="bg-surface rounded-xl border border-outline-variant/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/10 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold text-on-surface">Documentos por colaborador</h3>
              <p className="text-[12px] text-on-surface-variant/60">Abra a ficha do colaborador para carregar, validar, corrigir ou renovar documentos.</p>
            </div>
            <span className="text-[12px] font-semibold text-on-surface-variant/60">{totalColaboradoresLista} colaborador(es)</span>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3, 4, 5].map(function (i) { return <div key={i} className="h-12 rounded-lg bg-surface-container animate-pulse" />; })}
            </div>
          ) : colaboradores.length === 0 ? (
            <div className="p-6">
              <EmptyState icon="folder_off" title="Nenhum colaborador encontrado" description="Ajuste os filtros ou a pesquisa. Se o filtro for 'Expirados/A expirar/Pendentes', só aparecem colaboradores com essa situação." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="bg-surface-container/40 text-left">
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Colaborador</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Nº</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Total</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Validados</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Por conferir</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">A corrigir</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Expirados</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70">A expirar</th>
                    <th className="px-5 py-3 font-semibold text-on-surface-variant/70 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {colaboradores.map(function (item) {
                    var c = item.colaborador || {};
                    return (
                      <tr key={c.id || c.nome_completo} className="hover:bg-primary/[0.02] transition-colors">
                        <td className="px-5 py-3">
                          <p className="font-medium text-on-surface">{c.nome_completo || "—"}</p>
                          <p className="text-[11px] text-on-surface-variant/60">{c.estado || "—"}</p>
                          {Array.isArray(item.pendencias) && item.pendencias.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {item.pendencias.map(function (p, pidx) {
                                var estilo = "bg-surface-container text-on-surface-variant";
                                if (p.tipo === "expirado" || p.tipo === "a_corrigir") estilo = "bg-red-50 text-red-700";
                                if (p.tipo === "a_expirar" || p.tipo === "por_conferir") estilo = "bg-amber-50 text-amber-700";
                                return <span key={pidx} className={"inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium " + estilo}>{p.nome}</span>;
                              })}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-on-surface-variant">{c.numero_colaborador || "—"}</td>
                        <td className="px-5 py-3 text-on-surface-variant">{item.total || 0}</td>
                        <td className="px-5 py-3"><span className="text-green-700 font-medium">{item.validados || 0}</span></td>
                        <td className="px-5 py-3"><span className={(item.por_conferir || 0) > 0 ? "text-amber-700 font-semibold" : "text-on-surface-variant/60"}>{item.por_conferir || 0}</span></td>
                        <td className="px-5 py-3"><span className={(item.a_corrigir || 0) > 0 ? "text-red-700 font-semibold" : "text-on-surface-variant/60"}>{item.a_corrigir || 0}</span></td>
                        <td className="px-5 py-3"><span className={(item.expirados || 0) > 0 ? "text-red-700 font-semibold" : "text-on-surface-variant/60"}>{item.expirados || 0}</span></td>
                        <td className="px-5 py-3"><span className={(item.a_expirar || 0) > 0 ? "text-amber-700 font-semibold" : "text-on-surface-variant/60"}>{item.a_expirar || 0}</span></td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={function () { abrirColaborador(c.id); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/5 text-primary text-[12px] font-semibold hover:bg-primary/10 transition-colors">
                            <span className="material-symbols-outlined text-[16px]">folder_open</span>
                            Abrir ficha
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (paginacao.total_paginas || 1) > 1 && (
            <div className="px-5 py-4 border-t border-outline-variant/10 flex items-center justify-between gap-3">
              <p className="text-[12px] text-on-surface-variant/70">
                Página {paginacao.pagina || 1} de {paginacao.total_paginas || 1}
              </p>
              <div className="flex items-center gap-2">
                <button
                  disabled={(paginacao.pagina || 1) <= 1}
                  onClick={function () { carregar((paginacao.pagina || 1) - 1, filtroDebounced, filtroAlerta); }}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant/30 text-[12px] font-semibold disabled:opacity-40 hover:bg-surface-container"
                >
                  Anterior
                </button>
                <button
                  disabled={(paginacao.pagina || 1) >= (paginacao.total_paginas || 1)}
                  onClick={function () { carregar((paginacao.pagina || 1) + 1, filtroDebounced, filtroAlerta); }}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant/30 text-[12px] font-semibold disabled:opacity-40 hover:bg-surface-container"
                >
                  Seguinte
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
