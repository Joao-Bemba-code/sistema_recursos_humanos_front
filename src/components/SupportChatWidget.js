"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, ArrowLeft, LifeBuoy, Loader2, MessageCircle, Send, X } from "lucide-react";
import api from "@/lib/api";

// Widget de apoio SGHR (Fase 1 - sem IA).
// Aparece na landing, no login e dentro do sistema. O bot responde com base
// nos artigos da base de conhecimento e, quando nao sabe, o visitante pode
// abrir um ticket para a equipa responder no painel de suporte.

var CHAVE_STORAGE = "sghr_suporte_conversa_v1";

var ESTADO_CLASSE = {
  Aberto: "bg-warning/15 text-warning",
  "Em andamento": "bg-primary/10 text-primary",
  Respondido: "bg-success/15 text-success",
  Fechado: "bg-surface-container text-on-surface-variant",
};

function origemDe(pathname) {
  if (!pathname || pathname === "/") return "landing";
  if (pathname.indexOf("/login") === 0) return "login";
  return "sistema";
}

function lerConversaGuardada() {
  if (typeof window === "undefined") return null;
  try {
    var raw = window.localStorage.getItem(CHAVE_STORAGE);
    var c = raw ? JSON.parse(raw) : null;
    if (c && c.id && c.token) return c;
  } catch (e) { /* ignorar */ }
  return null;
}

function guardarConversa(c) {
  if (typeof window === "undefined" || !c) return;
  try {
    window.localStorage.setItem(CHAVE_STORAGE, JSON.stringify({ id: c.id, token: c.token }));
  } catch (e) { /* ignorar */ }
}

function apagarConversaGuardada() {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(CHAVE_STORAGE); } catch (e) { /* ignorar */ }
}

function lerUtilizadorGuardado() {
  if (typeof window === "undefined") return null;
  try {
    var raw = window.localStorage.getItem("utilizador");
    var u = raw ? JSON.parse(raw) : null;
    return u && typeof u === "object" ? u : null;
  } catch (e) { return null; }
}

function horaDe(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  } catch (e) { return ""; }
}

function eConversaNaoEncontrada(msg) {
  var t = String(msg || "").toLowerCase();
  return t.indexOf("nao encontrada") !== -1 || t.indexOf("não encontrada") !== -1;
}

var inputCls =
  "mt-1 w-full h-10 rounded-xl border border-outline-variant/60 bg-surface-container/50 px-3 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 placeholder:text-outline/70";

export default function SupportChatWidget() {
  var pathname = usePathname() || "";
  var [aberto, setAberto] = useState(false);
  var [aCarregar, setACarregar] = useState(false);
  var [aEnviar, setAEnviar] = useState(false);
  var [mensagens, setMensagens] = useState([]);
  var [sugestoes, setSugestoes] = useState([]);
  var [ticket, setTicket] = useState(null);
  var [texto, setTexto] = useState("");
  var [erro, setErro] = useState("");
  var [modo, setModo] = useState("chat"); // "chat" | "ticket"
  var [form, setForm] = useState({ nome: "", email: "", assunto: "" });
  var [aAbrirTicket, setAAbrirTicket] = useState(false);

  var conversaRef = useRef(null);
  var listaRef = useRef(null);
  var inputRef = useRef(null);
  var abertoRef = useRef(false);

  useEffect(function () {
    abertoRef.current = aberto;
  }, [aberto]);

  var aplicarConversa = useCallback(function (data) {
    if (!data) return;
    setMensagens(Array.isArray(data.mensagens) ? data.mensagens : []);
    setSugestoes(Array.isArray(data.sugestoes) ? data.sugestoes : []);
    setTicket(data.ticket || null);
  }, []);

  var criarConversa = useCallback(async function () {
    var res = await api.post("/api/publico/suporte/conversas", { origem: origemDe(pathname) });
    var guardada = { id: res.id, token: res.token };
    conversaRef.current = guardada;
    guardarConversa(guardada);
    aplicarConversa({ mensagens: res.mensagens, sugestoes: res.sugestoes, ticket: null });
  }, [pathname, aplicarConversa]);

  // Abre a conversa: tenta reaproveitar a conversa guardada no navegador
  // (validando o token na API); se nao existir ou tiver expirado, cria nova.
  var abrirConversa = useCallback(async function (forcarNova) {
    setACarregar(true);
    setErro("");
    try {
      if (!forcarNova) {
        var c = conversaRef.current || lerConversaGuardada();
        if (c) {
          conversaRef.current = c;
          try {
            var url = "/api/publico/suporte/conversas/" + encodeURIComponent(c.id) + "?token=" + encodeURIComponent(c.token);
            var res = await api.get(url);
            aplicarConversa(res);
            return true;
          } catch (e1) {
            if (!eConversaNaoEncontrada(e1 && e1.message)) throw e1;
            conversaRef.current = null;
            apagarConversaGuardada();
          }
        }
      }
      await criarConversa();
      return true;
    } catch (e) {
      setErro("Não foi possível ligar ao serviço de apoio. Verifique a ligação e tente novamente.");
      return false;
    } finally {
      setACarregar(false);
    }
  }, [criarConversa, aplicarConversa]);

  var abrirWidget = function () {
    setAberto(true);
    setErro("");
    abrirConversa(false).then(function (ok) {
      if (ok) {
        setTimeout(function () { if (inputRef.current) inputRef.current.focus(); }, 60);
      }
    });
  };

  var fecharWidget = function () {
    setAberto(false);
  };

  var alternarWidget = function () {
    if (aberto) fecharWidget();
    else abrirWidget();
  };

  var reiniciarConversa = async function () {
    conversaRef.current = null;
    apagarConversaGuardada();
    setMensagens([]);
    setSugestoes([]);
    setTicket(null);
    setModo("chat");
    setErro("");
    await abrirConversa(true);
  };

  var enviar = async function (textoForcado) {
    var conteudo = String(typeof textoForcado === "string" ? textoForcado : texto || "").trim();
    if (!conteudo || aEnviar) return;
    var c = conversaRef.current;
    if (!c) return;
    setAEnviar(true);
    setErro("");
    try {
      var url = "/api/publico/suporte/conversas/" + encodeURIComponent(c.id) + "/mensagens";
      var res = await api.post(url, { token: c.token, texto: conteudo });
      setMensagens(function (anteriores) {
        return (anteriores || []).concat(Array.isArray(res.mensagens) ? res.mensagens : []);
      });
      if (Array.isArray(res.sugestoes)) setSugestoes(res.sugestoes);
      if (res.ticket) setTicket(res.ticket);
      setTexto("");
    } catch (e) {
      var msg = String((e && e.message) || "");
      if (msg.toLowerCase().indexOf("encerrada") !== -1) {
        setErro("Esta conversa foi encerrada. Clique em «Nova conversa» para recomeçar.");
      } else {
        setErro(msg || "Não foi possível enviar a mensagem. Tente novamente.");
      }
    } finally {
      setAEnviar(false);
    }
  };

  var abrirFormularioTicket = function () {
    var u = lerUtilizadorGuardado();
    setForm(function (anterior) {
      return {
        nome: (u && u.nome_completo) || anterior.nome || "",
        email: (u && u.email) || anterior.email || "",
        assunto: anterior.assunto || "",
      };
    });
    setErro("");
    setModo("ticket");
  };

  var submeterTicket = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    if (aAbrirTicket) return;
    var c = conversaRef.current;
    if (!c) return;
    if (String(form.nome || "").trim().length < 2) {
      setErro("Indique o seu nome.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(form.email || "").trim())) {
      setErro("Indique um e-mail válido.");
      return;
    }
    if (String(form.assunto || "").trim().length < 3) {
      setErro("Escreva um assunto curto para o ticket.");
      return;
    }
    setAAbrirTicket(true);
    setErro("");
    try {
      var url = "/api/publico/suporte/conversas/" + encodeURIComponent(c.id) + "/ticket";
      var res = await api.post(url, {
        token: c.token,
        nome: String(form.nome || "").trim(),
        email: String(form.email || "").trim(),
        assunto: String(form.assunto || "").trim(),
      });
      if (res.ticket) setTicket(res.ticket);
      if (Array.isArray(res.mensagens) && res.mensagens.length) {
        setMensagens(function (anteriores) { return (anteriores || []).concat(res.mensagens); });
      }
      setSugestoes([]);
      setModo("chat");
    } catch (err) {
      setErro((err && err.message) || "Não foi possível abrir o ticket. Tente novamente.");
    } finally {
      setAAbrirTicket(false);
    }
  };

  // Enquanto existe um ticket em aberto, procura respostas da equipa.
  var ticketId = ticket && ticket.id;
  var ticketEstado = ticket && ticket.estado;
  useEffect(function () {
    if (!aberto || !ticketId || ticketEstado === "Fechado") return;
    var id = setInterval(async function () {
      if (!abertoRef.current) return;
      var c = conversaRef.current;
      if (!c) return;
      try {
        var url = "/api/publico/suporte/conversas/" + encodeURIComponent(c.id) + "?token=" + encodeURIComponent(c.token);
        var res = await api.get(url);
        if (!abertoRef.current) return;
        setMensagens(function (anteriores) {
          var novas = Array.isArray(res.mensagens) ? res.mensagens : [];
          if (novas.length === (anteriores || []).length) return anteriores;
          return novas;
        });
        setTicket(res.ticket || null);
        if (res.estado !== "bot" && Array.isArray(res.sugestoes)) setSugestoes(res.sugestoes);
      } catch (e) { /* silencioso: tenta no proximo ciclo */ }
    }, 15000);
    return function () { clearInterval(id); };
  }, [aberto, ticketId, ticketEstado]);

  // Auto-scroll para a mensagem mais recente.
  useEffect(function () {
    if (!aberto) return;
    var el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensagens, aEnviar, aberto, modo, aCarregar]);

  // Fechar com Escape.
  useEffect(function () {
    if (!aberto) return;
    function aoTeclar(e) {
      if (e.key === "Escape") setAberto(false);
    }
    document.addEventListener("keydown", aoTeclar);
    return function () { document.removeEventListener("keydown", aoTeclar); };
  }, [aberto]);

  // O painel da plataforma (super-admin) nao mostra o widget de apoio.
  if (pathname.indexOf("/plataforma") === 0) return null;

  var estadoClasse = (ticket && ESTADO_CLASSE[ticket.estado]) || "bg-surface-container text-on-surface-variant";

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[70] flex flex-col items-end gap-3 print:hidden">
      {aberto && (
        <section
          role="dialog"
          aria-label="Chat de apoio SGHR"
          className="w-[min(390px,calc(100vw-2rem))] h-[min(600px,calc(100vh-6.5rem))] rounded-2xl border border-outline-variant/60 bg-surface shadow-2xl flex flex-col overflow-hidden"
        >
          <header className="bg-primary text-white px-4 py-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 grid place-items-center flex-shrink-0">
              <LifeBuoy size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold leading-tight">Apoio SGHR</p>
              <p className="text-[11px] text-white/75 truncate">Assistente · equipa de suporte</p>
            </div>
            {!ticket && modo === "chat" && (
              <button
                type="button"
                onClick={abrirFormularioTicket}
                title="Falar com a equipa"
                aria-label="Falar com a equipa"
                className="w-8 h-8 rounded-lg grid place-items-center text-white/85 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">support_agent</span>
              </button>
            )}
            <button
              type="button"
              onClick={fecharWidget}
              aria-label="Fechar chat"
              className="w-8 h-8 rounded-lg grid place-items-center text-white/85 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </header>

          {ticket && modo === "chat" && (
            <div className="px-4 py-2 border-b border-outline-variant/40 bg-surface-container/60 flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-on-surface truncate">
                Ticket {ticket.referencia}{ticket.assunto ? " · " + ticket.assunto : ""}
              </span>
              <span className={"px-2 py-0.5 rounded-full font-bold whitespace-nowrap " + estadoClasse}>{ticket.estado}</span>
            </div>
          )}

          {modo === "ticket" ? (
            <form onSubmit={submeterTicket} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              <button
                type="button"
                onClick={function () { setModo("chat"); setErro(""); }}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <ArrowLeft size={14} /> Voltar à conversa
              </button>
              <div>
                <p className="text-[14px] font-bold text-on-surface">Falar com a equipa SGHR</p>
                <p className="text-[12px] text-on-surface-variant mt-1">
                  Deixe os seus dados e a equipa responde aqui nesta janela.
                </p>
              </div>

              {erro && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-error/20 bg-error-container px-3 py-2 text-[12px] font-semibold text-error">
                  <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
                  <span>{erro}</span>
                </div>
              )}

              <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                Nome
                <input
                  type="text"
                  value={form.nome}
                  onChange={function (e) { setForm(function (f) { return Object.assign({}, f, { nome: e.target.value }); }); }}
                  maxLength={200}
                  placeholder="O seu nome"
                  autoComplete="name"
                  className={inputCls}
                />
              </label>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                E-mail
                <input
                  type="email"
                  value={form.email}
                  onChange={function (e) { setForm(function (f) { return Object.assign({}, f, { email: e.target.value }); }); }}
                  maxLength={200}
                  placeholder="nome@empresa.co.ao"
                  autoComplete="email"
                  className={inputCls}
                />
              </label>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                Assunto
                <input
                  type="text"
                  value={form.assunto}
                  onChange={function (e) { setForm(function (f) { return Object.assign({}, f, { assunto: e.target.value }); }); }}
                  maxLength={200}
                  placeholder="Ex.: Dúvida sobre férias"
                  className={inputCls}
                />
              </label>

              <button
                type="submit"
                disabled={aAbrirTicket}
                className="w-full h-11 rounded-xl bg-primary text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {aAbrirTicket ? <Loader2 size={16} className="animate-spin" /> : <LifeBuoy size={16} />}
                {aAbrirTicket ? "A abrir ticket..." : "Abrir ticket"}
              </button>
            </form>
          ) : (
            <>
              <div
                ref={listaRef}
                role="log"
                aria-live="polite"
                className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-background"
              >
                {aCarregar && !mensagens.length && (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-on-surface-variant text-[12px]">
                    <Loader2 size={20} className="animate-spin" />
                    A iniciar conversa...
                  </div>
                )}
                {mensagens.map(function (m) {
                  if (m.autor === "sistema") {
                    return (
                      <p
                        key={m.id}
                        className="text-center text-[11px] text-on-surface-variant/85 bg-surface-container/70 border border-outline-variant/40 rounded-xl px-3 py-2 mx-auto max-w-[92%]"
                      >
                        {m.texto}
                      </p>
                    );
                  }
                  var meu = m.autor === "visitante";
                  return (
                    <div key={m.id} className={"flex flex-col " + (meu ? "items-end" : "items-start")}>
                      {!meu && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary/80 mb-0.5 px-1">
                          {m.autor === "equipa" ? "Equipa SGHR" : "Assistente"}
                        </span>
                      )}
                      <div
                        className={
                          "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words " +
                          (meu
                            ? "bg-primary text-white rounded-br-sm"
                            : "bg-surface text-on-surface border border-outline-variant/50 rounded-bl-sm shadow-sm")
                        }
                      >
                        {m.texto}
                        <span className={"block mt-1 text-[10px] " + (meu ? "text-white/65 text-right" : "text-on-surface-variant/60")}>
                          {horaDe(m.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {aEnviar && (
                  <div className="flex items-center gap-2 text-[11px] text-on-surface-variant px-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                    A responder...
                  </div>
                )}
              </div>

              {erro && (
                <div
                  role="alert"
                  className="mx-3.5 mb-1 flex items-center gap-2 rounded-xl border border-error/20 bg-error-container px-3 py-2 text-[12px] font-semibold text-error"
                >
                  <AlertCircle size={15} className="flex-shrink-0" />
                  <span className="min-w-0 flex-1">{erro}</span>
                  {erro.toLowerCase().indexOf("encerrada") !== -1 && (
                    <button type="button" onClick={reiniciarConversa} className="underline whitespace-nowrap cursor-pointer">
                      Nova conversa
                    </button>
                  )}
                </div>
              )}

              {sugestoes.length > 0 && !aEnviar && (
                <div className="px-3.5 pb-2 flex flex-wrap gap-1.5">
                  {sugestoes.map(function (s) {
                    return (
                      <button
                        key={s.id || s.titulo}
                        type="button"
                        onClick={function () { enviar(s.titulo); }}
                        disabled={aEnviar}
                        className="text-left text-[11px] font-semibold px-2.5 py-1.5 rounded-full border border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {s.titulo}
                      </button>
                    );
                  })}
                </div>
              )}

              {!ticket && (
                <button
                  type="button"
                  onClick={abrirFormularioTicket}
                  className="mx-3.5 mb-1 inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-on-surface-variant hover:text-primary py-1.5 rounded-lg border border-dashed border-outline-variant/70 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">support_agent</span>
                  Não resolveu? Falar com a equipa SGHR
                </button>
              )}

              <form
                onSubmit={function (e) { e.preventDefault(); enviar(); }}
                className="p-3 border-t border-outline-variant/50 bg-surface flex items-end gap-2"
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={texto}
                  onChange={function (e) { setTexto(e.target.value); }}
                  onKeyDown={function (e) {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      enviar();
                    }
                  }}
                  maxLength={2000}
                  placeholder={ticket ? "Escreva para a equipa SGHR..." : "Escreva a sua pergunta..."}
                  aria-label="Mensagem"
                  className="flex-1 max-h-24 min-h-[40px] resize-none rounded-xl border border-outline-variant/60 bg-surface-container/50 px-3 py-2.5 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 placeholder:text-outline/70"
                />
                <button
                  type="submit"
                  disabled={aEnviar || !texto.trim() || aCarregar}
                  aria-label="Enviar mensagem"
                  className="h-10 w-10 rounded-xl bg-primary text-white grid place-items-center disabled:opacity-40 hover:opacity-90 transition-opacity flex-shrink-0 cursor-pointer"
                >
                  {aEnviar ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
                </button>
              </form>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={alternarWidget}
        aria-label={aberto ? "Fechar chat de apoio" : "Abrir chat de apoio"}
        aria-expanded={aberto}
        className="relative w-14 h-14 rounded-full bg-primary text-white shadow-xl grid place-items-center hover:scale-105 active:scale-95 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
      >
        {aberto ? <X size={24} /> : <MessageCircle size={26} />}
        {!aberto && (
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-success border-2 border-white" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
