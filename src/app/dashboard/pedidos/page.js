"use client";

import { useState, useEffect, useRef } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatDate, extensaoDoDocumento } from "@/lib/helpers";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import LiveSearchInput from "@/components/ui/LiveSearchInput";

var TIPO_LABELS = {
  ferias: "Férias",
  adiantamento: "Adiantamento",
  justificacao: "Justificação",
  aumento: "Aumento",
  dispensa: "Dispensa",
  licenca: "Licença",
  credito: "Crédito",
  carta: "Carta/Declaração",
  outro: "Outro",
};

var TIPOS_CARTA_LABELS = {
  declaracao_trabalho: "Declaração de Trabalho",
  declaracao_remuneracao: "Declaração de Remuneração",
  declaracao_vinculo: "Declaração de Vínculo Laboral",
  outra: "Outra declaração",
};

// Etiquetas do estado. "processando" mostra-se como "Em análise" para o
// administrador e para o colaborador perceberem que alguem ja pegou no pedido.
var ESTADOS_LABELS = {
  pendente: "Pendente",
  processando: "Em análise",
  aprovado: "Aprovado",
  rejeitado: "Rejeitado",
  cancelado: "Cancelado",
};

function estadoLabel(estado) {
  if (ESTADOS_LABELS[estado]) return ESTADOS_LABELS[estado];
  return estado ? estado.charAt(0).toUpperCase() + estado.slice(1) : "";
}

function estadoClasses(estado) {
  if (estado === "aprovado") return "bg-green-50 text-green-700 border border-green-200";
  if (estado === "pendente") return "bg-amber-50 text-amber-700 border border-amber-200";
  if (estado === "processando") return "bg-blue-50 text-blue-700 border border-blue-200";
  if (estado === "rejeitado") return "bg-red-50 text-red-700 border border-red-200";
  return "bg-surface-container text-on-surface-variant border border-outline-variant";
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  var diff = Date.now() - new Date(dateStr).getTime();
  var mins = Math.floor(diff / 60000);
  if (mins < 1) return "Agora";
  if (mins < 60) return mins + " min";
  var hours = Math.floor(mins / 60);
  if (hours < 24) return hours + "h";
  var days = Math.floor(hours / 24);
  return days + "d";
}

export default function PedidosPage() {
  var auth = useAuth();
  var utilizador = auth ? auth.utilizador : null;

  var [pedidos, setPedidos] = useState([]);
  var [loading, setLoading] = useState(true);
  var [stats, setStats] = useState({ pendentes: 0, processando: 0, aprovados: 0, rejeitados: 0, total: 0 });
  var [search, setSearch] = useState("");
  var [filtroEstado, setFiltroEstado] = useState("");
  var [filtroTipo, setFiltroTipo] = useState("");
  var [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });

  var [pedidoDetalhe, setPedidoDetalhe] = useState(null);
  var [showDetalhe, setShowDetalhe] = useState(false);
  var [decidindo, setDecidindo] = useState(false);
  var [comentario, setComentario] = useState("");
  var [msg, setMsg] = useState(null);
  var [baixandoDoc, setBaixandoDoc] = useState(false);
  var [docUrl, setDocUrl] = useState("");
  var [docLoading, setDocLoading] = useState(false);
  var [docErro, setDocErro] = useState("");
  var [parcelasCredito, setParcelasCredito] = useState("");
  var [baixandoFicha, setBaixandoFicha] = useState(false);
  var [baixandoFichaDispensa, setBaixandoFichaDispensa] = useState(false);
  var [baixandoPdfPedido, setBaixandoPdfPedido] = useState(false);
  var [anexandoAssinado, setAnexandoAssinado] = useState(false);
  var docUrlRef = useRef("");
  var [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, titulo: "" });

  var carregar = function (page) {
    page = page || 1;
    setLoading(true);
    var url = "/api/pedidos?page=" + page + "&limit=15";
    if (search) url += "&search=" + encodeURIComponent(search);
    if (filtroEstado) url += "&estado=" + encodeURIComponent(filtroEstado);
    if (filtroTipo) url += "&tipo=" + encodeURIComponent(filtroTipo);
    api.get(url).then(function (data) {
      setPedidos(data.dados || []);
      setPaginacao(data.paginacao || { total: 0, pagina: 1, total_paginas: 1 });
    }).catch(function () {}).finally(function () { setLoading(false); });
  };

  var carregarStats = function () {
    api.get("/api/pedidos/stats").then(function (data) {
      if (data && data.dados) setStats(data.dados);
    }).catch(function () {});
  };

  useEffect(function () {
    carregarStats();
  }, []);

  // Recarrega sempre que a pesquisa ou os filtros mudam (com debounce na pesquisa)
  useEffect(function () {
    var timer = setTimeout(function () {
      carregar(1);
    }, search ? 400 : 0);
    return function () { clearTimeout(timer); };
  }, [search, filtroEstado, filtroTipo]);

  // O ficheiro e servido pelo backend (com o token), porque o endereco guardado
  // pode ser um caminho antigo (/uploads/...) que o browser nao consegue abrir
  // sozinho. Guardamos o blob num object URL para a previa, o download e o
  // "abrir em nova aba" usarem todos a mesma copia.
  var carregarPrevia = function (pedido) {
    if (docUrlRef.current) {
      window.URL.revokeObjectURL(docUrlRef.current);
      docUrlRef.current = "";
    }
    setDocUrl("");
    setDocErro("");
    if (!pedido || !pedido.documento) return;

    var eImagem = /\.(jpg|jpeg|png|gif|webp)$/i.test(pedido.documento);
    var ePdf = /\.pdf$/i.test(pedido.documento);
    if (!eImagem && !ePdf) return;

    setDocLoading(true);
    api.getBlob("/api/pedidos/" + pedido.id + "/documento", "Não foi possível carregar o documento")
      .then(function (blob) {
        var u = window.URL.createObjectURL(blob);
        docUrlRef.current = u;
        setDocUrl(u);
      })
      .catch(function (e) {
        setDocErro(e.message || "Não foi possível carregar o documento");
      })
      .finally(function () { setDocLoading(false); });
  };

  var abrirDocumentoNovaAba = function (pedido) {
    if (!pedido || !pedido.documento) return;
    // Abrir a janela antes do pedido ao servidor, para o browser nao bloquear
    // o popup enquanto esperamos pela resposta.
    var janela = window.open("", "_blank");
    var abrir = function (u) {
      if (janela) janela.location.href = u;
      else window.open(u, "_blank");
    };
    if (docUrlRef.current) {
      abrir(docUrlRef.current);
      return;
    }
    api.getBlob("/api/pedidos/" + pedido.id + "/documento", "Não foi possível abrir o documento")
      .then(function (blob) {
        var u = window.URL.createObjectURL(blob);
        docUrlRef.current = u;
        setDocUrl(u);
        abrir(u);
      })
      .catch(function (e) {
        if (janela) janela.close();
        setMsg({ tipo: "erro", texto: e.message || "Não foi possível abrir o documento" });
        setTimeout(function () { setMsg(null); }, 4000);
      });
  };

  var baixarFichaCredito = function () {
    if (!pedidoDetalhe) return;
    setBaixandoFicha(true);
    api.downloadFile(
      "/api/pedidos/" + pedidoDetalhe.id + "/ficha-credito",
      "ficha-credito-" + (dadosDetalhe.numero_colaborador || "colaborador") + ".pdf",
      "Não foi possível gerar a ficha de crédito"
    ).catch(function (e) {
      setMsg({ tipo: "erro", texto: e.message || "Não foi possível gerar a ficha de crédito" });
      setTimeout(function () { setMsg(null); }, 4000);
    }).finally(function () { setBaixandoFicha(false); });
  };

  var baixarFichaDispensa = function () {
    if (!pedidoDetalhe) return;
    setBaixandoFichaDispensa(true);
    api.downloadFile(
      "/api/pedidos/" + pedidoDetalhe.id + "/ficha-dispensa",
      "ficha-dispensa-" + (dadosDetalhe.numero_colaborador || "colaborador") + ".pdf",
      "Não foi possível gerar a ficha de dispensa"
    ).catch(function (e) {
      setMsg({ tipo: "erro", texto: e.message || "Não foi possível gerar a ficha de dispensa" });
      setTimeout(function () { setMsg(null); }, 4000);
    }).finally(function () { setBaixandoFichaDispensa(false); });
  };

  // PDF do pedido: funciona para qualquer tipo (carta, dispensa, férias...).
  var baixarPdfPedido = function (pedido) {
    var alvo = pedido || pedidoDetalhe;
    if (!alvo || !alvo.id) return;
    setBaixandoPdfPedido(true);
    var colab = alvo.colaborador || {};
    var numero = colab.numero_colaborador || "colaborador";
    api.downloadFile(
      "/api/pedidos/" + alvo.id + "/pdf",
      "pedido-" + (alvo.tipo || "pedido") + "-" + numero + ".pdf",
      "Não foi possível gerar o PDF do pedido"
    ).catch(function (e) {
      setMsg({ tipo: "erro", texto: e.message || "Não foi possível gerar o PDF do pedido" });
      setTimeout(function () { setMsg(null); }, 4000);
    }).finally(function () { setBaixandoPdfPedido(false); });
  };

  var anexarFichaAssinada = function (e) {
    var ficheiro = e.target.files && e.target.files[0];
    if (!ficheiro || !pedidoDetalhe) return;
    var formData = new FormData();
    formData.append("ficheiro", ficheiro);
    setAnexandoAssinado(true);
    api.upload("/api/pedidos/" + pedidoDetalhe.id + "/documento-assinado", formData).then(function () {
      return api.get("/api/pedidos/" + pedidoDetalhe.id);
    }).then(function (data) {
      if (data && data.dados) {
        setPedidoDetalhe(data.dados);
        var atualizado = data.dados.dados;
        if (typeof atualizado === "string") {
          try { atualizado = JSON.parse(atualizado); } catch (e) { atualizado = {}; }
        }
        if (atualizado && atualizado.parcelas) setParcelasCredito(String(atualizado.parcelas));
      }
      setMsg({ tipo: "sucesso", texto: "Ficha assinada anexada. Já pode aprovar o crédito." });
      setTimeout(function () { setMsg(null); }, 4000);
    }).catch(function (err) {
      setMsg({ tipo: "erro", texto: err.message || "Erro ao anexar a ficha assinada" });
      setTimeout(function () { setMsg(null); }, 4000);
    }).finally(function () {
      setAnexandoAssinado(false);
      e.target.value = "";
    });
  };

  var handleVerDetalhe = function (pedido) {
    api.get("/api/pedidos/" + pedido.id).then(function (data) {
      if (data && data.dados) {
        setPedidoDetalhe(data.dados);
        setShowDetalhe(true);
        setComentario("");
        var dadosPedido = data.dados.dados;
        if (typeof dadosPedido === "string") {
          try { dadosPedido = JSON.parse(dadosPedido); } catch (e) { dadosPedido = {}; }
        }
        setParcelasCredito(dadosPedido && dadosPedido.parcelas ? String(dadosPedido.parcelas) : "");
        carregarPrevia(data.dados);
      }
    }).catch(function () {});
  };

  // Rotulo da accao nos pedidos de mensagens de confirmacao.
  var rotuloDecisao = function (estado) {
    if (estado === "aprovado") return "aprovado";
    if (estado === "rejeitado") return "rejeitado";
    return "marcado como em análise";
  };

  var confirmarDecisao = function (estado) {
    if (!pedidoDetalhe) return;
    setMsg(null);
    if (estado === "rejeitado" && !String(comentario || "").trim()) {
      setMsg({ tipo: "erro", texto: "Indique o parecer/motivo antes de rejeitar." });
      setTimeout(function () { setMsg(null); }, 4000);
      return;
    }
    var dadosDecisao = pedidoDetalhe.dados;
    if (typeof dadosDecisao === "string") {
      try { dadosDecisao = JSON.parse(dadosDecisao); } catch (e) { dadosDecisao = {}; }
    }
    if (estado === "aprovado" && pedidoDetalhe.tipo === "credito" && !(dadosDecisao && dadosDecisao.documento_assinado)) {
      setMsg({ tipo: "erro", texto: "Anexe a ficha de crédito assinada antes de aprovar" });
      setTimeout(function () { setMsg(null); }, 4000);
      return;
    }
    var corpo = {
      estado: estado,
      comentario: comentario || null,
    };
    if (pedidoDetalhe.tipo === "credito" && parcelasCredito) {
      corpo.dadosCredito = { parcelas: parcelasCredito };
    }
    setDecidindo(true);
    api.put("/api/pedidos/" + pedidoDetalhe.id + "/estado", corpo).then(function () {
      setShowDetalhe(false);
      setPedidoDetalhe(null);
      setMsg({ tipo: "sucesso", texto: "Pedido " + rotuloDecisao(estado) + " com sucesso" });
      carregar(paginacao.pagina);
      carregarStats();
      setTimeout(function () { setMsg(null); }, 3000);
    }).catch(function (err) {
      setMsg({ tipo: "erro", texto: err.message || "Erro ao processar" });
    }).finally(function () { setDecidindo(false); });
  };

  // Aceitar o pedido sem decidir ainda: passa a "processando" e o colaborador
  // ve que alguem ja esta a tratar dele. Faz-se direto da lista, sem abrir o
  // detalhe, porque e uma accao de um clique sem comentario obrigatorio.
  var marcarProcessando = function (pedido) {
    setMsg(null);
    api.put("/api/pedidos/" + pedido.id + "/estado", { estado: "processando" })
      .then(function () {
        setMsg({ tipo: "sucesso", texto: "Pedido " + rotuloDecisao("processando") });
        carregar(paginacao.pagina);
        carregarStats();
        setTimeout(function () { setMsg(null); }, 3000);
      })
      .catch(function (err) {
        setMsg({ tipo: "erro", texto: err.message || "Erro ao marcar o pedido" });
      });
  };

  var handleEliminar = function () {
    api.delete("/api/pedidos/" + confirmDelete.id).then(function () {
      setConfirmDelete({ open: false, id: null, titulo: "" });
      setMsg({ tipo: "sucesso", texto: "Pedido eliminado com sucesso" });
      carregar(1);
      carregarStats();
      setTimeout(function () { setMsg(null); }, 3000);
    }).catch(function (err) {
      setMsg({ tipo: "erro", texto: err.message || "Erro ao eliminar pedido" });
      setTimeout(function () { setMsg(null); }, 3000);
    });
  };

  // Baixar o comprovativo anexado ao pedido (o ficheiro vem pelo backend com
  // Content-Disposition: attachment, por isso fica guardado no computador).
  var baixarDocumento = function (pedido) {
    if (!pedido || !pedido.documento) return;
    setBaixandoDoc(true);
    setMsg(null);
    api.downloadFile("/api/pedidos/" + pedido.id + "/documento", "comprovativo-" + (pedido.tipo || "documento") + extensaoDoDocumento(pedido.documento))
      .then(function () {
        setMsg({ tipo: "sucesso", texto: "Documento descarregado" });
        setTimeout(function () { setMsg(null); }, 3000);
      })
      .catch(function (err) {
        setMsg({ tipo: "erro", texto: err.message || "Erro ao descarregar o documento" });
      })
      .finally(function () { setBaixandoDoc(false); });
  };

  var dadosDetalhe = pedidoDetalhe ? (pedidoDetalhe.dados || {}) : {};
  var documento = pedidoDetalhe ? (pedidoDetalhe.documento || "") : "";
  var docEhImagem = /\.(jpg|jpeg|png|gif|webp)$/i.test(documento);
  var docEhPdf = /\.pdf$/i.test(documento);

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmDelete.open}
        titulo="Eliminar Pedido"
        mensagem={"Tem certeza que deseja eliminar o pedido \"" + confirmDelete.titulo + "\"? Esta acção nao pode ser desfeita."}
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={handleEliminar}
        onCancel={function () { setConfirmDelete({ open: false, id: null, titulo: "" }); }}
      />

      <div>
        <h1 className="text-[20px] font-semibold text-on-surface">Pedidos dos Colaboradores</h1>
        <p className="text-[13px] text-outline mt-0.5">Gerir pedidos de férias, adiantamentos, justificações e cartas</p>
      </div>

      {msg && (
        <div className={"text-[13px] font-medium p-3 rounded-lg " + (msg.tipo === "sucesso" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
          {msg.texto}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-surface-card rounded-xl border border-outline-variant p-4">
          <p className="text-[11px] font-semibold text-outline uppercase tracking-wide">Pendentes</p>
          <p className="text-[22px] font-bold text-amber-600 mt-1">{stats.pendentes}</p>
        </div>
        <div className="bg-surface-card rounded-xl border border-outline-variant p-4">
          <p className="text-[11px] font-semibold text-outline uppercase tracking-wide">Em análise</p>
          <p className="text-[22px] font-bold text-blue-600 mt-1">{stats.processando}</p>
        </div>
        <div className="bg-surface-card rounded-xl border border-outline-variant p-4">
          <p className="text-[11px] font-semibold text-outline uppercase tracking-wide">Aprovados</p>
          <p className="text-[22px] font-bold text-green-600 mt-1">{stats.aprovados}</p>
        </div>
        <div className="bg-surface-card rounded-xl border border-outline-variant p-4">
          <p className="text-[11px] font-semibold text-outline uppercase tracking-wide">Rejeitados</p>
          <p className="text-[22px] font-bold text-red-600 mt-1">{stats.rejeitados}</p>
        </div>
        <div className="bg-surface-card rounded-xl border border-outline-variant p-4">
          <p className="text-[11px] font-semibold text-outline uppercase tracking-wide">Total</p>
          <p className="text-[22px] font-bold text-on-surface mt-1">{stats.total}</p>
        </div>
      </div>

      <div className="bg-surface-card rounded-xl border border-outline-variant">
        <div className="p-4 border-b border-outline-variant/30">
          <div className="flex flex-col md:flex-row gap-3">
            <LiveSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Pesquisar pedidos..."
              loading={loading}
              className="flex-1"
            />
            <select
              value={filtroEstado}
              onChange={function (e) { setFiltroEstado(e.target.value); }}
              className="px-3 py-2 rounded-lg border border-outline-variant text-[13px] text-on-surface focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-colors"
            >
              <option value="">Todos os estados</option>
              <option value="pendente">Pendente</option>
              <option value="processando">Em análise</option>
              <option value="aprovado">Aprovado</option>
              <option value="rejeitado">Rejeitado</option>
            </select>
            <select
              value={filtroTipo}
              onChange={function (e) { setFiltroTipo(e.target.value); }}
              className="px-3 py-2 rounded-lg border border-outline-variant text-[13px] text-on-surface focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-colors"
            >
              <option value="">Todos os tipos</option>
              <option value="ferias">Férias</option>
              <option value="adiantamento">Adiantamento</option>
              <option value="justificacao">Justificação</option>
              <option value="aumento">Aumento</option>
              <option value="dispensa">Dispensa</option>
              <option value="licenca">Licença</option>
              <option value="credito">Crédito</option>
              <option value="carta">Carta/Declaração</option>
            </select>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          {loading && pedidos.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-outline">A carregar...</div>
          ) : pedidos.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-outline">Sem pedidos</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-surface-container border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-on-surface-variant uppercase">Colaborador</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-on-surface-variant uppercase">Tipo</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-on-surface-variant uppercase">Título</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-on-surface-variant uppercase">Estado</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-on-surface-variant uppercase">Quando</th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold text-on-surface-variant uppercase text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {pedidos.map(function (p) {
                  var colab = p.colaborador || {};
                  return (
                    <tr key={p.id} className="hover:bg-surface-container/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="text-[13px] font-medium text-on-surface">{colab.nome_completo || "—"}</p>
                        <p className="text-[11px] text-outline">{colab.numero_colaborador || ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[12px] text-on-surface-variant">{TIPO_LABELS[p.tipo] || p.tipo}</span>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-on-surface font-medium max-w-[200px] truncate">{p.titulo}</td>
                      <td className="px-4 py-3">
                        <span className={"text-[11px] font-semibold px-2 py-0.5 rounded-full " + estadoClasses(p.estado)}>
                          {estadoLabel(p.estado)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-outline">{timeAgo(p.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={function () { baixarPdfPedido(p); }}
                            disabled={baixandoPdfPedido}
                            title="Descarregar PDF do pedido"
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-primary hover:bg-primary/5 transition-colors disabled:opacity-50"
                          >
                            PDF
                          </button>
                          <button
                            onClick={function () { handleVerDetalhe(p); }}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                          >
                            Ver
                          </button>
                          <button
                            onClick={function () { setConfirmDelete({ open: true, id: p.id, titulo: p.titulo }); }}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-red-500 hover:bg-red-50 transition-colors"
                          >
                            Eliminar
                          </button>
                          {p.estado === "pendente" && (
                            <button
                              onClick={function () { marcarProcessando(p); }}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-blue-600 hover:bg-blue-50 transition-colors"
                            >
                              Analisar
                            </button>
                          )}
                          {(p.estado === "pendente" || p.estado === "processando") && (
                            <>
                              <button
                                onClick={function () { handleVerDetalhe(p); }}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-green-600 hover:bg-green-50 transition-colors"
                              >
                                Aprovar
                              </button>
                              <button
                                onClick={function () { handleVerDetalhe(p); }}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-red-500 hover:bg-red-50 transition-colors"
                              >
                                Rejeitar
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!loading && pedidos.length > 0 && (
          <div className="md:hidden divide-y divide-outline-variant/30">
            {pedidos.map(function (p) {
              var colab = p.colaborador || {};
              return (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-on-surface leading-tight">{p.titulo}</p>
                      <p className="text-[11px] text-outline mt-0.5">
                        {colab.nome_completo || "—"} · {TIPO_LABELS[p.tipo] || p.tipo}
                      </p>
                    </div>
                    <span className={"text-[11px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 " + estadoClasses(p.estado)}>
                      {estadoLabel(p.estado)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-outline">{timeAgo(p.createdAt)}</span>
                    <div className="flex flex-wrap gap-1 ml-auto">
                      <button
                        onClick={function () { baixarPdfPedido(p); }}
                        disabled={baixandoPdfPedido}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-primary border border-primary/30 hover:bg-primary/5 transition-colors disabled:opacity-50"
                      >
                        PDF
                      </button>
                      <button
                        onClick={function () { handleVerDetalhe(p); }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-primary border border-primary/30 hover:bg-primary/5 transition-colors"
                      >
                        Ver detalhe
                      </button>
                      {p.estado === "pendente" && (
                        <button
                          onClick={function () { marcarProcessando(p); }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-blue-600 border border-blue-200 hover:bg-blue-50 transition-colors"
                        >
                          Analisar
                        </button>
                      )}
                      {(p.estado === "pendente" || p.estado === "processando") && (
                        <button
                          onClick={function () { handleVerDetalhe(p); }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-green-600 border border-green-200 hover:bg-green-50 transition-colors"
                        >
                          Aprovar
                        </button>
                      )}
                      <button
                        onClick={function () { setConfirmDelete({ open: true, id: p.id, titulo: p.titulo }); }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-red-500 border border-red-200 hover:bg-red-50 transition-colors"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {paginacao.total_paginas > 1 && (
          <div className="p-4 border-t border-outline-variant/30 flex items-center justify-between">
            <p className="text-[12px] text-outline">
              Página {paginacao.pagina} de {paginacao.total_paginas} ({paginacao.total} pedidos)
            </p>
            <div className="flex gap-1">
              <button
                disabled={paginacao.pagina <= 1}
                onClick={function () { carregar(paginacao.pagina - 1); }}
                className="px-3 py-1 rounded-lg border border-outline-variant text-[12px] text-on-surface-variant hover:bg-surface-container disabled:opacity-30 transition-colors"
              >
                Anterior
              </button>
              <button
                disabled={paginacao.pagina >= paginacao.total_paginas}
                onClick={function () { carregar(paginacao.pagina + 1); }}
                className="px-3 py-1 rounded-lg border border-outline-variant text-[12px] text-on-surface-variant hover:bg-surface-container disabled:opacity-30 transition-colors"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>

      {showDetalhe && pedidoDetalhe && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="fixed inset-0 bg-black/30" onClick={function () { setShowDetalhe(false); }} />
          <div className="relative bg-surface-card shadow-xl w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-xl">
            <div className="sticky top-0 bg-surface-card border-b border-outline-variant/30 px-5 py-4 flex items-center justify-between rounded-t-2xl sm:rounded-t-xl">
              <h3 className="text-[15px] font-semibold text-on-surface">Detalhe do Pedido</h3>
              <button onClick={function () { setShowDetalhe(false); }} className="text-outline hover:text-on-surface-variant text-[14px]">
                Fechar
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-[11px] text-outline uppercase tracking-wide">Título</p>
                <p className="text-[15px] font-semibold text-on-surface mt-0.5">{pedidoDetalhe.titulo}</p>
                <p className="text-[12px] text-outline">{TIPO_LABELS[pedidoDetalhe.tipo] || pedidoDetalhe.tipo}</p>
              </div>

              <button
                type="button"
                onClick={function () { baixarPdfPedido(pedidoDetalhe); }}
                disabled={baixandoPdfPedido}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-primary text-white text-[13px] font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">{baixandoPdfPedido ? "hourglass_empty" : "download"}</span>
                {baixandoPdfPedido ? "A gerar PDF..." : "Descarregar PDF do pedido"}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide">Colaborador</p>
                  <p className="text-[13px] font-medium text-on-surface mt-0.5">{(pedidoDetalhe.colaborador || {}).nome_completo || "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide">Estado</p>
                  <span className={"inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full mt-0.5 " + estadoClasses(pedidoDetalhe.estado)}>
                    {estadoLabel(pedidoDetalhe.estado)}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide">Criado em</p>
                  <p className="text-[13px] text-on-surface-variant mt-0.5">{formatDate(pedidoDetalhe.createdAt)}</p>
                </div>
                {pedidoDetalhe.responded_at && (
                  <div>
                    <p className="text-[11px] text-outline uppercase tracking-wide">Respondido em</p>
                    <p className="text-[13px] text-on-surface-variant mt-0.5">{formatDate(pedidoDetalhe.responded_at)}</p>
                  </div>
                )}
              </div>

              {pedidoDetalhe.descricao && (
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide">Descrição</p>
                  <p className="text-[13px] text-on-surface-variant mt-0.5">{pedidoDetalhe.descricao}</p>
                </div>
              )}

              {documento && (
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide mb-1">Documento Anexo</p>
                  {docLoading ? (
                    <div className="flex items-center justify-center h-40 rounded-lg border border-outline-variant bg-surface-container-low">
                      <div className="w-7 h-7 border-4 border-outline-variant border-t-primary rounded-full animate-spin" />
                    </div>
                  ) : docErro ? (
                    <div className="flex items-center gap-2 p-3 rounded-lg badge-danger border border-error/10">
                      <span className="material-symbols-outlined text-[18px]">error</span>
                      <span className="text-[12px] font-medium">{docErro}</span>
                    </div>
                  ) : docUrl && docEhImagem ? (
                    <img src={docUrl} alt="Documento" className="max-w-full max-h-64 rounded-lg border border-outline-variant object-contain" />
                  ) : docUrl && docEhPdf ? (
                    <iframe src={docUrl} className="w-full h-64 rounded-lg border border-outline-variant" title="Documento" />
                  ) : (
                    <button
                      type="button"
                      onClick={function () { abrirDocumentoNovaAba(pedidoDetalhe); }}
                      className="inline-flex items-center gap-1 text-[13px] text-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[16px]">description</span> Abrir documento
                    </button>
                  )}
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <button
                      type="button"
                      onClick={function () { baixarDocumento(pedidoDetalhe); }}
                      disabled={baixandoDoc}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-white text-[12px] font-semibold hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[16px]">{baixandoDoc ? "hourglass_empty" : "download"}</span>
                      {baixandoDoc ? "A baixar..." : "Baixar documento"}
                    </button>
                    <button
                      type="button"
                      onClick={function () { abrirDocumentoNovaAba(pedidoDetalhe); }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant/50 text-[12px] font-semibold text-on-surface-variant hover:bg-black/5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">open_in_new</span> Abrir em nova aba
                    </button>
                  </div>
                </div>
              )}

              {pedidoDetalhe.tipo === "ferias" && dadosDetalhe.data_inicio && (
                <div className="grid grid-cols-2 gap-3">
                  {dadosDetalhe.tipo_ferias && (
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Tipo</p>
                      <p className="text-[13px] text-on-surface-variant mt-0.5">{dadosDetalhe.tipo_ferias}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] text-outline uppercase tracking-wide">Data Início</p>
                    <p className="text-[13px] text-on-surface-variant mt-0.5">{formatDate(dadosDetalhe.data_inicio)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-outline uppercase tracking-wide">Data Fim</p>
                    <p className="text-[13px] text-on-surface-variant mt-0.5">{formatDate(dadosDetalhe.data_fim)}</p>
                  </div>
                  {dadosDetalhe.dias && (
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Total Dias</p>
                      <p className="text-[13px] text-on-surface-variant mt-0.5">{dadosDetalhe.dias} dia(s)</p>
                    </div>
                  )}
                </div>
              )}

              {pedidoDetalhe.tipo === "dispensa" && (dadosDetalhe.data_inicio || dadosDetalhe.data_fim) && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Data Início</p>
                      <p className="text-[13px] text-on-surface-variant mt-0.5">{formatDate(dadosDetalhe.data_inicio)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Data Fim</p>
                      <p className="text-[13px] text-on-surface-variant mt-0.5">{formatDate(dadosDetalhe.data_fim || dadosDetalhe.data_inicio)}</p>
                    </div>
                    {(dadosDetalhe.periodo_dia === "manha" || dadosDetalhe.periodo_dia === "tarde" || dadosDetalhe.periodo_dia === "horas") && (
                      <div>
                        <p className="text-[11px] text-outline uppercase tracking-wide">Período</p>
                        <p className="text-[13px] text-on-surface-variant mt-0.5">
                          {dadosDetalhe.periodo_dia === "manha"
                            ? "Meio dia (manhã)"
                            : dadosDetalhe.periodo_dia === "tarde"
                              ? "Meio dia (tarde)"
                              : "Por horas — " + (Number(dadosDetalhe.horas || dadosDetalhe.horas_dispensa || 0)) + " hora(s)" + (dadosDetalhe.hora_inicio ? " a partir das " + String(dadosDetalhe.hora_inicio).slice(0, 5) : "")}
                        </p>
                      </div>
                    )}
                    {dadosDetalhe.numero_dias && (
                      <div>
                        <p className="text-[11px] text-outline uppercase tracking-wide">Total Dias</p>
                        <p className="text-[13px] text-on-surface-variant mt-0.5">{dadosDetalhe.numero_dias} dia(s)</p>
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-on-surface-variant/70 bg-surface-container rounded-lg px-3 py-2">
                    Ao aprovar, as saídas antecipadas deste período ficam justificadas automaticamente no Banco de Horas.
                  </p>
                  <button
                    type="button"
                    onClick={baixarFichaDispensa}
                    disabled={baixandoFichaDispensa}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-white text-[12px] font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">{baixandoFichaDispensa ? "hourglass_empty" : "download"}</span>
                    {baixandoFichaDispensa ? "A gerar..." : "Descarregar ficha de dispensa"}
                  </button>
                </div>
              )}

              {pedidoDetalhe.tipo === "carta" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Tipo de carta</p>
                      <p className="text-[13px] text-on-surface-variant mt-0.5">{TIPOS_CARTA_LABELS[dadosDetalhe.tipo_carta] || "Declaração"}</p>
                    </div>
                    {dadosDetalhe.destinatario && (
                      <div>
                        <p className="text-[11px] text-outline uppercase tracking-wide">Destinatário</p>
                        <p className="text-[13px] text-on-surface-variant mt-0.5">{dadosDetalhe.destinatario}</p>
                      </div>
                    )}
                    {dadosDetalhe.finalidade && (
                      <div className="col-span-2">
                        <p className="text-[11px] text-outline uppercase tracking-wide">Finalidade</p>
                        <p className="text-[13px] text-on-surface-variant mt-0.5">{dadosDetalhe.finalidade}</p>
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-on-surface-variant/70 bg-surface-container rounded-lg px-3 py-2">
                    O PDF inclui os dados do colaborador, os dados do pedido e o campo de assinatura do responsável. Mostra sempre o estado atual do pedido.
                  </p>
                </div>
              )}

              {pedidoDetalhe.tipo === "adiantamento" && dadosDetalhe.valor && (
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide">Valor</p>
                  <p className="text-[15px] font-semibold text-on-surface mt-0.5">{Number(dadosDetalhe.valor).toLocaleString("pt-AO")} AOA</p>
                </div>
              )}

              {pedidoDetalhe.tipo === "credito" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Montante pedido</p>
                      <p className="text-[15px] font-semibold text-on-surface mt-0.5">{Number(dadosDetalhe.valor || 0).toLocaleString("pt-AO", { minimumFractionDigits: 2 })} AOA</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Parcelas</p>
                      <p className="text-[15px] font-semibold text-on-surface mt-0.5">{dadosDetalhe.parcelas || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Prestação mensal</p>
                      <p className="text-[13px] font-medium text-on-surface-variant mt-0.5">
                        {Number(parcelasCredito && Number(dadosDetalhe.valor) > 0 ? Number(dadosDetalhe.valor) / Number(parcelasCredito) : (dadosDetalhe.prestacao_mensal || 0)).toFixed(2)} AOA
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Limite (30%)</p>
                      <p className="text-[13px] font-medium text-on-surface-variant mt-0.5">
                        {Number((dadosDetalhe.elegibilidade || {}).limite_mensal || 0).toFixed(2)} AOA
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Faltas (60 dias)</p>
                      <p className="text-[13px] font-medium text-on-surface-variant mt-0.5">{(dadosDetalhe.elegibilidade || {}).faltas_60d ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-outline uppercase tracking-wide">Atrasos (60 dias)</p>
                      <p className="text-[13px] font-medium text-on-surface-variant mt-0.5">{(dadosDetalhe.elegibilidade || {}).atrasos_60d ?? "—"}</p>
                    </div>
                  </div>

                  {(pedidoDetalhe.estado === "pendente" || pedidoDetalhe.estado === "processando") && (
                    <>
                      <div className="bg-surface-container rounded-lg p-3">
                        <label htmlFor="parcelas-credito" className="text-[11px] font-medium text-on-surface-variant block mb-1">Parcelas definidas pelo RH</label>
                        <input
                          id="parcelas-credito"
                          type="number"
                          min="1"
                          value={parcelasCredito}
                          onChange={function (e) { setParcelasCredito(e.target.value); }}
                          className="w-full px-3 py-2 rounded-lg border border-outline-variant text-[13px] text-on-surface focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-colors"
                        />
                        <p className="text-[11px] text-outline mt-1">Ao aprovar, a prestação é recalculada com este número de parcelas.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={baixarFichaCredito}
                          disabled={baixandoFicha}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-white text-[12px] font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]">{baixandoFicha ? "hourglass_empty" : "download"}</span>
                          {baixandoFicha ? "A gerar..." : "Descarregar ficha"}
                        </button>
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant cursor-pointer hover:bg-black/5 transition-colors">
                          <span className="material-symbols-outlined text-[16px]">upload_file</span>
                          {anexandoAssinado ? "A anexar..." : "Carregar ficha assinada"}
                          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={anexarFichaAssinada} disabled={anexandoAssinado} />
                        </label>
                      </div>
                    </>
                  )}

                  <div className={"rounded-lg px-3 py-2 text-[12px] border " + (dadosDetalhe.documento_assinado ? "bg-green-50 border-green-200 text-green-700" : "bg-amber-50 border-amber-200 text-amber-700")}>
                    {dadosDetalhe.documento_assinado ? (
                      <>
                        <span className="font-semibold">Ficha assinada anexada</span>
                        {" — "}
                        <a href={api.urlComToken(dadosDetalhe.documento_assinado)} target="_blank" rel="noopener noreferrer" className="underline">abrir documento</a>
                        {dadosDetalhe.documento_assinado_em && <span> · {formatDate(dadosDetalhe.documento_assinado_em)}</span>}
                      </>
                    ) : (
                      <span className="font-semibold">A ficha assinada é obrigatória para aprovar o crédito.</span>
                    )}
                  </div>
                </div>
              )}

              {pedidoDetalhe.comentario && (
                <div>
                  <p className="text-[11px] text-outline uppercase tracking-wide">Comentário</p>
                  <p className="text-[13px] text-on-surface-variant mt-0.5">{pedidoDetalhe.comentario}</p>
                </div>
              )}

              {(pedidoDetalhe.estado === "pendente" || pedidoDetalhe.estado === "processando") && (
                <div className="pt-3 border-t border-outline-variant/30">
                  {pedidoDetalhe.estado === "processando" && (
                    <p className="text-[12px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mb-3">
                      Este pedido já está em análise. Confirma aqui a decisão final.
                    </p>
                  )}
                  <div className="mb-3">
                    <label className="text-[11px] font-medium text-on-surface-variant block mb-1">
                      Parecer / observação <span className="text-outline">(obrigatório ao rejeitar)</span>
                    </label>
                    <textarea
                      value={comentario}
                      onChange={function (e) { setComentario(e.target.value); }}
                      rows={2}
                      placeholder="Escreva o parecer ou motivo da decisão..."
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant text-[13px] text-on-surface focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-colors resize-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={function () { confirmarDecisao("aprovado"); }}
                      disabled={decidindo}
                      className="flex-1 py-2 rounded-lg bg-green-600 text-white text-[13px] font-medium hover:bg-green-700 transition-colors disabled:opacity-40"
                    >
                      {decidindo ? "..." : "Aprovar"}
                    </button>
                    <button
                      onClick={function () { confirmarDecisao("rejeitado"); }}
                      disabled={decidindo}
                      className="flex-1 py-2 rounded-lg bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 transition-colors disabled:opacity-40"
                    >
                      {decidindo ? "..." : "Rejeitar"}
                    </button>
                  </div>
                  {pedidoDetalhe.estado === "pendente" && (
                    <button
                      onClick={function () { confirmarDecisao("processando"); }}
                      disabled={decidindo}
                      className="mt-2 w-full py-2 rounded-lg border border-blue-200 text-blue-700 text-[13px] font-medium hover:bg-blue-50 transition-colors disabled:opacity-40"
                    >
                      {decidindo ? "..." : "Aceitar e deixar em análise"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
