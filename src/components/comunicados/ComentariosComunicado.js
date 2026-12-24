"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";

function iniciais(nome) {
  var partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return "U";
  if (partes.length === 1) return partes[0].charAt(0).toUpperCase();
  return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
}

function tempoRelativo(data) {
  if (!data) return "";
  var d = new Date(data);
  if (isNaN(d.getTime())) return "";
  var mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "agora";
  if (mins < 60) return "há " + mins + " min";
  var horas = Math.floor(mins / 60);
  if (horas < 24) return "há " + horas + "h";
  var dias = Math.floor(horas / 24);
  if (dias === 1) return "ontem";
  if (dias < 7) return "há " + dias + " dias";
  return d.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Comentarios de um comunicado. Aparece no detalhe do comunicado (pagina de
// comunicados e portal do colaborador). Qualquer pessoa que ve o comunicado
// pode comentar; o autor ou um gestor pode eliminar o comentario.
// Destaca as mencoes @username / @email dentro do texto do comentario.
function textoComMencoes(texto) {
  var partes = String(texto || "").split(/(@[a-zA-Z0-9][a-zA-Z0-9._-]*(?:@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)?)/g);
  return partes.map(function (p, i) {
    if (i % 2 === 1) return <span key={i} className="font-semibold text-primary">{p}</span>;
    return <span key={i}>{p}</span>;
  });
}

export default function ComentariosComunicado({ comunicadoId, podeGerir, utilizadorId }) {
  var [comentarios, setComentarios] = useState([]);
  var [texto, setTexto] = useState("");
  var [aEnviar, setAEnviar] = useState(false);
  var [aCarregar, setACarregar] = useState(true);
  var [erro, setErro] = useState("");

  var carregar = useCallback(async function () {
    if (!comunicadoId) return;
    setACarregar(true);
    setErro("");
    try {
      var r = await api.get("/api/comunicados/" + comunicadoId + "/comentarios");
      setComentarios(Array.isArray(r && r.dados) ? r.dados : []);
    } catch (e) {
      setErro(e.message || "Não foi possível carregar os comentários");
    } finally {
      setACarregar(false);
    }
  }, [comunicadoId]);

  useEffect(function () {
    var t = setTimeout(function () {
      setTexto("");
      carregar();
    }, 0);
    return function () { clearTimeout(t); };
  }, [carregar]);

  var enviar = async function (e) {
    e.preventDefault();
    var t = texto.trim();
    if (!t || aEnviar) return;
    setAEnviar(true);
    setErro("");
    try {
      var r = await api.post("/api/comunicados/" + comunicadoId + "/comentarios", { texto: t });
      if (r && r.dados) {
        setComentarios(function (prev) { return prev.concat([r.dados]); });
      }
      setTexto("");
    } catch (e2) {
      setErro(e2.message || "Não foi possível publicar o comentário");
    } finally {
      setAEnviar(false);
    }
  };

  var apagar = async function (id) {
    setErro("");
    try {
      await api.delete("/api/comunicados/" + comunicadoId + "/comentarios/" + id);
      setComentarios(function (prev) {
        return prev.filter(function (c) { return c.id !== id; });
      });
    } catch (e) {
      setErro(e.message || "Não foi possível eliminar o comentário");
    }
  };

  return (
    <section className="mt-5 rounded-xl border border-outline-variant/40 bg-background/40 p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">forum</span>
        <h4 className="text-[13px] font-bold text-on-surface">
          Comentários
        </h4>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
          {comentarios.length}
        </span>
      </div>

      {erro && (
        <div role="alert" className="mb-3 rounded-lg border border-error/15 bg-error-container px-3 py-2 text-[12px] font-medium text-error">
          {erro}
        </div>
      )}

      {aCarregar ? (
        <div className="space-y-2 py-1">
          <div className="h-10 rounded-lg bg-surface-container animate-pulse" />
          <div className="h-10 rounded-lg bg-surface-container animate-pulse" />
        </div>
      ) : comentarios.length === 0 ? (
        <p className="text-[12px] text-on-surface-variant/70 mb-3">Ainda não há comentários. Seja o primeiro a comentar.</p>
      ) : (
        <div className="space-y-2.5 mb-4">
          {comentarios.map(function (c) {
            var autor = c.utilizador || {};
            var meu = utilizadorId && String(c.utilizador_id) === String(utilizadorId);
            var podeApagar = meu || !!podeGerir;
            return (
              <div key={c.id} className="flex items-start gap-2.5 rounded-xl border border-outline-variant/40 bg-surface px-3 py-2.5">
                <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                  {iniciais(autor.nome_completo)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[12px] font-semibold text-on-surface">{autor.nome_completo || "Utilizador"}</span>
                    <span className="text-[10px] text-outline">{tempoRelativo(c.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-line break-words text-[13px] leading-relaxed text-on-surface-variant">{textoComMencoes(c.texto)}</p>
                </div>
                {podeApagar && (
                  <button type="button" onClick={function () { apagar(c.id); }} title="Eliminar comentário" aria-label="Eliminar comentário" className="flex-shrink-0 rounded-md p-1 text-on-surface-variant/60 hover:bg-error/10 hover:text-error transition-colors">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={enviar} className="flex items-end gap-2">
        <textarea
          value={texto}
          onChange={function (e) { setTexto(e.target.value); }}
          rows={2}
          maxLength={2000}
          placeholder="Escreva um comentário... use @username para mencionar"
          aria-label="Escrever comentário"
          className="min-h-[44px] flex-1 resize-y rounded-xl border border-outline-variant/60 bg-surface px-3 py-2 text-[13px] text-on-surface placeholder:text-outline/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={aEnviar || !texto.trim()}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">send</span>
          {aEnviar ? "A enviar..." : "Comentar"}
        </button>
      </form>
      <p className="mt-2 flex items-center gap-1 text-[10px] text-outline">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">alternate_email</span>
        Mencione colegas com @username ou @email. Eles recebem uma notificação.
      </p>
    </section>
  );
}
