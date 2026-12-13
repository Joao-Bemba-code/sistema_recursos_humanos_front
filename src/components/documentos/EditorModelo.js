"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

var CATEGORIAS_PADRAO = [
  { chave: "oficio", label: "Ofício / Expediente" },
  { chave: "declaracao", label: "Declaração / Certificado" },
  { chave: "comunicado", label: "Comunicado / Circular" },
  { chave: "plano", label: "Plano / Planeamento" },
  { chave: "contrato", label: "Contrato / Adenda" },
  { chave: "certificado", label: "Certificado" },
  { chave: "outro", label: "Outro" },
];

var CORPO_PADRAO =
  "<h1>Título do documento</h1>" +
  "<p>Escreva aqui o texto fixo do documento. Pode usar negrito, listas, tabelas e imagens.</p>" +
  "<p>Para inserir dados automáticos, coloque o cursor no texto e clique numa variável da lista à direita, por exemplo {{colaborador.nome_completo}}.</p>";

var CABECALHO_PADRAO =
  '<div style="text-align:center">' +
  "<div><strong>{{empresa.nome}}</strong></div>" +
  "<div>{{unidade.codigo}} · {{departamento.nome}}</div>" +
  "<div>Ref.: {{documento.referencia}} · {{documento.data_curta}}</div>" +
  "</div>";

var RODAPE_PADRAO =
  "<div>{{empresa.nome}} · {{documento.referencia}} · Código de verificação: {{documento.hash_verificacao}}</div>";

var escaparRegex = function (s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// As imagens locais exigem token para serem visiveis no editor. Ao guardar,
// voltamos a deixar apenas o caminho limpo (sem token) na base de dados.
var limparTokens = function (html) {
  var base = escaparRegex(api.baseURL);
  var semBase = String(html || "").replace(new RegExp(base + "(/uploads/[^\"'?\\s]+)(\\?[^\"']*)?", "g"), "$1");
  // Caminhos relativos: remove o ?token=... que o editor acrescenta para
  // conseguir mostrar imagens autenticadas.
  return semBase.replace(/(\bsrc\s*=\s*["'])(\/uploads\/[^"'?]+)(?:\?[^"']*)?(["'])/gi, "$1$2$3");
};

var prepararParaEditor = function (html) {
  return String(html || "").replace(/src=(["'])(\/uploads\/[^"']+)\1/gi, function (todo, q, url) {
    return "src=" + q + api.urlComToken(url) + q;
  });
};

function BotaoFerramenta({ onClick, title, icon, texto }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={function (e) { e.preventDefault(); }}
      onClick={onClick}
      className="inline-flex items-center justify-center gap-1 h-8 min-w-8 px-2 rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-[12px] font-semibold"
    >
      {icon ? <span className="material-symbols-outlined text-[18px]">{icon}</span> : null}
      {texto || null}
    </button>
  );
}

export default function EditorModelo({ modelo, categorias, catalogo, onClose, onSaved, toast }) {
  var novo = !modelo || !modelo.id;
  var [form, setForm] = useState(function () {
    return {
      nome: modelo ? modelo.nome || "" : "",
      codigo: modelo ? modelo.codigo || "" : "",
      categoria: modelo ? modelo.categoria || "declaracao" : "declaracao",
      descricao: modelo ? modelo.descricao || "" : "",
      html: modelo ? modelo.html || CORPO_PADRAO : CORPO_PADRAO,
      cabecalho_html: modelo ? modelo.cabecalho_html || "" : CABECALHO_PADRAO,
      rodape_html: modelo ? modelo.rodape_html || "" : RODAPE_PADRAO,
      margens: modelo && modelo.margens ? Object.assign({ top: 25, right: 20, bottom: 20, left: 20 }, modelo.margens) : { top: 25, right: 20, bottom: 20, left: 20 },
      orientacao: modelo ? modelo.orientacao || "portrait" : "portrait",
      ativo: modelo ? modelo.ativo !== false : true,
      variaveis: modelo && modelo.variaveis ? modelo.variaveis : {},
    };
  });
  var [guardando, setGuardando] = useState(false);
  var [pesquisaVariavel, setPesquisaVariavel] = useState("");
  var [mostrarVariaveis, setMostrarVariaveis] = useState(true);
  var [imagemSelecionada, setImagemSelecionada] = useState(false);
  var [larguraImagem, setLarguraImagem] = useState("");
  var [tabelaAberta, setTabelaAberta] = useState(false);
  var [tabelaColunas, setTabelaColunas] = useState("3");
  var [tabelaLinhas, setTabelaLinhas] = useState("2");

  var auth = useAuth();
  var organizacao = auth && auth.utilizador ? auth.utilizador.organizacao : null;
  var logoEmpresa = organizacao && organizacao.logo_url ? organizacao.logo_url : "";

  var refCorpo = useRef(null);
  var refCabecalho = useRef(null);
  var refRodape = useRef(null);
  var activeArea = useRef("corpo");
  var ranges = useRef({});
  var imagemInput = useRef(null);
  var imagemRef = useRef(null);
  var imagemAreaRef = useRef("corpo");
  var carregou = useRef(false);

  var elementoDaArea = function (area) {
    if (area === "cabecalho") return refCabecalho.current;
    if (area === "rodape") return refRodape.current;
    return refCorpo.current;
  };

  var categoriasLista = Array.isArray(categorias) && categorias.length ? categorias : CATEGORIAS_PADRAO;

  // Preenche os editores apenas quando o modelo muda (nao em cada render,
  // para nao perder o cursor durante a escrita).
  useEffect(function () {
    if (refCorpo.current) refCorpo.current.innerHTML = prepararParaEditor(form.html);
    if (refCabecalho.current) refCabecalho.current.innerHTML = prepararParaEditor(form.cabecalho_html);
    if (refRodape.current) refRodape.current.innerHTML = prepararParaEditor(form.rodape_html);
    carregou.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelo && modelo.id]);

  var sincronizar = function (area) {
    var el = elementoDaArea(area);
    if (!el) return;
    var campo = area === "corpo" ? "html" : (area === "cabecalho" ? "cabecalho_html" : "rodape_html");
    var valor = el.innerHTML;
    setForm(function (prev) { var n = Object.assign({}, prev); n[campo] = valor; return n; });
  };

  var lembrarSelecao = function (area) {
    activeArea.current = area;
    if (!carregou.current) return;
    var sel = window.getSelection();
    var el = elementoDaArea(area);
    if (sel && sel.rangeCount && el && el.contains(sel.anchorNode)) {
      try { ranges.current[area] = sel.getRangeAt(0).cloneRange(); } catch (e) { /* ignorar */ }
    }
  };

  var focarArea = function (area) {
    var el = elementoDaArea(area);
    if (!el) return false;
    el.focus();
    var sel = window.getSelection();
    var r = ranges.current[area];
    if (r) {
      try { sel.removeAllRanges(); sel.addRange(r); } catch (e) { /* ignorar */ }
    } else {
      // Sem seleccao guardada (ex.: carregou uma imagem sem clicar antes no
      // documento): insere no fim da area em vez de no inicio.
      try {
        var fim = document.createRange();
        fim.selectNodeContents(el);
        fim.collapse(false);
        sel.removeAllRanges();
        sel.addRange(fim);
      } catch (e2) { /* ignorar */ }
    }
    activeArea.current = area;
    return true;
  };

  var executar = function (comando, valor) {
    focarArea(activeArea.current);
    try { document.execCommand(comando, false, valor); } catch (e) { /* ignorar */ }
    sincronizar(activeArea.current);
  };

  var inserirHtml = function (html) {
    var area = activeArea.current || "corpo";
    focarArea(area);
    var inserido = false;
    try { inserido = document.execCommand("insertHTML", false, html); } catch (e) { inserido = false; }
    if (!inserido) {
      var el = elementoDaArea(area);
      if (el) el.innerHTML += html;
    }
    sincronizar(area);
  };

  var inserirVariavel = function (chave) {
    inserirHtml("{{" + chave + "}}");
  };

  var urlVisivel = function (url) {
    var u = String(url || "");
    if (!u) return "";
    if (/^(https?:|data:|blob:)/i.test(u)) return u;
    // Caminho relativo: o rewrite do Next encaminha /uploads para a API. O
    // token na query e necessario porque <img> nao envia o header Authorization.
    var token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return u;
    return u + (u.indexOf("?") === -1 ? "?" : "&") + "token=" + encodeURIComponent(token);
  };

  var abrirSeletorImagem = function () {
    if (imagemInput.current) imagemInput.current.click();
  };

  var inserirLogoEmpresa = function () {
    if (!logoEmpresa) {
      if (toast) toast.addToast("error", "A empresa ainda não tem logótipo configurado. Carregue-o em Configurações → Organização.");
      return;
    }
    inserirHtml('<img src="' + urlVisivel(logoEmpresa) + '" alt="Logótipo da empresa" class="logo-empresa" style="height:22mm;width:auto" />');
    if (toast) toast.addToast("success", "Logótipo inserido. Clique na imagem para ajustar o tamanho.");
  };

  var selecionarImagem = function (e, area) {
    activeArea.current = area;
    var alvo = e.target;
    if (alvo && alvo.tagName === "IMG") {
      imagemRef.current = alvo;
      imagemAreaRef.current = area;
      var largura = String(alvo.style.width || "");
      setLarguraImagem(/mm$/i.test(largura) ? String(parseFloat(largura) || "") : "");
      setImagemSelecionada(true);
    } else if (imagemSelecionada) {
      imagemRef.current = null;
      setImagemSelecionada(false);
      setLarguraImagem("");
    }
  };

  var aplicarNaImagem = function (alteracao) {
    var img = imagemRef.current;
    if (!img) return;
    alteracao(img);
    sincronizar(imagemAreaRef.current);
  };

  var definirLarguraPercent = function (pct) {
    aplicarNaImagem(function (img) {
      img.style.width = pct + "%";
      img.style.height = "auto";
      img.style.maxWidth = "100%";
    });
    setLarguraImagem("");
  };

  var aplicarLarguraMm = function (valor) {
    setLarguraImagem(valor);
    var n = parseFloat(String(valor).replace(",", "."));
    if (!isFinite(n) || n <= 0) return;
    n = Math.min(Math.max(n, 5), 300);
    aplicarNaImagem(function (img) {
      img.style.width = n + "mm";
      img.style.height = "auto";
      img.style.maxWidth = "100%";
    });
  };

  var alinharImagem = function (modo) {
    aplicarNaImagem(function (img) {
      img.style.display = "block";
      if (modo === "centro") img.style.margin = "0 auto";
      else if (modo === "direita") img.style.margin = "0 0 0 auto";
      else img.style.margin = "0 auto 0 0";
    });
  };

  var reporTamanhoImagem = function () {
    aplicarNaImagem(function (img) {
      img.style.width = "";
      img.style.height = "";
      img.style.maxWidth = "100%";
    });
    setLarguraImagem("");
  };

  var removerImagem = function () {
    var img = imagemRef.current;
    if (!img) return;
    img.remove();
    sincronizar(imagemAreaRef.current);
    imagemRef.current = null;
    setImagemSelecionada(false);
    setLarguraImagem("");
  };

  var carregarImagem = async function (e) {
    var ficheiro = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!ficheiro) return;
    if (!/^image\//i.test(ficheiro.type)) {
      if (toast) toast.addToast("error", "Escolha um ficheiro de imagem");
      return;
    }
    try {
      var fd = new FormData();
      fd.append("ficheiro", ficheiro);
      fd.append("pasta", "documentos-modelos");
      var r = await api.upload("/api/upload", fd);
      var url = r && r.dados && r.dados.url;
      if (!url) throw new Error("O servidor não devolveu o ficheiro");
      inserirHtml('<img src="' + urlVisivel(url) + '" alt="" style="max-width:100%;height:auto" />');
      if (toast) toast.addToast("success", "Imagem inserida");
    } catch (err) {
      if (toast) toast.addToast("error", err.message || "Erro ao carregar a imagem");
    }
  };

  var inserirTabela = function () {
    setTabelaColunas("3");
    setTabelaLinhas("2");
    setTabelaAberta(true);
  };

  var confirmarTabela = function () {
    var colunas = parseInt(tabelaColunas, 10);
    var linhas = parseInt(tabelaLinhas, 10);
    if (!isFinite(colunas) || colunas < 1) colunas = 1;
    if (!isFinite(linhas) || linhas < 0) linhas = 0;
    colunas = Math.min(colunas, 12);
    linhas = Math.min(linhas, 60);
    var cabecalho = "";
    for (var c = 1; c <= colunas; c++) cabecalho += "<th>Coluna " + c + "</th>";
    var corpo = "";
    for (var l = 0; l < linhas; l++) {
      corpo += "<tr>";
      for (var c2 = 0; c2 < colunas; c2++) corpo += "<td>&nbsp;</td>";
      corpo += "</tr>";
    }
    inserirHtml("<table><thead><tr>" + cabecalho + "</tr></thead><tbody>" + corpo + "</tbody></table><p><br></p>");
    setTabelaAberta(false);
  };

  var inserirLink = function () {
    var url = window.prompt("Endereço do link (https://...)", "https://");
    if (!url) return;
    executar("createLink", url);
  };

  var guardar = async function () {
    if (!form.nome.trim()) { if (toast) toast.addToast("error", "Indique o nome do modelo"); return; }
    if (!form.codigo.trim()) { if (toast) toast.addToast("error", "Indique o código (ex.: RH-DEC)"); return; }
    var corpo = refCorpo.current ? refCorpo.current.innerHTML : form.html;
    if (!corpo || !String(corpo).replace(/<[^>]*>/g, "").trim()) {
      if (toast) toast.addToast("error", "O corpo do documento não pode estar vazio");
      return;
    }
    setGuardando(true);
    try {
      var payload = {
        nome: form.nome,
        codigo: form.codigo,
        categoria: form.categoria,
        descricao: form.descricao,
        html: limparTokens(corpo),
        cabecalho_html: limparTokens(refCabecalho.current ? refCabecalho.current.innerHTML : form.cabecalho_html),
        rodape_html: limparTokens(refRodape.current ? refRodape.current.innerHTML : form.rodape_html),
        margens: form.margens,
        orientacao: form.orientacao,
        ativo: form.ativo,
        variaveis: form.variaveis,
      };
      var r = novo
        ? await api.post("/api/documentos/templates", payload)
        : await api.put("/api/documentos/templates/" + modelo.id, payload);
      if (toast) toast.addToast("success", r.mensagem || "Modelo guardado");
      if (onSaved) onSaved(r.dados);
    } catch (e) {
      if (toast) toast.addToast("error", e.message || "Erro ao guardar o modelo");
    } finally {
      setGuardando(false);
    }
  };

  var grupos = useMemo(function () {
    var termo = pesquisaVariavel.trim().toLowerCase();
    var lista = Array.isArray(catalogo) ? catalogo : [];
    return lista.map(function (g) {
      var itens = (g.itens || []).filter(function (i) {
        if (!termo) return true;
        return (i.chave + " " + i.label).toLowerCase().indexOf(termo) !== -1;
      });
      return { grupo: g.grupo, itens: itens };
    }).filter(function (g) { return g.itens.length > 0; });
  }, [catalogo, pesquisaVariavel]);

  var atualizarMargem = function (lado, valor) {
    var n = parseInt(valor, 10);
    if (isNaN(n)) n = 0;
    n = Math.min(Math.max(n, 0), 60);
    setForm(function (prev) {
      var m = Object.assign({}, prev.margens);
      m[lado] = n;
      return Object.assign({}, prev, { margens: m });
    });
  };

  var largura = form.orientacao === "landscape" ? "297mm" : "210mm";
  var alturaMin = form.orientacao === "landscape" ? "210mm" : "297mm";

  return (
    <div className="fixed inset-0 z-[80] bg-background flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-outline-variant/30 bg-surface">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container" title="Fechar">
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-on-surface truncate">{novo ? "Novo modelo documental" : "Editar modelo: " + (modelo.nome || "")}</h2>
            <p className="text-[11px] text-on-surface-variant/60">Editor visual A4 · margens, cabeçalho, rodapé, imagens e variáveis</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={function () { setMostrarVariaveis(function (v) { return !v; }); }} className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant/40 text-[12px] font-semibold text-on-surface-variant hover:bg-surface-container">
            <span className="material-symbols-outlined text-[18px]">data_object</span>
            {mostrarVariaveis ? "Ocultar variáveis" : "Mostrar variáveis"}
          </button>
          <button type="button" onClick={guardar} disabled={guardando} className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-60">
            <span className={"material-symbols-outlined text-[18px] " + (guardando ? "animate-spin" : "")}>{guardando ? "progress_activity" : "save"}</span>
            {guardando ? "A guardar..." : "Guardar modelo"}
          </button>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex flex-wrap items-center gap-0.5 px-3 py-1.5 border-b border-outline-variant/20 bg-surface-container/30">
            <BotaoFerramenta onClick={function () { executar("undo"); }} title="Desfazer" icon="undo" />
            <BotaoFerramenta onClick={function () { executar("redo"); }} title="Refazer" icon="redo" />
            <span className="w-px h-5 bg-outline-variant/30 mx-1" />
            <BotaoFerramenta onClick={function () { executar("bold"); }} title="Negrito" texto="B" />
            <BotaoFerramenta onClick={function () { executar("italic"); }} title="Itálico" texto="I" />
            <BotaoFerramenta onClick={function () { executar("underline"); }} title="Sublinhado" texto="U" />
            <BotaoFerramenta onClick={function () { executar("strikeThrough"); }} title="Riscado" texto="S" />
            <span className="w-px h-5 bg-outline-variant/30 mx-1" />
            <BotaoFerramenta onClick={function () { executar("formatBlock", "<h1>"); }} title="Título" texto="H1" />
            <BotaoFerramenta onClick={function () { executar("formatBlock", "<h2>"); }} title="Subtítulo" texto="H2" />
            <BotaoFerramenta onClick={function () { executar("formatBlock", "<p>"); }} title="Parágrafo" texto="P" />
            <span className="w-px h-5 bg-outline-variant/30 mx-1" />
            <BotaoFerramenta onClick={function () { executar("insertUnorderedList"); }} title="Lista com marcas" icon="format_list_bulleted" />
            <BotaoFerramenta onClick={function () { executar("insertOrderedList"); }} title="Lista numerada" icon="format_list_numbered" />
            <BotaoFerramenta onClick={inserirTabela} title="Inserir tabela" icon="table" />
            <BotaoFerramenta onClick={abrirSeletorImagem} title="Carregar imagem do computador" icon="image" texto="Imagem" />
            <BotaoFerramenta onClick={inserirLogoEmpresa} title="Inserir logótipo da empresa" icon="add_photo_alternate" texto="Logótipo" />
            <BotaoFerramenta onClick={inserirLink} title="Inserir link" icon="link" />
            <span className="w-px h-5 bg-outline-variant/30 mx-1" />
            <BotaoFerramenta onClick={function () { executar("justifyLeft"); }} title="Alinhar à esquerda" icon="format_align_left" />
            <BotaoFerramenta onClick={function () { executar("justifyCenter"); }} title="Centrar" icon="format_align_center" />
            <BotaoFerramenta onClick={function () { executar("justifyRight"); }} title="Alinhar à direita" icon="format_align_right" />
            <BotaoFerramenta onClick={function () { executar("justifyFull"); }} title="Justificar" icon="format_align_justify" />
            <span className="w-px h-5 bg-outline-variant/30 mx-1" />
            <BotaoFerramenta onClick={function () { executar("insertHorizontalRule"); }} title="Linha horizontal" icon="horizontal_rule" />
            <BotaoFerramenta onClick={function () { executar("removeFormat"); }} title="Limpar formatação" icon="format_clear" />
            <input ref={imagemInput} type="file" accept="image/*" className="hidden" onChange={carregarImagem} />
          </div>

          <div className="flex-1 overflow-auto bg-[#e5e7eb] px-6 py-6">
            <div
              className="mx-auto bg-white shadow-2xl text-[#111]"
              style={{ width: largura, minHeight: alturaMin, paddingTop: form.margens.top + "mm", paddingRight: form.margens.right + "mm", paddingBottom: form.margens.bottom + "mm", paddingLeft: form.margens.left + "mm", fontSize: "11pt", lineHeight: 1.45, fontFamily: "Arial, Helvetica, sans-serif", display: "flex", flexDirection: "column" }}
            >
              <div
                ref={refCabecalho}
                contentEditable
                suppressContentEditableWarning
                onFocus={function () { lembrarSelecao("cabecalho"); }}
                onInput={function () { sincronizar("cabecalho"); }}
                onKeyUp={function () { lembrarSelecao("cabecalho"); }}
                onMouseUp={function () { lembrarSelecao("cabecalho"); }}
                onClick={function (e) { selecionarImagem(e, "cabecalho"); }}
                data-placeholder="Cabeçalho (opcional)"
                className="doc-editor-cabecalho outline-none border-b border-dashed border-gray-300 pb-2 mb-3 text-[8pt] leading-snug min-h-[10mm]"
                style={{ borderBottomColor: "#9ca3af" }}
              />
              <div
                ref={refCorpo}
                contentEditable
                suppressContentEditableWarning
                onFocus={function () { lembrarSelecao("corpo"); }}
                onInput={function () { sincronizar("corpo"); }}
                onKeyUp={function () { lembrarSelecao("corpo"); }}
                onMouseUp={function () { lembrarSelecao("corpo"); }}
                onClick={function (e) { selecionarImagem(e, "corpo"); }}
                data-placeholder="Escreva o corpo do documento..."
                className="doc-editor-corpo outline-none flex-1 min-h-[120mm]"
              />
              <div
                ref={refRodape}
                contentEditable
                suppressContentEditableWarning
                onFocus={function () { lembrarSelecao("rodape"); }}
                onInput={function () { sincronizar("rodape"); }}
                onKeyUp={function () { lembrarSelecao("rodape"); }}
                onMouseUp={function () { lembrarSelecao("rodape"); }}
                onClick={function (e) { selecionarImagem(e, "rodape"); }}
                data-placeholder="Rodapé (opcional)"
                className="doc-editor-rodape outline-none border-t border-dashed border-gray-400 pt-2 mt-4 text-[7.5pt] leading-snug text-gray-600 min-h-[8mm]"
                style={{ borderTopColor: "#9ca3af" }}
              />
            </div>
            <p className="text-center text-[11px] text-gray-500 mt-3">
              {form.orientacao === "landscape" ? "A4 horizontal" : "A4 vertical"} · margens {form.margens.top}/{form.margens.right}/{form.margens.bottom}/{form.margens.left} mm · o PDF é gerado na impressão (Ctrl+P)
            </p>
          </div>
        </div>

        <aside className="w-[330px] shrink-0 border-l border-outline-variant/30 bg-surface overflow-y-auto">
          <div className="p-4 space-y-4">
            <div>
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-on-surface-variant/70 mb-2">Identificação</h3>
              <div className="space-y-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Nome do modelo</label>
                  <input value={form.nome} onChange={function (e) { setForm(Object.assign({}, form, { nome: e.target.value })); }} placeholder="Declaração de Trabalho" className="w-full px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Código</label>
                    <input value={form.codigo} onChange={function (e) { setForm(Object.assign({}, form, { codigo: e.target.value.toUpperCase() })); }} placeholder="RH-DEC" className="w-full px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] uppercase focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Categoria</label>
                    <select value={form.categoria} onChange={function (e) { setForm(Object.assign({}, form, { categoria: e.target.value })); }} className="w-full px-2 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20">
                      {categoriasLista.map(function (c) { return <option key={c.chave} value={c.chave}>{c.label}</option>; })}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Descrição</label>
                  <textarea value={form.descricao} onChange={function (e) { setForm(Object.assign({}, form, { descricao: e.target.value })); }} rows={2} placeholder="Para que serve este modelo..." className="w-full px-3 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <label className="flex items-center gap-2 text-[12px] font-semibold text-on-surface cursor-pointer">
                  <input type="checkbox" checked={form.ativo} onChange={function (e) { setForm(Object.assign({}, form, { ativo: e.target.checked })); }} className="rounded border-outline-variant/50" />
                  Modelo activo (disponível para emissão)
                </label>
              </div>
            </div>

            <div className="border-t border-outline-variant/20 pt-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-on-surface-variant/70 mb-2">Página e margens</h3>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                  <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Orientação</label>
                  <select value={form.orientacao} onChange={function (e) { setForm(Object.assign({}, form, { orientacao: e.target.value })); }} className="w-full px-2 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px]">
                    <option value="portrait">Vertical</option>
                    <option value="landscape">Horizontal</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Papel</label>
                  <input value="A4" disabled className="w-full px-2 py-2 bg-surface-container border border-outline-variant/30 rounded-lg text-[13px] text-on-surface-variant/60" />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[["top", "Topo"], ["right", "Dir."], ["bottom", "Fundo"], ["left", "Esq."]].map(function (m) {
                  return (
                    <div key={m[0]}>
                      <label className="text-[10px] font-semibold text-on-surface-variant/70 block mb-1">{m[1]} (mm)</label>
                      <input type="number" min="0" max="60" value={form.margens[m[0]]} onChange={function (e) { atualizarMargem(m[0], e.target.value); }} className="w-full px-2 py-1.5 bg-background border border-outline-variant/40 rounded-lg text-[12px]" />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-outline-variant/20 pt-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wide text-on-surface-variant/70 mb-1.5">Imagens</h3>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onMouseDown={function (e) { e.preventDefault(); }} onClick={abrirSeletorImagem} className="inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border border-outline-variant/40 bg-background text-[12px] font-semibold text-on-surface hover:bg-surface-container">
                  <span className="material-symbols-outlined text-[17px]">upload</span>
                  Carregar
                </button>
                <button type="button" onMouseDown={function (e) { e.preventDefault(); }} onClick={inserirLogoEmpresa} disabled={!logoEmpresa} className="inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border border-outline-variant/40 bg-background text-[12px] font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed">
                  <span className="material-symbols-outlined text-[17px]">add_photo_alternate</span>
                  Logótipo
                </button>
              </div>

              {imagemSelecionada ? (
                <div className="mt-2.5 rounded-lg border border-primary/30 bg-primary/5 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-on-surface">Imagem selecionada</p>
                    <button type="button" onClick={removerImagem} className="text-[10px] font-semibold text-red-600 hover:underline">Remover</button>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-on-surface-variant/70 mb-1">Largura</p>
                    <div className="flex flex-wrap gap-1">
                      {[25, 50, 75, 100].map(function (pct) {
                        return (
                          <button key={pct} type="button" onClick={function () { definirLarguraPercent(pct); }} className="px-2 py-1 rounded-md border border-outline-variant/30 bg-background text-[11px] font-semibold text-on-surface-variant hover:border-primary/40 hover:text-primary">
                            {pct}%
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-semibold text-on-surface-variant/70 shrink-0">Ou mm</label>
                    <input type="number" min="5" max="300" value={larguraImagem} onChange={function (e) { aplicarLarguraMm(e.target.value); }} placeholder="automático" className="w-full px-2 py-1.5 bg-background border border-outline-variant/40 rounded-lg text-[12px]" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={function () { alinharImagem("esquerda"); }} title="Alinhar à esquerda" className="p-1.5 rounded-md border border-outline-variant/30 bg-background text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined text-[16px]">format_align_left</span></button>
                    <button type="button" onClick={function () { alinharImagem("centro"); }} title="Centrar imagem" className="p-1.5 rounded-md border border-outline-variant/30 bg-background text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined text-[16px]">format_align_center</span></button>
                    <button type="button" onClick={function () { alinharImagem("direita"); }} title="Alinhar à direita" className="p-1.5 rounded-md border border-outline-variant/30 bg-background text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined text-[16px]">format_align_right</span></button>
                    <button type="button" onClick={reporTamanhoImagem} className="ml-auto px-2 py-1 rounded-md border border-outline-variant/30 bg-background text-[10px] font-semibold text-on-surface-variant hover:text-primary">Tamanho original</button>
                  </div>
                </div>
              ) : null}
            </div>

            {mostrarVariaveis && (
              <div className="border-t border-outline-variant/20 pt-3">
                <h3 className="text-[12px] font-bold uppercase tracking-wide text-on-surface-variant/70 mb-1.5">Variáveis automáticas</h3>
                <p className="text-[11px] text-on-surface-variant/60 mb-2">Coloque o cursor no documento e clique para inserir. Os valores são preenchidos ao escolher o colaborador.</p>
                <div className="relative mb-2">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant/50 absolute left-2.5 top-1/2 -translate-y-1/2">search</span>
                  <input value={pesquisaVariavel} onChange={function (e) { setPesquisaVariavel(e.target.value); }} placeholder="Procurar variável..." className="w-full pl-8 pr-2 py-1.5 bg-background border border-outline-variant/40 rounded-lg text-[12px]" />
                </div>
                <div className="space-y-3">
                  {grupos.map(function (g) {
                    return (
                      <div key={g.grupo}>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant/50 mb-1">{g.grupo}</p>
                        <div className="flex flex-wrap gap-1">
                          {g.itens.map(function (i) {
                            return (
                              <button
                                key={i.chave}
                                type="button"
                                title={"{{" + i.chave + "}} — " + (i.exemplo || "")}
                                onMouseDown={function (e) { e.preventDefault(); }}
                                onClick={function () { inserirVariavel(i.chave); }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-outline-variant/30 bg-background text-[11px] text-on-surface-variant hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
                              >
                                {i.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {grupos.length === 0 && <p className="text-[11px] text-on-surface-variant/60">Nenhuma variável encontrada.</p>}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {tabelaAberta && (
        <div className="fixed inset-0 z-[90] bg-black/40 flex items-center justify-center p-4" onClick={function () { setTabelaAberta(false); }}>
          <div className="bg-surface rounded-xl shadow-2xl w-full max-w-sm p-4" onClick={function (e) { e.stopPropagation(); }}>
            <h3 className="text-[14px] font-bold text-on-surface mb-1">Inserir tabela</h3>
            <p className="text-[11px] text-on-surface-variant/60 mb-3">Escolha o número de colunas e de linhas do corpo (o cabeçalho é incluído automaticamente).</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Colunas</label>
                <input type="number" min="1" max="12" value={tabelaColunas} onChange={function (e) { setTabelaColunas(e.target.value); }} className="w-full px-2.5 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px]" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-on-surface-variant/70 block mb-1">Linhas</label>
                <input type="number" min="0" max="60" value={tabelaLinhas} onChange={function (e) { setTabelaLinhas(e.target.value); }} className="w-full px-2.5 py-2 bg-background border border-outline-variant/40 rounded-lg text-[13px]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button type="button" onClick={function () { setTabelaAberta(false); }} className="px-3 py-2 rounded-lg border border-outline-variant/40 text-[12px] font-semibold text-on-surface-variant hover:bg-surface-container">Cancelar</button>
              <button type="button" onClick={confirmarTabela} className="px-3 py-2 rounded-lg bg-primary text-white text-[12px] font-semibold hover:bg-primary/90">Inserir</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .doc-editor-corpo h1 { font-size: 15pt; font-weight: 700; text-align: center; text-transform: uppercase; margin: 0 0 4mm; }
        .doc-editor-corpo h2 { font-size: 11.5pt; font-weight: 700; margin: 5mm 0 2mm; }
        .doc-editor-corpo p { margin: 0 0 3mm; }
        .doc-editor-corpo ul, .doc-editor-corpo ol { margin: 0 0 3mm 5mm; padding: 0; }
        .doc-editor-corpo table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 9.5pt; }
        .doc-editor-corpo th, .doc-editor-corpo td { border: 0.3mm solid #555; padding: 2mm; vertical-align: top; }
        .doc-editor-corpo img, .doc-editor-cabecalho img, .doc-editor-rodape img { max-width: 100%; height: auto; cursor: pointer; }
        .doc-editor-corpo img:hover, .doc-editor-cabecalho img:hover, .doc-editor-rodape img:hover { outline: 2px dashed #2563eb; outline-offset: 2px; }
        .doc-editor-corpo:empty::before, .doc-editor-cabecalho:empty::before, .doc-editor-rodape:empty::before { content: attr(data-placeholder); color: #9ca3af; font-style: italic; }
        .doc-editor-corpo a { color: #2563eb; text-decoration: underline; }
      `}</style>
    </div>
  );
}
