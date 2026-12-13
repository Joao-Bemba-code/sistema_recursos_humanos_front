"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Badge from "@/components/ui/Badge";
import EditorModelo from "@/components/documentos/EditorModelo";
import EmissorDocumento from "@/components/documentos/EmissorDocumento";

var CATEGORIAS_PADRAO = [
  { chave: "oficio", label: "Ofício / Expediente" },
  { chave: "declaracao", label: "Declaração / Certificado" },
  { chave: "comunicado", label: "Comunicado / Circular" },
  { chave: "plano", label: "Plano / Planeamento" },
  { chave: "contrato", label: "Contrato / Adenda" },
  { chave: "certificado", label: "Certificado" },
  { chave: "outro", label: "Outro" },
];

var rotuloCategoria = function (categorias, chave) {
  var c = (categorias || []).filter(function (x) { return x.chave === chave; })[0];
  return c ? c.label : (chave || "Outro");
};

export default function ModelosDocumentais({ toast }) {
  var [modelos, setModelos] = useState([]);
  var [categorias, setCategorias] = useState(CATEGORIAS_PADRAO);
  var [catalogo, setCatalogo] = useState([]);
  var [loading, setLoading] = useState(true);
  var [pesquisa, setPesquisa] = useState("");
  var [pesquisaDebounced, setPesquisaDebounced] = useState("");
  var [categoria, setCategoria] = useState("");
  var [mostrarInativos, setMostrarInativos] = useState(true);
  var [editor, setEditor] = useState({ open: false, modelo: null });
  var [emissor, setEmissor] = useState({ open: false, modelo: null });
  var [apagar, setApagar] = useState(null);
  var [aCriarBase, setACriarBase] = useState(false);
  var [aProcessar, setAProcessar] = useState("");

  useEffect(function () {
    var t = setTimeout(function () { setPesquisaDebounced(pesquisa); }, 350);
    return function () { clearTimeout(t); };
  }, [pesquisa]);

  var carregar = useCallback(async function () {
    setLoading(true);
    try {
      var qs = "?search=" + encodeURIComponent(pesquisaDebounced);
      if (categoria) qs += "&categoria=" + encodeURIComponent(categoria);
      var r = await api.get("/api/documentos/templates" + qs);
      setModelos(Array.isArray(r.dados) ? r.dados : []);
      if (Array.isArray(r.categorias) && r.categorias.length) setCategorias(r.categorias);
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao carregar os modelos");
    } finally {
      setLoading(false);
    }
  }, [pesquisaDebounced, categoria, toast]);

  useEffect(function () {
    var t = setTimeout(function () { carregar(); }, 0);
    return function () { clearTimeout(t); };
  }, [carregar]);

  useEffect(function () {
    api.get("/api/documentos/templates/variaveis")
      .then(function (r) {
        setCatalogo(Array.isArray(r.dados) ? r.dados : []);
        if (Array.isArray(r.categorias) && r.categorias.length) setCategorias(r.categorias);
      })
      .catch(function () { /* o editor continua a funcionar sem catalogo */ });
  }, []);

  var criarBase = async function () {
    setACriarBase(true);
    try {
      var r = await api.post("/api/documentos/templates/base", {});
      if (toast) toast.addToast("success", r.mensagem || "Modelos base criados");
      await carregar();
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao criar os modelos base");
    } finally {
      setACriarBase(false);
    }
  };

  var duplicar = async function (modelo) {
    setAProcessar(modelo.id);
    try {
      var r = await api.post("/api/documentos/templates/" + modelo.id + "/duplicar", {});
      if (toast) toast.addToast("success", r.mensagem || "Modelo duplicado");
      await carregar();
      if (r && r.dados) setEditor({ open: true, modelo: r.dados });
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao duplicar o modelo");
    } finally {
      setAProcessar("");
    }
  };

  var alternarAtivo = async function (modelo) {
    setAProcessar(modelo.id);
    try {
      await api.put("/api/documentos/templates/" + modelo.id, {
        nome: modelo.nome,
        codigo: modelo.codigo,
        categoria: modelo.categoria,
        descricao: modelo.descricao,
        html: modelo.html,
        cabecalho_html: modelo.cabecalho_html,
        rodape_html: modelo.rodape_html,
        margens: modelo.margens,
        orientacao: modelo.orientacao,
        ativo: !modelo.ativo,
        variaveis: modelo.variaveis,
      });
      if (toast) toast.addToast("success", modelo.ativo ? "Modelo desativado" : "Modelo ativado");
      await carregar();
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao atualizar o modelo");
    } finally {
      setAProcessar("");
    }
  };

  var confirmarApagar = async function () {
    var modelo = apagar;
    if (!modelo) return;
    setAProcessar(modelo.id);
    try {
      var r = await api.delete("/api/documentos/templates/" + modelo.id);
      if (toast) toast.addToast("success", r.mensagem || "Modelo removido");
      setApagar(null);
      await carregar();
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao remover o modelo");
    } finally {
      setAProcessar("");
    }
  };

  var modelosVisiveis = modelos.filter(function (m) {
    return mostrarInativos ? true : m.ativo !== false;
  });

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-xl border border-outline-variant/20 p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">description</span>
              Banco de modelos documentais
            </h3>
            <p className="text-[12px] text-on-surface-variant/60 mt-0.5">Crie modelos reutilizáveis com texto fixo e variáveis. Ao emitir, os dados do colaborador são preenchidos automaticamente.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={function () { setEditor({ open: true, modelo: null }); }} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all">
              <span className="material-symbols-outlined text-[18px]">add</span>
              Novo modelo
            </button>
            <button type="button" onClick={criarBase} disabled={aCriarBase} className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface border border-outline-variant/40 text-on-surface text-[13px] font-semibold rounded-lg hover:bg-surface-container transition-all disabled:opacity-60">
              <span className={"material-symbols-outlined text-[18px] " + (aCriarBase ? "animate-spin" : "")}>{aCriarBase ? "progress_activity" : "auto_awesome"}</span>
              Modelos base
            </button>
            <button type="button" onClick={carregar} className="p-2.5 rounded-lg border border-outline-variant/40 text-on-surface-variant hover:bg-surface-container" title="Atualizar">
              <span className={"material-symbols-outlined text-[18px] " + (loading ? "animate-spin" : "")}>refresh</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-2 mt-3">
          <div className="relative flex-1 min-w-[220px]">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant/50 absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input value={pesquisa} onChange={function (e) { setPesquisa(e.target.value); }} placeholder="Pesquisar por nome, código ou descrição..." className="w-full pl-9 pr-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
          </div>
          <select value={categoria} onChange={function (e) { setCategoria(e.target.value); }} className="px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option value="">Todas as categorias</option>
            {categorias.map(function (c) { return <option key={c.chave} value={c.chave}>{c.label}</option>; })}
          </select>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-outline-variant/40 bg-background text-[12px] font-semibold text-on-surface-variant cursor-pointer">
            <input type="checkbox" checked={mostrarInativos} onChange={function (e) { setMostrarInativos(e.target.checked); }} className="rounded border-outline-variant/50" />
            Mostrar inativos
          </label>
          <span className="text-[12px] font-semibold text-on-surface-variant/60">{modelosVisiveis.length} modelo(s)</span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map(function (i) { return <div key={i} className="h-44 rounded-xl bg-surface-container animate-pulse" />; })}
        </div>
      ) : modelosVisiveis.length === 0 ? (
        <div className="bg-surface rounded-xl border border-outline-variant/20">
          <EmptyState
            icon="description"
            title={modelos.length === 0 ? "Ainda não há modelos" : "Sem resultados para este filtro"}
            description={modelos.length === 0 ? "Crie o primeiro modelo ou comece pelos modelos base (declaração de trabalho, ofício e comunicado) e ajuste ao seu gosto." : "Ajuste a pesquisa, a categoria ou mostre os modelos inativos."}
            action={
              <div className="flex items-center gap-2">
                <button type="button" onClick={function () { setEditor({ open: true, modelo: null }); }} className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-[12px] font-semibold rounded-lg hover:bg-primary/90">
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  Criar modelo
                </button>
                {modelos.length === 0 && (
                  <button type="button" onClick={criarBase} disabled={aCriarBase} className="inline-flex items-center gap-2 px-4 py-2 bg-surface border border-outline-variant/40 text-on-surface text-[12px] font-semibold rounded-lg hover:bg-surface-container disabled:opacity-60">
                    <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                    Usar modelos base
                  </button>
                )}
              </div>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {modelosVisiveis.map(function (m) {
            var inativo = m.ativo === false;
            return (
              <div key={m.id} className={"bg-surface rounded-xl border flex flex-col transition-colors " + (inativo ? "border-outline-variant/15 opacity-75" : "border-outline-variant/20 hover:border-primary/30")}>
                <div className="p-4 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold tracking-wide shrink-0">{m.codigo}</span>
                      <Badge variant={inativo ? "secondary" : "success"}>{inativo ? "Inativo" : "Ativo"}</Badge>
                    </div>
                    <span className="text-[10px] text-on-surface-variant/50 shrink-0">v{String(m.versao || 1).padStart(2, "0")}</span>
                  </div>
                  <h4 className="text-[14px] font-bold text-on-surface mt-2 leading-snug">{m.nome}</h4>
                  <p className="text-[11px] font-semibold text-on-surface-variant/50 mt-0.5">{rotuloCategoria(categorias, m.categoria)}</p>
                  {m.descricao && <p className="text-[12px] text-on-surface-variant/70 mt-2 leading-relaxed line-clamp-3">{m.descricao}</p>}
                </div>
                <div className="px-4 pb-3 flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={function () { setEmissor({ open: true, modelo: m }); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-[12px] font-semibold hover:bg-primary/90 transition-colors">
                    <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                    Emitir
                  </button>
                  <button type="button" onClick={function () { setEditor({ open: true, modelo: m }); }} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container text-on-surface text-[12px] font-semibold hover:bg-surface-container/70 transition-colors">
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Editar
                  </button>
                  <button type="button" onClick={function () { duplicar(m); }} disabled={aProcessar === m.id} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50" title="Duplicar">
                    <span className="material-symbols-outlined text-[17px]">content_copy</span>
                  </button>
                  <button type="button" onClick={function () { alternarAtivo(m); }} disabled={aProcessar === m.id} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-50" title={m.ativo === false ? "Ativar" : "Desativar"}>
                    <span className="material-symbols-outlined text-[17px]">{m.ativo === false ? "toggle_off" : "toggle_on"}</span>
                  </button>
                  <button type="button" onClick={function () { setApagar(m); }} disabled={aProcessar === m.id} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50 ml-auto" title="Apagar">
                    <span className="material-symbols-outlined text-[17px]">delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editor.open && (
        <EditorModelo
          modelo={editor.modelo}
          categorias={categorias}
          catalogo={catalogo}
          toast={toast}
          onClose={function () { setEditor({ open: false, modelo: null }); }}
          onSaved={function () {
            setEditor({ open: false, modelo: null });
            carregar();
          }}
        />
      )}

      {emissor.open && (
        <EmissorDocumento
          modelo={emissor.modelo}
          toast={toast}
          onClose={function () { setEmissor({ open: false, modelo: null }); }}
          onEmitted={function () { carregar(); }}
        />
      )}

      <ConfirmDialog
        open={!!apagar}
        variante="perigo"
        titulo="Apagar modelo?"
        mensagem={apagar ? "O modelo «" + apagar.nome + "» será removido definitivamente. Se já tiver documentos emitidos, o sistema pede para o desativar em vez de apagar, para preservar o histórico." : ""}
        textoConfirmar="Apagar"
        onCancel={function () { setApagar(null); }}
        onConfirm={confirmarApagar}
      />
    </div>
  );
}
