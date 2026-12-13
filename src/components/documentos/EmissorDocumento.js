"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/api";

var tokenizarImagens = function (html) {
  return String(html || "").replace(/src=(["'])(\/uploads\/[^"']+)\1/gi, function (todo, q, url) {
    return "src=" + q + api.urlComToken(url) + q;
  });
};

var imprimirHtml = function (html) {
  var janela = window.open("", "_blank");
  if (!janela) return false;
  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  janela.focus();
  setTimeout(function () {
    try { janela.print(); } catch (e) { /* o utilizador pode imprimir manualmente */ }
  }, 600);
  return true;
};

var ehTextoLongo = function (chave) {
  return /corpo|paragrafo|diretriz|descricao|observ|motivo|fundament|nota/i.test(chave);
};

export default function EmissorDocumento({ modelo, toast, onClose, onEmitted }) {
  var [pesquisa, setPesquisa] = useState("");
  var [pesquisaDebounced, setPesquisaDebounced] = useState("");
  var [resultados, setResultados] = useState([]);
  var [aProcurar, setAProcurar] = useState(false);
  var [colaborador, setColaborador] = useState(null);
  var [dados, setDados] = useState({});
  var [preview, setPreview] = useState(null);
  var [loadingPreview, setLoadingPreview] = useState(true);
  var [emitindo, setEmitindo] = useState(false);
  var [emitido, setEmitido] = useState(null);
  var procuraRef = useRef(0);

  useEffect(function () {
    var t = setTimeout(function () { setPesquisaDebounced(pesquisa); }, 350);
    return function () { clearTimeout(t); };
  }, [pesquisa]);

  useEffect(function () {
    var id = procuraRef.current + 1;
    procuraRef.current = id;
    var termo = pesquisaDebounced.trim();
    var t = setTimeout(function () {
      if (!termo) {
        setResultados([]);
        setAProcurar(false);
        return;
      }
      setAProcurar(true);
      api.get("/api/colaboradores?limit=8&search=" + encodeURIComponent(termo))
        .then(function (r) {
          if (procuraRef.current !== id) return;
          setResultados(Array.isArray(r.dados) ? r.dados : []);
        })
        .catch(function () { if (procuraRef.current === id) setResultados([]); })
        .finally(function () { if (procuraRef.current === id) setAProcurar(false); });
    }, 0);
    return function () { clearTimeout(t); };
  }, [pesquisaDebounced]);

  var carregarPreview = useCallback(async function (dadosActuais) {
    setLoadingPreview(true);
    try {
      var r = await api.post("/api/documentos/templates/" + modelo.id + "/preview", {
        colaborador_id: colaborador ? colaborador.id : null,
        dados: dadosActuais || {},
      });
      setPreview(r.dados || null);
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao pré-visualizar");
    } finally {
      setLoadingPreview(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelo.id, colaborador && colaborador.id]);

  useEffect(function () {
    var t = setTimeout(function () { carregarPreview(dados); }, 300);
    return function () { clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colaborador && colaborador.id, JSON.stringify(dados)]);

  var preencherCampo = function (chave, valor) {
    setDados(function (prev) {
      var n = Object.assign({}, prev);
      n[chave] = valor;
      return n;
    });
  };

  var emitir = async function () {
    setEmitindo(true);
    try {
      var r = await api.post("/api/documentos/templates/" + modelo.id + "/emitir", {
        colaborador_id: colaborador ? colaborador.id : null,
        dados: dados,
      });
      setEmitido(r.dados || null);
      if (toast) toast.addToast("success", "Documento emitido: " + (r.dados && r.dados.referencia ? r.dados.referencia : ""));
      if (onEmitted) onEmitted();
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao emitir o documento");
    } finally {
      setEmitindo(false);
    }
  };

  var imprimir = function () {
    var html = emitido ? emitido.html : (preview && preview.html);
    if (!html) return;
    var ok = imprimirHtml(emitido ? html : tokenizarImagens(html));
    if (!ok && toast) toast.addToast("error", "O navegador bloqueou a janela de impressão. Permita pop-ups para este site.");
  };

  var camposManuais = (preview && Array.isArray(preview.campos_manuais)) ? preview.campos_manuais : [];
  var faltantes = (preview && Array.isArray(preview.faltantes)) ? preview.faltantes : [];
  var htmlPreview = preview && preview.html ? tokenizarImagens(preview.html) : "";

  return (
    <div className="fixed inset-0 z-[80] bg-background flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-outline-variant/30 bg-surface">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container" title="Fechar">
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-on-surface truncate">Emitir: {modelo.nome}</h2>
            <p className="text-[11px] text-on-surface-variant/60">
              {modelo.codigo} · {preview && preview.referencia ? "Próxima referência " + preview.referencia : "A calcular referência..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={imprimir} disabled={!htmlPreview} className="inline-flex items-center gap-2 px-3 py-2 bg-surface border border-outline-variant/40 text-on-surface text-[12px] font-semibold rounded-lg hover:bg-surface-container disabled:opacity-50">
            <span className="material-symbols-outlined text-[18px]">print</span>
            Imprimir pré-visualização
          </button>
          <button type="button" onClick={emitir} disabled={emitindo || !!emitido} className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-60">
            <span className={"material-symbols-outlined text-[18px] " + (emitindo ? "animate-spin" : "")}>{emitindo ? "progress_activity" : "task_alt"}</span>
            {emitindo ? "A emitir..." : "Emitir e guardar"}
          </button>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="w-[380px] shrink-0 border-r border-outline-variant/30 bg-surface overflow-y-auto">
          {emitido ? (
            <div className="p-5 space-y-4">
              <div className="w-14 h-14 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[30px]">check_circle</span>
              </div>
              <div className="text-center">
                <h3 className="text-[15px] font-bold text-on-surface">Documento emitido</h3>
                <p className="text-[12px] text-on-surface-variant/70 mt-1">Referência <strong className="text-on-surface">{emitido.referencia}</strong></p>
                {emitido.hash_verificacao && <p className="text-[11px] text-on-surface-variant/60 mt-1">Código de verificação: <span className="font-mono font-semibold">{emitido.hash_verificacao}</span></p>}
                {emitido.colaborador_documento_id && (
                  <p className="text-[11px] text-green-700 mt-2 flex items-center justify-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">attach_file</span>
                    Anexado à ficha do colaborador (Outros documentos)
                  </p>
                )}
              </div>
              <button type="button" onClick={imprimir} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg hover:bg-primary/90">
                <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                Imprimir / Guardar PDF
              </button>
              <button type="button" onClick={onClose} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-surface border border-outline-variant/40 text-on-surface text-[13px] font-semibold rounded-lg hover:bg-surface-container">
                Fechar
              </button>
              <p className="text-[11px] text-on-surface-variant/60 leading-relaxed">Na janela de impressão escolha <strong>Guardar como PDF</strong> para obter o ficheiro final em A4. O documento fica também registado no histórico de emitidos.</p>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              <div>
                <h3 className="text-[12px] font-bold uppercase tracking-wide text-on-surface-variant/70 mb-2">1. Colaborador</h3>
                {colaborador ? (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                    <p className="text-[13px] font-bold text-on-surface">{colaborador.nome_completo}</p>
                    <p className="text-[11px] text-on-surface-variant/70 mt-0.5">
                      {[colaborador.numero_colaborador, colaborador.cargo && colaborador.cargo.nome, colaborador.departamento && colaborador.departamento.nome].filter(Boolean).join(" · ") || "Sem dados adicionais"}
                    </p>
                    <button type="button" onClick={function () { setColaborador(null); }} className="mt-2 text-[11px] font-semibold text-primary hover:underline">Trocar colaborador</button>
                  </div>
                ) : (
                  <div>
                    <div className="relative">
                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant/50 absolute left-3 top-1/2 -translate-y-1/2">search</span>
                      <input value={pesquisa} onChange={function (e) { setPesquisa(e.target.value); }} placeholder="Pesquisar colaborador por nome ou nº..." className="w-full pl-9 pr-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
                    </div>
                    {aProcurar && <p className="text-[11px] text-on-surface-variant/60 mt-2">A procurar...</p>}
                    {!aProcurar && resultados.length > 0 && (
                      <div className="mt-2 rounded-lg border border-outline-variant/30 divide-y divide-outline-variant/10 max-h-64 overflow-y-auto">
                        {resultados.map(function (c) {
                          return (
                            <button key={c.id} type="button" onClick={function () { setColaborador(c); setPesquisa(""); setResultados([]); }} className="w-full text-left px-3 py-2 hover:bg-primary/5 transition-colors">
                              <p className="text-[12px] font-semibold text-on-surface">{c.nome_completo}</p>
                              <p className="text-[10px] text-on-surface-variant/60">{[c.numero_colaborador, c.cargo && c.cargo.nome, c.departamento && c.departamento.nome].filter(Boolean).join(" · ")}</p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {!aProcurar && pesquisaDebounced.trim() && resultados.length === 0 && (
                      <p className="text-[11px] text-on-surface-variant/60 mt-2">Nenhum colaborador encontrado.</p>
                    )}
                    <p className="text-[11px] text-on-surface-variant/50 mt-2">Pode emitir sem colaborador se o documento não precisar de dados pessoais.</p>
                  </div>
                )}
              </div>

              <div className="border-t border-outline-variant/20 pt-3">
                <h3 className="text-[12px] font-bold uppercase tracking-wide text-on-surface-variant/70 mb-1">2. Dados do documento</h3>
                <p className="text-[11px] text-on-surface-variant/60 mb-2">Preencha os campos que não vêm automaticamente do sistema.</p>
                {camposManuais.length === 0 ? (
                  <p className="text-[11px] text-on-surface-variant/60 rounded-lg bg-surface-container/40 p-3">Este modelo não tem campos manuais. Todos os dados são preenchidos automaticamente.</p>
                ) : (
                  <div className="space-y-2.5">
                    {camposManuais.map(function (campo) {
                      var valor = dados[campo.chave] !== undefined ? dados[campo.chave] : (campo.valor || "");
                      var longo = ehTextoLongo(campo.chave);
                      return (
                        <div key={campo.chave}>
                          <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">{campo.label || campo.chave}</label>
                          {longo ? (
                            <textarea rows={3} value={valor} onChange={function (e) { preencherCampo(campo.chave, e.target.value); }} className="w-full px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[12px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
                          ) : (
                            <input value={valor} onChange={function (e) { preencherCampo(campo.chave, e.target.value); }} className="w-full px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[12px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
                          )}
                          <p className="text-[9px] text-on-surface-variant/40 font-mono mt-0.5">{"{{" + campo.chave + "}}"}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {faltantes.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[15px]">info</span>
                    {faltantes.length} variável(is) sem valor
                  </p>
                  <p className="text-[10px] text-amber-700 mt-1 leading-relaxed">Aparecem em branco no documento final. Escolha um colaborador ou preencha os campos manuais.</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 bg-[#e5e7eb] min-w-0">
          {loadingPreview && !htmlPreview ? (
            <div className="h-full flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined animate-spin text-[28px]">progress_activity</span>
            </div>
          ) : htmlPreview ? (
            <iframe title="Pré-visualização do documento" srcDoc={htmlPreview} className="w-full h-full border-0" />
          ) : (
            <div className="h-full flex items-center justify-center text-[13px] text-gray-500">Sem pré-visualização disponível.</div>
          )}
        </div>
      </div>
    </div>
  );
}
