"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

// Painel de suporte: tickets abertos pelo widget de ajuda (landing, login e
// sistema) e gestao da base de conhecimento usada pelo assistente.

var ESTADOS = ["Aberto", "Em andamento", "Respondido", "Fechado"];
var VARIANTE_ESTADO = { Aberto: "warning", "Em andamento": "info", Respondido: "success", Fechado: "outline" };

var FORM_ARTIGO_VAZIO = {
  titulo: "",
  categoria: "",
  palavras_chave: "",
  conteudo: "",
  ordem: "0",
  publico: true,
  activo: true,
};

var inputCls =
  "w-full px-3.5 py-2.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors";
var labelCls = "block text-[12px] font-semibold text-on-surface mb-1.5";

function formatarData(valor) {
  if (!valor) return "—";
  try {
    return new Date(valor).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) { return "—"; }
}

function autorRotulo(autor) {
  if (autor === "visitante") return "Visitante";
  if (autor === "bot") return "Assistente";
  if (autor === "equipa") return "Equipa SGHR";
  return "Sistema";
}

export default function SuportePlataformaPage() {
  const toast = useToast();
  const avisar = useCallback(function (tipo, texto) {
    if (toast && toast.addToast) toast.addToast(tipo, texto);
  }, [toast]);

  const [aba, setAba] = useState("tickets");

  // ----- Tickets -----
  const [tickets, setTickets] = useState([]);
  const [contagens, setContagens] = useState({ Aberto: 0, "Em andamento": 0, Respondido: 0, Fechado: 0 });
  const [carregandoTickets, setCarregandoTickets] = useState(false);
  const [erroTickets, setErroTickets] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");

  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [resposta, setResposta] = useState("");
  const [aResponder, setAResponder] = useState(false);
  const [aMudarEstado, setAMudarEstado] = useState(false);

  const [criandoArtigo, setCriandoArtigo] = useState(false);
  const [formArtigoTicket, setFormArtigoTicket] = useState({ titulo: "", categoria: "", palavras_chave: "", conteudo: "", publico: true });
  const [aGuardarArtigoTicket, setAGuardarArtigoTicket] = useState(false);

  // ----- Base de conhecimento -----
  const [artigos, setArtigos] = useState([]);
  const [carregandoArtigos, setCarregandoArtigos] = useState(false);
  const [erroArtigos, setErroArtigos] = useState("");
  const [modalArtigo, setModalArtigo] = useState(null);
  const [formArtigo, setFormArtigo] = useState(FORM_ARTIGO_VAZIO);
  const [aGuardarArtigo, setAGuardarArtigo] = useState(false);
  const [paraEliminar, setParaEliminar] = useState(null);

  const carregarTickets = useCallback(async function () {
    setCarregandoTickets(true);
    try {
      var p = new URLSearchParams();
      if (filtroEstado) p.set("estado", filtroEstado);
      if (buscaAplicada) p.set("busca", buscaAplicada);
      var query = p.toString();
      var r = await api.get("/api/plataforma/suporte/tickets" + (query ? "?" + query : ""));
      setTickets(Array.isArray(r.dados) ? r.dados : []);
      setContagens(r.contagens || { Aberto: 0, "Em andamento": 0, Respondido: 0, Fechado: 0 });
      setErroTickets("");
    } catch (e) {
      setErroTickets((e && e.message) || "Não foi possível carregar os tickets");
    } finally {
      setCarregandoTickets(false);
    }
  }, [filtroEstado, buscaAplicada]);

  const carregarArtigos = useCallback(async function () {
    setCarregandoArtigos(true);
    try {
      var r = await api.get("/api/plataforma/suporte/artigos");
      setArtigos(Array.isArray(r.dados) ? r.dados : []);
      setErroArtigos("");
    } catch (e) {
      setErroArtigos((e && e.message) || "Não foi possível carregar os artigos");
    } finally {
      setCarregandoArtigos(false);
    }
  }, []);

  useEffect(function () {
    if (aba === "tickets") carregarTickets();
    else carregarArtigos();
  }, [aba, carregarTickets, carregarArtigos]);

  const carregarDetalhe = useCallback(async function (id) {
    setCarregandoDetalhe(true);
    try {
      var r = await api.get("/api/plataforma/suporte/tickets/" + id);
      setDetalhe(r.dados || null);
    } catch (e) {
      avisar("error", (e && e.message) || "Não foi possível carregar o ticket");
    } finally {
      setCarregandoDetalhe(false);
    }
  }, [avisar]);

  var abrirTicket = function (item) {
    setDetalhe({ ticket: item, conversa: null, mensagens: [] });
    setCriandoArtigo(false);
    setResposta("");
    carregarDetalhe(item.id);
  };

  var fecharDetalhe = function () {
    setDetalhe(null);
    setCriandoArtigo(false);
    setResposta("");
  };

  var responderTicket = async function () {
    if (aResponder || !detalhe || !detalhe.ticket) return;
    var texto = String(resposta || "").trim();
    if (!texto) {
      avisar("error", "Escreva a resposta antes de enviar.");
      return;
    }
    setAResponder(true);
    try {
      await api.post("/api/plataforma/suporte/tickets/" + detalhe.ticket.id + "/mensagens", { texto: texto });
      setResposta("");
      avisar("success", "Resposta enviada. O visitante vai vê-la no chat.");
      await carregarDetalhe(detalhe.ticket.id);
      carregarTickets();
    } catch (e) {
      avisar("error", (e && e.message) || "Não foi possível enviar a resposta");
    } finally {
      setAResponder(false);
    }
  };

  var mudarEstadoTicket = async function (estado) {
    if (aMudarEstado || !detalhe || !detalhe.ticket) return;
    setAMudarEstado(true);
    try {
      await api.patch("/api/plataforma/suporte/tickets/" + detalhe.ticket.id, { estado: estado });
      avisar("success", "Estado do ticket actualizado para " + estado);
      await carregarDetalhe(detalhe.ticket.id);
      carregarTickets();
    } catch (e) {
      avisar("error", (e && e.message) || "Não foi possível actualizar o ticket");
    } finally {
      setAMudarEstado(false);
    }
  };

  var abrirCriacaoArtigo = function () {
    if (!detalhe || !detalhe.ticket) return;
    var ultimaEquipa = "";
    (detalhe.mensagens || []).forEach(function (m) {
      if (m.autor === "equipa") ultimaEquipa = m.texto || "";
    });
    setFormArtigoTicket({
      titulo: detalhe.ticket.assunto || "",
      categoria: "Dúvidas frequentes",
      palavras_chave: "",
      conteudo: ultimaEquipa,
      publico: true,
    });
    setCriandoArtigo(true);
  };

  var guardarArtigoDoTicket = async function () {
    if (aGuardarArtigoTicket || !detalhe || !detalhe.ticket) return;
    if (String(formArtigoTicket.titulo || "").trim().length < 3) {
      avisar("error", "Indique o título do artigo.");
      return;
    }
    if (String(formArtigoTicket.conteudo || "").trim().length < 10) {
      avisar("error", "Escreva o conteúdo do artigo (mínimo 10 caracteres).");
      return;
    }
    setAGuardarArtigoTicket(true);
    try {
      await api.post("/api/plataforma/suporte/tickets/" + detalhe.ticket.id + "/artigo", {
        titulo: formArtigoTicket.titulo,
        categoria: formArtigoTicket.categoria,
        palavras_chave: formArtigoTicket.palavras_chave,
        conteudo: formArtigoTicket.conteudo,
        publico: !!formArtigoTicket.publico,
      });
      avisar("success", "Artigo criado. O assistente já pode usar esta resposta.");
      setCriandoArtigo(false);
      await carregarDetalhe(detalhe.ticket.id);
      carregarArtigos();
    } catch (e) {
      avisar("error", (e && e.message) || "Não foi possível criar o artigo");
    } finally {
      setAGuardarArtigoTicket(false);
    }
  };

  // ----- Artigos (base de conhecimento) -----

  var abrirNovoArtigo = function () {
    setFormArtigo(Object.assign({}, FORM_ARTIGO_VAZIO));
    setModalArtigo({ modo: "criar" });
  };

  var abrirEditarArtigo = function (artigo) {
    setFormArtigo({
      titulo: artigo.titulo || "",
      categoria: artigo.categoria || "",
      palavras_chave: artigo.palavras_chave || "",
      conteudo: artigo.conteudo || "",
      ordem: String(artigo.ordem || 0),
      publico: artigo.publico !== false,
      activo: artigo.activo !== false,
    });
    setModalArtigo({ modo: "editar", artigo: artigo });
  };

  var alterarArtigo = function (campo, valor) {
    setFormArtigo(function (anterior) {
      var novo = Object.assign({}, anterior);
      novo[campo] = valor;
      return novo;
    });
  };

  var guardarArtigo = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    if (aGuardarArtigo || !modalArtigo) return;
    if (String(formArtigo.titulo || "").trim().length < 3) {
      avisar("error", "Indique o título do artigo (mínimo 3 caracteres).");
      return;
    }
    if (String(formArtigo.conteudo || "").trim().length < 10) {
      avisar("error", "Escreva o conteúdo do artigo (mínimo 10 caracteres).");
      return;
    }
    var payload = {
      titulo: formArtigo.titulo,
      categoria: formArtigo.categoria,
      palavras_chave: formArtigo.palavras_chave,
      conteudo: formArtigo.conteudo,
      ordem: Number(formArtigo.ordem) || 0,
      publico: !!formArtigo.publico,
      activo: !!formArtigo.activo,
    };
    setAGuardarArtigo(true);
    try {
      if (modalArtigo.modo === "criar") {
        await api.post("/api/plataforma/suporte/artigos", payload);
        avisar("success", "Artigo criado");
      } else {
        await api.put("/api/plataforma/suporte/artigos/" + modalArtigo.artigo.id, payload);
        avisar("success", "Artigo actualizado");
      }
      setModalArtigo(null);
      await carregarArtigos();
    } catch (err) {
      avisar("error", (err && err.message) || "Não foi possível guardar o artigo");
    } finally {
      setAGuardarArtigo(false);
    }
  };

  var eliminarArtigo = async function () {
    if (!paraEliminar) return;
    try {
      await api.delete("/api/plataforma/suporte/artigos/" + paraEliminar.id);
      avisar("success", "Artigo eliminado");
      setParaEliminar(null);
      await carregarArtigos();
    } catch (err) {
      avisar("error", (err && err.message) || "Não foi possível eliminar o artigo");
      setParaEliminar(null);
    }
  };

  var totalArtigos = artigos.length;
  var abertos = contagens.Aberto || 0;

  var filtros = [{ valor: "", label: "Todos" }].concat(ESTADOS.map(function (e) {
    return { valor: e, label: e };
  }));

  return (
    <div>
      <PageHeader
        titulo="Suporte"
        subtitulo="Tickets recebidos pelo chat de apoio e base de conhecimento do assistente."
      />

      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant/40 mb-5">
        <button
          type="button"
          onClick={function () { setAba("tickets"); }}
          aria-pressed={aba === "tickets"}
          className={"inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer " +
            (aba === "tickets" ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface")}
        >
          <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
          Tickets
          {abertos > 0 && (
            <span className="ml-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-warning/15 text-warning">{abertos} abertos</span>
          )}
        </button>
        <button
          type="button"
          onClick={function () { setAba("conhecimento"); }}
          aria-pressed={aba === "conhecimento"}
          className={"inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer " +
            (aba === "conhecimento" ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface")}
        >
          <span className="material-symbols-outlined text-[18px]">menu_book</span>
          Conhecimento
        </button>
      </div>

      {/* ==================== TICKETS ==================== */}
      {aba === "tickets" && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {filtros.map(function (f) {
                var activo = filtroEstado === f.valor;
                var contagem = f.valor ? (contagens[f.valor] || 0) : (contagens.Aberto || 0) + (contagens["Em andamento"] || 0) + (contagens.Respondido || 0) + (contagens.Fechado || 0);
                return (
                  <button
                    key={f.valor || "todos"}
                    type="button"
                    onClick={function () { setFiltroEstado(f.valor); }}
                    className={"inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer " +
                      (activo
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-outline-variant/50 bg-surface text-on-surface-variant hover:border-primary/40 hover:text-primary")}
                  >
                    {f.label}
                    <span className="text-[10px] font-bold opacity-70">{contagem}</span>
                  </button>
                );
              })}
            </div>
            <form
              onSubmit={function (e) { e.preventDefault(); setBuscaAplicada(busca.trim()); }}
              className="flex items-center gap-2 w-full lg:w-auto"
            >
              <div className="relative flex-1 lg:w-64">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">search</span>
                <input
                  type="text"
                  value={busca}
                  onChange={function (e) { setBusca(e.target.value); }}
                  placeholder="Pesquisar assunto, nome, e-mail..."
                  aria-label="Pesquisar tickets"
                  className="h-9 w-full pl-9 pr-3 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[12px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-3 rounded-lg border border-outline-variant/60 bg-surface text-[12px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors cursor-pointer"
              >
                Pesquisar
              </button>
            </form>
          </div>

          {erroTickets && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold">
              <span className="material-symbols-outlined text-[20px]">error</span>
              {erroTickets}
              <button type="button" onClick={carregarTickets} className="ml-auto underline cursor-pointer">Tentar de novo</button>
            </div>
          )}

          {carregandoTickets && !tickets.length ? (
            <div className="py-12 text-center text-[13px] text-on-surface-variant">A carregar tickets...</div>
          ) : !tickets.length ? (
            <div className="rounded-xl border border-dashed border-outline-variant/60 bg-surface-container/30 py-12 px-4 text-center">
              <span className="material-symbols-outlined text-[34px] text-outline">forum</span>
              <p className="text-[14px] font-bold text-on-surface mt-2">Sem tickets para mostrar</p>
              <p className="text-[12px] text-on-surface-variant mt-1">
                Quando um visitante abrir um ticket pelo chat de apoio, aparece aqui.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-outline-variant/50 bg-surface overflow-hidden">
              <div className="hidden md:grid grid-cols-[92px_minmax(0,1fr)_180px_120px_140px] gap-3 px-4 py-2.5 bg-surface-container/60 border-b border-outline-variant/40 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                <span>Ref.</span>
                <span>Assunto</span>
                <span>Contacto</span>
                <span>Estado</span>
                <span>Actualizado</span>
              </div>
              <ul className="divide-y divide-outline-variant/30">
                {tickets.map(function (t) {
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={function () { abrirTicket(t); }}
                        className="w-full text-left px-4 py-3 grid grid-cols-1 md:grid-cols-[92px_minmax(0,1fr)_180px_120px_140px] gap-1.5 md:gap-3 items-center hover:bg-surface-container/50 transition-colors cursor-pointer"
                      >
                        <span className="text-[11px] font-bold text-primary">#{t.referencia}</span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold text-on-surface truncate">{t.assunto}</span>
                          {t.ultima_mensagem && (
                            <span className="block text-[11px] text-on-surface-variant/75 truncate">
                              {autorRotulo(t.ultima_mensagem.autor)}: {t.ultima_mensagem.texto}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 text-[11px] text-on-surface-variant">
                          <span className="block truncate font-semibold text-on-surface/80">{t.nome_contacto || "—"}</span>
                          <span className="block truncate">{t.email_contacto || ""}</span>
                        </span>
                        <span>
                          <Badge variant={VARIANTE_ESTADO[t.estado] || "outline"}>{t.estado}</Badge>
                        </span>
                        <span className="text-[11px] text-on-surface-variant">{formatarData(t.updatedAt)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ==================== BASE DE CONHECIMENTO ==================== */}
      {aba === "conhecimento" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[12px] text-on-surface-variant max-w-2xl">
              O assistente responde às perguntas dos visitantes usando estes artigos. Escreva respostas claras e inclua
              palavras-chave que as pessoas usariam na pergunta.
            </p>
            <button
              type="button"
              onClick={abrirNovoArtigo}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Novo artigo
            </button>
          </div>

          {erroArtigos && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold">
              <span className="material-symbols-outlined text-[20px]">error</span>
              {erroArtigos}
              <button type="button" onClick={carregarArtigos} className="ml-auto underline cursor-pointer">Tentar de novo</button>
            </div>
          )}

          {carregandoArtigos && !artigos.length ? (
            <div className="py-12 text-center text-[13px] text-on-surface-variant">A carregar artigos...</div>
          ) : !artigos.length ? (
            <div className="rounded-xl border border-dashed border-outline-variant/60 bg-surface-container/30 py-12 px-4 text-center">
              <span className="material-symbols-outlined text-[34px] text-outline">menu_book</span>
              <p className="text-[14px] font-bold text-on-surface mt-2">Ainda não há artigos</p>
              <p className="text-[12px] text-on-surface-variant mt-1">Crie o primeiro artigo para o assistente começar a responder.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {artigos.map(function (a) {
                return (
                  <div key={a.id} className="rounded-xl border border-outline-variant/50 bg-surface p-4 flex flex-col sm:flex-row sm:items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-bold text-on-surface">{a.titulo}</p>
                        {a.categoria && <Badge variant="info">{a.categoria}</Badge>}
                        {a.publico === false && <Badge variant="outline">Só equipa</Badge>}
                        {a.activo === false && <Badge variant="outline" className="text-on-surface-variant">Inactivo</Badge>}
                      </div>
                      <p className="text-[12px] text-on-surface-variant mt-1.5 line-clamp-2">{a.conteudo}</p>
                      {a.palavras_chave && (
                        <p className="text-[11px] text-on-surface-variant/70 mt-1 break-words">
                          <strong className="font-semibold">Palavras-chave:</strong> {a.palavras_chave}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={function () { abrirEditarArtigo(a); }}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 bg-surface text-[11px] font-semibold text-on-surface-variant hover:border-primary/60 hover:text-primary transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={function () { setParaEliminar(a); }}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 bg-surface text-[11px] font-semibold text-on-surface-variant hover:border-error/60 hover:text-error transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                        Eliminar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: DETALHE DO TICKET ==================== */}
      <Modal
        isOpen={!!detalhe}
        onClose={fecharDetalhe}
        size="lg"
        title={detalhe && detalhe.ticket
          ? (criandoArtigo ? "Criar artigo a partir do ticket #" + detalhe.ticket.referencia : "Ticket #" + detalhe.ticket.referencia)
          : "Ticket"}
        footer={detalhe && detalhe.ticket ? (
          criandoArtigo ? (
            <>
              <button
                type="button"
                onClick={function () { setCriandoArtigo(false); }}
                className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={guardarArtigoDoTicket}
                disabled={aGuardarArtigoTicket}
                className="h-9 px-3.5 rounded-lg bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {aGuardarArtigoTicket ? "A guardar..." : "Guardar artigo"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={abrirCriacaoArtigo}
                className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:border-primary/60 hover:text-primary transition-colors cursor-pointer"
              >
                Criar artigo
              </button>
              {detalhe.ticket.estado === "Fechado" ? (
                <button
                  type="button"
                  onClick={function () { mudarEstadoTicket("Em andamento"); }}
                  disabled={aMudarEstado}
                  className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface hover:border-primary/60 hover:text-primary transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Reabrir ticket
                </button>
              ) : (
                <>
                  {detalhe.ticket.estado === "Aberto" && (
                    <button
                      type="button"
                      onClick={function () { mudarEstadoTicket("Em andamento"); }}
                      disabled={aMudarEstado}
                      className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface hover:border-primary/60 hover:text-primary transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      Em andamento
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={function () { mudarEstadoTicket("Fechado"); }}
                    disabled={aMudarEstado}
                    className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface hover:border-error/60 hover:text-error transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Fechar ticket
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={responderTicket}
                disabled={aResponder || aMudarEstado}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                {aResponder ? "A enviar..." : "Enviar resposta"}
              </button>
            </>
          )
        ) : null}
      >
        {detalhe && detalhe.ticket && !criandoArtigo && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={VARIANTE_ESTADO[detalhe.ticket.estado] || "outline"}>{detalhe.ticket.estado}</Badge>
              {detalhe.ticket.origem && <Badge variant="outline">Origem: {detalhe.ticket.origem}</Badge>}
              {detalhe.ticket.artigo_id && <Badge variant="success">Artigo criado</Badge>}
            </div>

            <div className="rounded-xl border border-outline-variant/40 bg-surface-container/40 px-3.5 py-3 text-[12px] text-on-surface-variant space-y-1">
              <p className="text-[13px] font-bold text-on-surface">{detalhe.ticket.assunto}</p>
              <p>
                <strong className="font-semibold text-on-surface">Contacto:</strong> {detalhe.ticket.nome_contacto || "—"}
                {detalhe.ticket.email_contacto ? " · " + detalhe.ticket.email_contacto : ""}
              </p>
              <p>Aberto em {formatarData(detalhe.ticket.createdAt)}</p>
            </div>

            {carregandoDetalhe && !(detalhe.mensagens || []).length ? (
              <div className="py-8 text-center text-[12px] text-on-surface-variant">A carregar conversa...</div>
            ) : (
              <div className="rounded-xl border border-outline-variant/40 bg-background max-h-[320px] overflow-y-auto p-3.5 space-y-3">
                {(detalhe.mensagens || []).map(function (m) {
                  if (m.autor === "sistema") {
                    return (
                      <p key={m.id} className="text-center text-[11px] text-on-surface-variant bg-surface-container/70 rounded-lg px-3 py-1.5 mx-auto max-w-[92%]">
                        {m.texto}
                      </p>
                    );
                  }
                  var daEquipa = m.autor === "equipa";
                  var doVisitante = m.autor === "visitante";
                  return (
                    <div key={m.id} className={"flex flex-col " + (daEquipa ? "items-end" : "items-start")}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/70 mb-0.5 px-1">
                        {autorRotulo(m.autor)} · {formatarData(m.createdAt)}
                      </span>
                      <div className={"max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-wrap break-words " +
                        (daEquipa
                          ? "bg-primary text-white"
                          : doVisitante
                            ? "bg-surface border border-outline-variant/50 text-on-surface"
                            : "bg-primary/5 border border-primary/15 text-on-surface")}
                      >
                        {m.texto}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {detalhe.ticket.estado === "Fechado" ? (
              <p className="text-[12px] text-on-surface-variant bg-surface-container/50 rounded-lg px-3 py-2">
                Este ticket está fechado. Reabra-o para poder responder ao visitante.
              </p>
            ) : (
              <div>
                <label htmlFor="resposta-ticket" className={labelCls}>Resposta ao visitante</label>
                <textarea
                  id="resposta-ticket"
                  rows={3}
                  value={resposta}
                  onChange={function (e) { setResposta(e.target.value); }}
                  maxLength={4000}
                  placeholder="Escreva a resposta que vai aparecer no chat do visitante..."
                  className={inputCls + " resize-y"}
                />
                <p className="text-[11px] text-on-surface-variant/70 mt-1">
                  A resposta aparece imediatamente na janela do chat do visitante. Ao responder, o ticket passa a
                  &quot;Respondido&quot;.
                </p>
              </div>
            )}
          </div>
        )}

        {detalhe && detalhe.ticket && criandoArtigo && (
          <div className="space-y-3.5">
            <p className="text-[12px] text-on-surface-variant">
              Revise o texto antes de guardar. Depois de criado, o assistente passa a usar este artigo para responder a
              perguntas semelhantes.
            </p>
            <div>
              <label htmlFor="art-ticket-titulo" className={labelCls}>Título</label>
              <input
                id="art-ticket-titulo"
                type="text"
                value={formArtigoTicket.titulo}
                onChange={function (e) { setFormArtigoTicket(function (f) { return Object.assign({}, f, { titulo: e.target.value }); }); }}
                maxLength={200}
                className={inputCls}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="art-ticket-categoria" className={labelCls}>Categoria</label>
                <input
                  id="art-ticket-categoria"
                  type="text"
                  value={formArtigoTicket.categoria}
                  onChange={function (e) { setFormArtigoTicket(function (f) { return Object.assign({}, f, { categoria: e.target.value }); }); }}
                  maxLength={100}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="art-ticket-palavras" className={labelCls}>Palavras-chave</label>
                <input
                  id="art-ticket-palavras"
                  type="text"
                  value={formArtigoTicket.palavras_chave}
                  onChange={function (e) { setFormArtigoTicket(function (f) { return Object.assign({}, f, { palavras_chave: e.target.value }); }); }}
                  maxLength={500}
                  placeholder="Separadas por vírgulas (deixe vazio para sugerir)"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label htmlFor="art-ticket-conteudo" className={labelCls}>Resposta / conteúdo do artigo</label>
              <textarea
                id="art-ticket-conteudo"
                rows={7}
                value={formArtigoTicket.conteudo}
                onChange={function (e) { setFormArtigoTicket(function (f) { return Object.assign({}, f, { conteudo: e.target.value }); }); }}
                maxLength={8000}
                placeholder="Escreva a resposta completa que o assistente deve dar..."
                className={inputCls + " resize-y"}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={!!formArtigoTicket.publico}
                onChange={function (e) { setFormArtigoTicket(function (f) { return Object.assign({}, f, { publico: e.target.checked }); }); }}
              />
              Visível para visitantes (landing e login)
            </label>
          </div>
        )}
      </Modal>

      {/* ==================== MODAL: CRIAR / EDITAR ARTIGO ==================== */}
      <Modal
        isOpen={!!modalArtigo}
        onClose={function () { if (!aGuardarArtigo) setModalArtigo(null); }}
        size="lg"
        title={modalArtigo && modalArtigo.modo === "criar" ? "Novo artigo" : "Editar artigo"}
        footer={(
          <>
            <button
              type="button"
              onClick={function () { setModalArtigo(null); }}
              disabled={aGuardarArtigo}
              className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarArtigo}
              disabled={aGuardarArtigo}
              className="h-9 px-4 rounded-lg bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              {aGuardarArtigo ? "A guardar..." : "Guardar artigo"}
            </button>
          </>
        )}
      >
        <form onSubmit={guardarArtigo} className="space-y-3.5">
          <div>
            <label htmlFor="art-titulo" className={labelCls}>Título</label>
            <input
              id="art-titulo"
              type="text"
              value={formArtigo.titulo}
              onChange={function (e) { alterarArtigo("titulo", e.target.value); }}
              maxLength={200}
              placeholder="Ex.: Como pedir férias?"
              className={inputCls}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="art-categoria" className={labelCls}>Categoria</label>
              <input
                id="art-categoria"
                type="text"
                value={formArtigo.categoria}
                onChange={function (e) { alterarArtigo("categoria", e.target.value); }}
                maxLength={100}
                placeholder="Ex.: Férias"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="art-ordem" className={labelCls}>Ordem</label>
              <input
                id="art-ordem"
                type="number"
                min="0"
                value={formArtigo.ordem}
                onChange={function (e) { alterarArtigo("ordem", e.target.value); }}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label htmlFor="art-palavras" className={labelCls}>Palavras-chave</label>
            <input
              id="art-palavras"
              type="text"
              value={formArtigo.palavras_chave}
              onChange={function (e) { alterarArtigo("palavras_chave", e.target.value); }}
              maxLength={500}
              placeholder="Ex.: ferias, pedir ferias, dias de descanso"
              className={inputCls}
            />
            <p className="text-[11px] text-on-surface-variant/70 mt-1">
              Separadas por vírgulas. Ajudam o assistente a encontrar o artigo mesmo quando a pergunta usa outras palavras.
            </p>
          </div>
          <div>
            <label htmlFor="art-conteudo" className={labelCls}>Conteúdo</label>
            <textarea
              id="art-conteudo"
              rows={7}
              value={formArtigo.conteudo}
              onChange={function (e) { alterarArtigo("conteudo", e.target.value); }}
              maxLength={8000}
              placeholder="Escreva a resposta completa e simples que o assistente deve mostrar."
              className={inputCls + " resize-y"}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={!!formArtigo.publico}
                onChange={function (e) { alterarArtigo("publico", e.target.checked); }}
              />
              Visível para visitantes (landing e login)
            </label>
            <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={!!formArtigo.activo}
                onChange={function (e) { alterarArtigo("activo", e.target.checked); }}
              />
              Activo (usado nas respostas)
            </label>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!paraEliminar}
        titulo="Eliminar artigo?"
        mensagem={paraEliminar ? "O artigo «" + paraEliminar.titulo + "» deixa de estar disponível para o assistente. Esta acção não pode ser anulada." : ""}
        textoConfirmar="Eliminar"
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={eliminarArtigo}
        onCancel={function () { setParaEliminar(null); }}
      />
    </div>
  );
}
