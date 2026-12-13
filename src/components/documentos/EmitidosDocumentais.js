"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";

var formatarData = function (valor) {
  if (!valor) return "—";
  var d = new Date(valor);
  if (isNaN(d.getTime())) return String(valor).slice(0, 10);
  var p = function (n) { return String(n).padStart(2, "0"); };
  return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
};

export default function EmitidosDocumentais({ toast }) {
  var [dados, setDados] = useState([]);
  var [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, limite: 20, total_paginas: 1 });
  var [loading, setLoading] = useState(true);
  var [pesquisa, setPesquisa] = useState("");
  var [pesquisaDebounced, setPesquisaDebounced] = useState("");
  var [estado, setEstado] = useState("");
  var [anular, setAnular] = useState(null);
  var [motivo, setMotivo] = useState("");
  var [aProcessar, setAProcessar] = useState("");
  var [pagina, setPagina] = useState(1);

  useEffect(function () {
    var t = setTimeout(function () { setPesquisaDebounced(pesquisa); }, 350);
    return function () { clearTimeout(t); };
  }, [pesquisa]);

  var carregar = useCallback(async function (p) {
    var pag = p || 1;
    setLoading(true);
    try {
      var qs = "?page=" + pag + "&limit=20&search=" + encodeURIComponent(pesquisaDebounced);
      if (estado) qs += "&estado=" + encodeURIComponent(estado);
      var r = await api.get("/api/documentos/emitidos" + qs);
      setDados(Array.isArray(r.dados) ? r.dados : []);
      if (r.paginacao) setPaginacao(r.paginacao);
      setPagina(pag);
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao carregar os emitidos");
    } finally {
      setLoading(false);
    }
  }, [pesquisaDebounced, estado, toast]);

  useEffect(function () {
    var t = setTimeout(function () { carregar(1); }, 0);
    return function () { clearTimeout(t); };
  }, [carregar]);

  var abrir = async function (item) {
    setAProcessar(item.id);
    try {
      var blob = await api.getBlob("/api/documentos/emitidos/" + item.id + "/ficheiro", "Erro ao abrir o documento");
      var url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(function () { window.URL.revokeObjectURL(url); }, 60000);
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao abrir o documento");
    } finally {
      setAProcessar("");
    }
  };

  var descarregar = async function (item) {
    setAProcessar(item.id);
    try {
      await api.downloadFile(
        "/api/documentos/emitidos/" + item.id + "/ficheiro",
        String(item.referencia || "documento").replace(/[^A-Za-z0-9._-]/g, "-") + ".html",
        "Erro ao descarregar o documento"
      );
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao descarregar o documento");
    } finally {
      setAProcessar("");
    }
  };

  var confirmarAnulacao = async function () {
    if (!anular) return;
    if (!motivo.trim()) { if (toast) toast.addToast("error", "Indique o motivo da anulação"); return; }
    setAProcessar(anular.id);
    try {
      var r = await api.post("/api/documentos/emitidos/" + anular.id + "/anular", { motivo: motivo });
      if (toast) toast.addToast("success", r.mensagem || "Documento anulado");
      setAnular(null);
      setMotivo("");
      await carregar(pagina);
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao anular o documento");
    } finally {
      setAProcessar("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-xl border border-outline-variant/20 p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">task_alt</span>
              Documentos emitidos
            </h3>
            <p className="text-[12px] text-on-surface-variant/60 mt-0.5">Histórico de todos os documentos gerados a partir dos modelos. Cada emissão tem referência sequencial e código de verificação.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[240px]">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant/50 absolute left-3 top-1/2 -translate-y-1/2">search</span>
              <input value={pesquisa} onChange={function (e) { setPesquisa(e.target.value); }} placeholder="Pesquisar referência, modelo ou colaborador..." className="w-full pl-9 pr-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <select value={estado} onChange={function (e) { setEstado(e.target.value); }} className="px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px]">
              <option value="">Todos os estados</option>
              <option value="emitido">Emitidos</option>
              <option value="anulado">Anulados</option>
            </select>
            <button type="button" onClick={function () { carregar(pagina); }} className="p-2.5 rounded-lg border border-outline-variant/40 text-on-surface-variant hover:bg-surface-container" title="Atualizar">
              <span className={"material-symbols-outlined text-[18px] " + (loading ? "animate-spin" : "")}>refresh</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-xl border border-outline-variant/20 overflow-hidden">
        <div className="px-5 py-3 border-b border-outline-variant/10 flex items-center justify-between">
          <p className="text-[12px] font-semibold text-on-surface-variant/70">{paginacao.total || 0} documento(s) emitido(s)</p>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4, 5].map(function (i) { return <div key={i} className="h-12 rounded-lg bg-surface-container animate-pulse" />; })}
          </div>
        ) : dados.length === 0 ? (
          <EmptyState icon="draft" title="Sem documentos emitidos" description="Quando emitir um documento a partir do banco de modelos, ele aparece aqui e fica também anexado à ficha do colaborador." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-surface-container/40 text-left">
                  <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Referência</th>
                  <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Modelo</th>
                  <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Colaborador</th>
                  <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Emitido em</th>
                  <th className="px-5 py-3 font-semibold text-on-surface-variant/70">Estado</th>
                  <th className="px-5 py-3 font-semibold text-on-surface-variant/70 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {dados.map(function (item) {
                  var anulado = item.estado === "anulado";
                  return (
                    <tr key={item.id} className="hover:bg-primary/[0.02] transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-on-surface font-mono text-[12px]">{item.referencia}</p>
                        {item.hash_verificacao && <p className="text-[10px] text-on-surface-variant/50 font-mono mt-0.5">{item.hash_verificacao}</p>}
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-on-surface">{item.template_nome || "—"}</p>
                        <p className="text-[10px] text-on-surface-variant/50">{item.template_codigo || ""}</p>
                      </td>
                      <td className="px-5 py-3 text-on-surface-variant">{item.colaborador_nome || "—"}</td>
                      <td className="px-5 py-3 text-on-surface-variant whitespace-nowrap">{formatarData(item.emitido_em)}</td>
                      <td className="px-5 py-3">
                        <Badge variant={anulado ? "destructive" : "success"}>{anulado ? "Anulado" : "Emitido"}</Badge>
                        {anulado && item.motivo_anulacao && (
                          <p className="text-[10px] text-on-surface-variant/50 mt-1 max-w-[220px] line-clamp-2">{item.motivo_anulacao}</p>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={function () { abrir(item); }} disabled={aProcessar === item.id} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/5 text-primary text-[11px] font-bold hover:bg-primary/10 disabled:opacity-50" title="Abrir documento">
                            <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                            Abrir
                          </button>
                          <button type="button" onClick={function () { descarregar(item); }} disabled={aProcessar === item.id} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container disabled:opacity-50" title="Descarregar">
                            <span className="material-symbols-outlined text-[16px]">download</span>
                          </button>
                          {!anulado && (
                            <button type="button" onClick={function () { setAnular(item); setMotivo(""); }} disabled={aProcessar === item.id} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-red-50 hover:text-red-600 disabled:opacity-50" title="Anular documento">
                              <span className="material-symbols-outlined text-[16px]">block</span>
                            </button>
                          )}
                        </div>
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
            <p className="text-[12px] text-on-surface-variant/70">Página {paginacao.pagina || 1} de {paginacao.total_paginas || 1}</p>
            <div className="flex items-center gap-2">
              <button disabled={(paginacao.pagina || 1) <= 1} onClick={function () { carregar((paginacao.pagina || 1) - 1); }} className="px-3 py-1.5 rounded-lg border border-outline-variant/30 text-[12px] font-semibold disabled:opacity-40 hover:bg-surface-container">Anterior</button>
              <button disabled={(paginacao.pagina || 1) >= (paginacao.total_paginas || 1)} onClick={function () { carregar((paginacao.pagina || 1) + 1); }} className="px-3 py-1.5 rounded-lg border border-outline-variant/30 text-[12px] font-semibold disabled:opacity-40 hover:bg-surface-container">Seguinte</button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!anular}
        onClose={function () { setAnular(null); }}
        title="Anular documento"
        size="sm"
        footer={
          <>
            <button type="button" onClick={function () { setAnular(null); }} className="px-4 py-2 rounded-lg border border-outline-variant/40 text-[13px] font-semibold text-on-surface-variant hover:bg-surface-container">Cancelar</button>
            <button type="button" onClick={confirmarAnulacao} disabled={aProcessar === (anular && anular.id)} className="px-4 py-2 rounded-lg bg-error text-white text-[13px] font-semibold hover:bg-error/90 disabled:opacity-60">Anular documento</button>
          </>
        }
      >
        <p className="text-[13px] text-on-surface-variant/80">
          Vai anular o documento <strong className="text-on-surface font-mono">{anular && anular.referencia}</strong>. O anexo será retirado da ficha do colaborador e o documento ficará marcado como anulado no histórico (não é apagado).
        </p>
        <label className="text-[11px] font-semibold text-on-surface-variant/70 block mt-3 mb-1">Motivo da anulação</label>
        <textarea value={motivo} onChange={function (e) { setMotivo(e.target.value); }} rows={3} className="w-full px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Ex.: dados incorretos, documento substituído..." />
      </Modal>
    </div>
  );
}
