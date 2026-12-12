"use client";

import { useState, useEffect, useRef } from "react";
import api from "@/lib/api";
import helpers from "@/lib/helpers";
import { ESTADOS_COLABORADOR, TIPOS_COLABORADOR, GENEROS, ESTADOS_CIVIS } from "@/lib/constants";
import { unidadesDoDepartamento, agruparUnidadesPorDepartamento } from "@/lib/unidades";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import LiveSearchInput from "@/components/ui/LiveSearchInput";
import DocumentosTab from "@/components/colaboradores/DocumentosTab";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";

var imageUrl = function (path) {
  if (!path) return "";
  var decoded = path.replace(/&#x2F;/g, "/").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
  if (decoded.startsWith("http")) return decoded;
  return api.baseURL + decoded;
};

// Nomes dos dias da semana (0=domingo ... 6=sabado, numeracao do getDay)
var NOME_DIA_SEMANA = { 0: "Domingo", 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado" };

// Converte "0,6" (dias_descanso) em "Sábado, Domingo" para mostrar na ficha
var formatarDescanso = function (texto) {
  var partes = String(texto || "").split(",");
  var nomes = [];
  for (var i = 0; i < partes.length; i++) {
    var n = parseInt(partes[i], 10);
    if (!isNaN(n) && NOME_DIA_SEMANA[n]) nomes.push(NOME_DIA_SEMANA[n]);
  }
  if (nomes.length === 0) nomes = ["Sábado", "Domingo"];
  return nomes.join(", ");
};

export default function ColaboradoresPage() {
  useEffect(() => {
    api.get("/api/unidades?page=1&limit=9999").then(function (data) {
      setUnidades((data && data.dados) || []);
    }).catch(function () {});
    api.get("/api/departamentos?limit=9999").then(function (data) {
      setDepartamentos((data && data.dados) || []);
    }).catch(function () {});
  }, []);

  var escolherDepartamento = function (id) {
    setFiltroDepartamento(id);
    if (id) {
      var permitidas = unidadesDoDepartamento(unidades, id).map(function (u) { return u.id; });
      if (filtroUnidade && permitidas.indexOf(filtroUnidade) === -1) setFiltroUnidade("");
    }
  };



  const defaultForm = {
    nome_completo: "", data_admissao: "", genero: "", estado_civil: "", nacionalidade: "Angolana",
    nif: "", bi: "", bi_validade: "", id_biometrico: "", telefone: "", email_pessoal: "",
    email_institucional: "", telefone_emergencia: "", tipo_colaborador: "Interno",
    unidade_negocio: "",
    unidade_id: "",
    estado: "Activo", endereco: "", cidade: "", provincia: "",
    data_nascimento: "", nome_curto: "",
    habilitacoes: "", formacao_academica: "", conta_bancaria: "", banco: "", iban: "",
    numero_seguranca_social: "", fotografia: "", curriculo: "", observacoes: "",
    dias_descanso: "0,6", documentos: [],
  };

  const abrirNovo = () => {
    setEditando(null);
    editandoRef.current = null;
    setForm({ ...defaultForm, documentos: [] });
    setAba("pessoal");
    setShowModal(true);
  };

  // Documentos gravados do colaborador. Sao carregados a parte para o
  // separador nao atrasar a abertura da ficha.
  const carregarDocumentosDoFormulario = async (c) => {
    if (!podeVerDocumentos) return;
    try {
      const res = await api.get(`/api/colaboradores/${c.id}/documentos`);
      var docs = (res && res.dados) ? res.dados : [];
      setForm(function (actual) {
        // Se entretanto o utilizador mudou de colaborador, ignora.
        if (!actual || (editandoRef.current && editandoRef.current.id !== c.id)) return actual;
        return Object.assign({}, actual, { documentos: docs });
      });
    } catch (e) {
      toast.addToast("error", e.message);
    }
  };

  const abrirEditar = (c) => {
    setEditando(c);
    editandoRef.current = c;
    var f = {};
    var keys = Object.keys(defaultForm);
    for (var i = 0; i < keys.length; i++) {
      f[keys[i]] = c[keys[i]] || defaultForm[keys[i]];
    }
    // Um rascunho fica "Inactivo" so por ainda nao ter sido concluido. Ao
    // abrir para concluir, mostramos o estado normal para nao ficar inactivo
    // por engano.
    if (c.rascunho) f.estado = "Activo";
    setForm(f);
    setAba("pessoal");
    setShowModal(true);
    carregarDocumentosDoFormulario(c);
  };

  // Confere os documentos antes de gravar: "A corrigir" exige motivo e
  // "Outro" exige tipo.
  const validarDocumentosDoFormulario = () => {
    var docs = Array.isArray(form.documentos) ? form.documentos : [];
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i];
      if (!d.ficheiro_url) continue;
      if (d.estado === "A corrigir" && !String(d.motivo_correcao || "").trim()) {
        toast.addToast("error", "Indique o motivo da correção do documento");
        setAba("documentos");
        return false;
      }
      if (d.categoria === "outro" && !String(d.tipo_documento || "").trim()) {
        toast.addToast("error", "Indique o tipo de cada documento adicional");
        setAba("documentos");
        return false;
      }
    }
    return true;
  };

  const guardar = async (e, modo) => {
    e.preventDefault();

    var eNovo = !editando;
    var eRascunho = modo === "rascunho";
    var eConcluir = modo === "concluir" || (!eNovo && editando.rascunho && modo !== "rascunho");

    if (eConcluir) {
      if (!form.data_admissao) {
        setAba("profissional");
        toast.addToast("error", "Preencha a Data de Admissão (separador Profissional)");
        return;
      }
      if (!String(form.nome_completo || "").trim()) {
        setAba("pessoal");
        toast.addToast("error", "Preencha o Nome Completo (separador Dados Pessoais)");
        return;
      }
    }

    if (!validarDocumentosDoFormulario()) return;

    var payload = Object.assign({}, form, { documentos: form.documentos || [] });
    if (eRascunho) payload.rascunho = true;
    else if (eConcluir) payload.rascunho = false;
    else delete payload.rascunho;

    setSaving(true);
    try {
      if (editando) {
        await api.put(`/api/colaboradores/${editando.id}`, payload);
        toast.addToast("success", eConcluir ? "Registo concluído com sucesso" : "Colaborador atualizado com sucesso");
      } else {
        await api.post("/api/colaboradores", payload);
        toast.addToast("success", eRascunho ? "Rascunho guardado com sucesso" : "Colaborador criado com sucesso");
      }
      setShowModal(false);
      editandoRef.current = null;
      carregar(paginacao.pagina);
    } catch (e) {
      toast.addToast("error", e.message);
    } finally {
      setSaving(false);
    }
  };

  // Remocao imediata de documentos "Outro" ja gravados.
  const removerDocumentoGravado = async (doc) => {
    if (!editando || !doc.id) return false;
    try {
      await api.delete(`/api/colaboradores/${editando.id}/documentos/${doc.id}`);
      toast.addToast("success", "Documento removido");
      return true;
    } catch (e) {
      toast.addToast("error", e.message);
      return false;
    }
  };

  const eliminar = async () => {
    try {
      await api.delete(`/api/colaboradores/${confirmDelete.id}`);
      toast.addToast("success", "Colaborador eliminado com sucesso");
      setConfirmDelete({ open: false, id: null, nome: "" });
      carregar(1);
    } catch (e) {
      toast.addToast("error", e.message);
    }
  };

  const mudarStatus = async (id, novoEstado) => {
    try {
      await api.put(`/api/colaboradores/${id}/status`, { estado: novoEstado });
      toast.addToast("success", `Estado alterado para "${novoEstado}" com sucesso`);
      setStatusDropdown({ open: false, id: null });
      carregar(paginacao.pagina);
    } catch (e) {
      toast.addToast("error", e.message);
      setStatusDropdown({ open: false, id: null });
    }
  };

  const handleInput = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const DIAS_SEMANA = [
    { valor: 1, sigla: "Seg" },
    { valor: 2, sigla: "Ter" },
    { valor: 3, sigla: "Qua" },
    { valor: 4, sigla: "Qui" },
    { valor: 5, sigla: "Sex" },
    { valor: 6, sigla: "Sáb" },
    { valor: 0, sigla: "Dom" },
  ];

  // Marca/desmarca um dia de descanso na ficha (multi-selecao de dias da semana)
  const toggleDiaDescanso = (dia) => {
    var dias = String(form.dias_descanso || "")
      .split(",")
      .map(function (d) { return parseInt(d, 10); })
      .filter(function (d) { return !isNaN(d) && d >= 0 && d <= 6; });
    var idx = dias.indexOf(dia);
    if (idx !== -1) {
      dias.splice(idx, 1);
    } else {
      dias.push(dia);
      dias.sort();
    }
    setForm({ ...form, dias_descanso: dias.join(",") });
  };

  useEffect(function () {
    if (typeof window === 'undefined') return;
    var params = new URLSearchParams(window.location.search || '');
    var abrir = params.get('abrir');
    var tab = params.get('tab');
    if (!abrir) return;
    api.get('/api/colaboradores/' + abrir).then(function (r) {
      var c = (r && r.dados) || r;
      if (!c || !c.id) return;
      if (tab === 'documentos') { abrirEditar(c); setAba('documentos'); } else { abrirVer(c); }
    }).catch(function () {});
  }, []);
  const toast = useToast();
  const { hasPermission } = useAuth();
  const podeVerDocumentos = hasPermission("documentos_colaborador", "read");
  const podeEditarDocumentos = hasPermission("documentos_colaborador", "update") || hasPermission("documentos_colaborador", "create");
  const podeDescarregarDocumentos = hasPermission("documentos_colaborador", "download");
  const [colaboradores, setColaboradores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroUnidade, setFiltroUnidade] = useState("");
  const [filtroDepartamento, setFiltroDepartamento] = useState("");
  const [unidades, setUnidades] = useState([]);
  const [departamentos, setDepartamentos] = useState([]);
  const [paginacao, setPaginacao] = useState({ total: 0, pagina: 1, total_paginas: 1 });
  const [showModal, setShowModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, nome: "" });
  const [aba, setAba] = useState("pessoal");
  const [showViewModal, setShowViewModal] = useState(false);
  const [colaboradorView, setColaboradorView] = useState(null);
  const [statusDropdown, setStatusDropdown] = useState({ open: false, id: null });
  const [avaliacoesColab, setAvaliacoesColab] = useState([]);
  const [documentosView, setDocumentosView] = useState([]);
  const [documentosViewLoading, setDocumentosViewLoading] = useState(false);
  const editandoRef = useRef(null);

  const carregar = async (page = 1) => {
    setLoading(true);
    try {
      let url = `/api/colaboradores?page=${page}&limit=15`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (filtroEstado) url += `&estado=${filtroEstado}`;
      if (filtroTipo) url += `&tipo_colaborador=${filtroTipo}`;
      if (filtroDepartamento) url += `&departamento_id=${filtroDepartamento}`;
      if (filtroUnidade) url += `&unidade_id=${filtroUnidade}`;
      const data = await api.get(url);
      setColaboradores(data.dados);
      setPaginacao(data.paginacao);
    } catch (e) {
      toast.addToast("error", e.message);
    } finally {
      setLoading(false);
    }
  };

  // Recarrega sempre que a pesquisa ou os filtros mudam (debounce na pesquisa)
  useEffect(() => {
    const timer = setTimeout(() => { carregar(1); }, search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [search, filtroEstado, filtroTipo, filtroDepartamento, filtroUnidade]);

  const abrirVer = (c) => {
    setColaboradorView(c);
    setShowViewModal(true);
    setAvaliacoesColab([]);
    setDocumentosView([]);
    api.get(`/api/avaliacao/avaliacoes?colaborador_id=${c.id}&limit=100`).then(res => {
      if (res && res.dados) setAvaliacoesColab(res.dados);
    }).catch(() => {});
    if (podeVerDocumentos) {
      setDocumentosViewLoading(true);
      api.get(`/api/colaboradores/${c.id}/documentos`)
        .then(res => { if (res && res.dados) setDocumentosView(res.dados); })
        .catch(() => {})
        .finally(() => setDocumentosViewLoading(false));
    }
  };

  // Deep-link: /dashboard/colaboradores?abrir=ID&tab=documentos
  useEffect(function () {
    if (typeof window === "undefined") return;
    var params = new URLSearchParams(window.location.search || "");
    var abrir = params.get("abrir");
    var tab = params.get("tab");
    if (!abrir) return;
    api.get("/api/colaboradores/" + abrir).then(function (r) {
      var c = (r && r.dados) || r;
      if (!c || !c.id) return;
      if (tab === "documentos") {
        abrirEditar(c);
        setTimeout(function () { setAba("documentos"); }, 0);
      } else {
        abrirVer(c);
      }
    }).catch(function () {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gerarPDF = async () => {
    var c = colaboradorView;
    if (!c) return;
    try {
      await api.downloadPdf("/api/pdf/colaborador/" + c.id, "ficha_" + (c.numero_colaborador || c.nome_completo || "colaborador") + ".pdf");
    } catch (e) {
      alert("Erro ao gerar PDF: " + e.message);
    }
  };

  var DOCS_FICHA = [
    { chave: "curriculo", nome: "Currículo (CV)", icone: "description" },
    { chave: "bi", nome: "Bilhete de Identidade ou equivalente", icone: "badge" },
    { chave: "certificado", nome: "Certificado de habilitações ou formação", icone: "workspace_premium" },
    { chave: "contrato", nome: "Contrato de trabalho assinado", icone: "history_edu" },
  ];
  var VARIANTE_DOC_FICHA = { "Validado": "success", "Por conferir": "warning", "A corrigir": "destructive", "Em falta": "secondary" };

  const docDaFicha = (categoria) => {
    for (var i = 0; i < documentosView.length; i++) {
      if (documentosView[i].categoria === categoria) return documentosView[i];
    }
    return null;
  };

  const abrirDocumentoFicha = async (doc) => {
    if (!doc) return;
    try {
      if (doc.id) {
        var blob = await api.getBlob(`/api/colaboradores/${colaboradorView.id}/documentos/${doc.id}/ficheiro`, "Não foi possível abrir o documento");
        var url = window.URL.createObjectURL(blob);
        window.open(url, "_blank");
        setTimeout(function () { window.URL.revokeObjectURL(url); }, 60000);
      } else if (doc.ficheiro_url) {
        window.open(imageUrl(doc.ficheiro_url), "_blank");
      }
    } catch (e) {
      toast.addToast("error", e.message || "Não foi possível abrir o documento");
    }
  };

  const renderDocumentoFicha = (def) => {
    var doc = docDaFicha(def.chave);
    var estado = (doc && doc.estado) || "Em falta";
    var temFicheiro = !!(doc && doc.ficheiro_url);
    return (
      <div key={def.chave} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
        <div className="flex items-start justify-between gap-2 mb-1">
          <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px]">{def.icone}</span>
            {def.nome}
          </p>
          <Badge variant={VARIANTE_DOC_FICHA[estado] || "secondary"}>{estado}</Badge>
        </div>
        {temFicheiro ? (
          <div className="space-y-1">
            <p className="text-[11px] text-on-surface-variant/70 truncate">{doc.ficheiro_nome || "Ficheiro carregado"}</p>
            {doc.carregado_em && (
              <p className="text-[10px] text-on-surface-variant/60">
                Carregado em {helpers.formatDate(doc.carregado_em)}{doc.carregado_por_nome ? " por " + doc.carregado_por_nome : ""}
              </p>
            )}
            {doc.validado_em && (
              <p className="text-[10px] text-success">
                Validado em {helpers.formatDate(doc.validado_em)}{doc.validado_por_nome ? " por " + doc.validado_por_nome : ""}
              </p>
            )}
            {estado === "A corrigir" && doc.motivo_correcao && (
              <p className="text-[10px] text-error font-medium">Motivo: {doc.motivo_correcao}</p>
            )}
            <button onClick={() => abrirDocumentoFicha(doc)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline">
              <span className="material-symbols-outlined text-[13px]">open_in_new</span>
              Ver documento
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-outline">Sem ficheiro</p>
        )}
      </div>
    );
  };

  const activeFilters = [];
  if (filtroEstado) activeFilters.push({ label: `Status: ${filtroEstado}`, onClear: () => setFiltroEstado("") });
  if (filtroTipo) activeFilters.push({ label: `Tipo: ${filtroTipo}`, onClear: () => setFiltroTipo("") });
  if (filtroDepartamento) {
    var departamentoActivo = departamentos.find(function (d) { return d.id === filtroDepartamento; });
    activeFilters.push({ label: `Departamento: ${departamentoActivo ? departamentoActivo.nome : filtroDepartamento}`, onClear: () => escolherDepartamento("") });
  }
  if (filtroUnidade) {
    var unidadeActiva = unidades.find(function (u) { return u.id === filtroUnidade; });
    activeFilters.push({ label: `Unidade: ${unidadeActiva ? unidadeActiva.nome : filtroUnidade}`, onClear: () => setFiltroUnidade("") });
  }

  const abas = [
    { key: "pessoal", label: "Dados Pessoais", icon: "person" },
    { key: "contacto", label: "Contactos", icon: "contact_phone" },
    { key: "profissional", label: "Profissional", icon: "work" },
    { key: "financeiro", label: "Financeiro", icon: "account_balance" },
    { key: "documentos", label: "Documentos", icon: "folder_open" },
  ].filter(function (a) { return a.key !== "documentos" || podeVerDocumentos; });

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmDelete.open}
        titulo="Eliminar Colaborador"
        mensagem={`Tem certeza que deseja eliminar ${confirmDelete.nome}? Esta acção nao pode ser desfeita.`}
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={eliminar}
        onCancel={() => setConfirmDelete({ open: false, id: null, nome: "" })}
      />

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <nav className="flex items-center gap-2 text-[12px] text-on-surface-variant/60 font-medium uppercase tracking-wide">
            <span>SGHR</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary/70">Colaboradores</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">Gestão Estratégica de Colaboradores</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={abrirNovo} variant="default">
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            Novo Colaborador
          </Button>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-col lg:flex-row gap-4 items-end">
          <div className="flex-grow space-y-2 w-full lg:w-auto">
            <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Buscar Colaborador</label>
            <LiveSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Nome, número, NIF..."
              loading={loading}
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 w-full lg:w-auto">
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Estado</label>
              <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20">
                <option value="">Todos</option>
                {ESTADOS_COLABORADOR.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Tipo</label>
              <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20">
                <option value="">Todos</option>
                {TIPOS_COLABORADOR.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Departamento</label>
              <select value={filtroDepartamento} onChange={(e) => escolherDepartamento(e.target.value)} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20">
                <option value="">Todos</option>
                {departamentos.map(d => <option key={d.id} value={d.id}>{d.nome}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Unidade</label>
              <select value={filtroUnidade} onChange={(e) => setFiltroUnidade(e.target.value)} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20">
                <option value="">Todas</option>
                {agruparUnidadesPorDepartamento(unidadesDoDepartamento(unidades, filtroDepartamento)).map(function (g) {
                  return (
                    <optgroup key={g.id} label={g.nome}>
                      {g.unidades.map(u => <option key={g.id + "_" + u.id} value={u.id}>{u.nome}</option>)}
                    </optgroup>
                  );
                })}
              </select>
            </div>
          </div>
        </div>
        {activeFilters.length > 0 && (
          <div className="mt-4 pt-4 border-t border-outline-variant/20 flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-on-surface-variant/60 font-medium mr-1">Filtros ativos:</span>
            {activeFilters.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/5 text-primary border border-primary/10 rounded-full text-[11px] font-bold uppercase">
                {f.label}
                <button onClick={f.onClear} className="hover:text-error"><span className="material-symbols-outlined text-[14px]">close</span></button>
              </span>
            ))}
            <button onClick={() => { setFiltroEstado(""); setFiltroTipo(""); setFiltroDepartamento(""); setFiltroUnidade(""); setSearch(""); }} className="text-[11px] font-bold text-primary hover:underline ml-2 uppercase tracking-wide">Limpar Tudo</button>
          </div>
        )}
      </section>

      <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse data-grid-tight">
            <thead>
              <tr className="bg-background/50 border-b border-outline-variant/20">
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider w-[280px]">Colaborador</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Contacto</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Tipo</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Estado</th>
                <th className="px-4 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider">Admissão</th>
                <th className="px-6 py-4 font-bold text-on-surface-variant/70 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading && colaboradores.length === 0 ? (
                [1,2,3,4,5].map(i => (
                  <tr key={i}><td colSpan={6} className="px-6 py-4"><div className="animate-pulse h-10 bg-surface-container rounded-lg" /></td></tr>
                ))
              ) : colaboradores.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant/40 block mb-3">group</span>
                  <p className="text-on-surface-variant font-medium">Nenhum colaborador encontrado</p>
                  <p className="text-[13px] text-outline mt-1">Clique em &quot;Novo Colaborador&quot; para adicionar</p>
                </td></tr>
              ) : (
                colaboradores.map((c) => (
                  <tr key={c.id} className="hover:bg-primary/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-outline-variant/30 shadow-sm bg-primary/10 flex items-center justify-center flex-shrink-0">
                          {c.fotografia ? (
                            <img src={imageUrl(c.fotografia)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[12px] font-bold text-primary">{helpers.getInitials(c.nome_completo)}</span>
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-on-surface flex items-center gap-1.5">
                            {c.nome_completo || "Sem nome"}
                            {c.rascunho && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-warning/15 text-warning text-[9px] font-bold uppercase tracking-wide">Rascunho</span>
                            )}
                          </span>
                          <span className="text-[12px] text-on-surface-variant/70">{c.numero_colaborador}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-on-surface">{c.telefone || "—"}</span>
                        <span className="text-[12px] text-on-surface-variant/70">{c.email_pessoal || ""}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-on-surface">{(TIPOS_COLABORADOR.find(t => t.value === c.tipo_colaborador) || {}).label || c.tipo_colaborador}</span>
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant={c.estado === "Activo" ? "success" : "secondary"} className="gap-1.5 uppercase">
                        <span className={`w-1.5 h-1.5 rounded-full ${c.estado === "Activo" ? "bg-current" : "bg-current opacity-60"}`} />
                        {c.estado}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-on-surface-variant">{helpers.formatDate(c.data_admissao)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end">
                        <Button onClick={() => abrirVer(c)} variant="ghost" size="icon-sm" title="Ver">
                          <span className="material-symbols-outlined text-[15px]">visibility</span>
                        </Button>
                        <Button onClick={() => abrirEditar(c)} variant="ghost" size="icon-sm" title="Editar">
                          <span className="material-symbols-outlined text-[15px]">edit</span>
                        </Button>
                        <div className="relative">
                          <Button onClick={(e) => { e.stopPropagation(); setStatusDropdown({ open: statusDropdown.open && statusDropdown.id === c.id ? false : true, id: c.id }); }} variant="ghost" size="icon-sm" title="Alterar Status">
                            <span className="material-symbols-outlined text-[15px]">swap_vert</span>
                          </Button>
                          {statusDropdown.open && statusDropdown.id === c.id && (
                            <div onClick={(e) => e.stopPropagation()} className="absolute right-0 top-full mt-1 bg-surface border border-outline-variant/30 rounded-lg shadow-xl z-50 min-w-[160px] py-1">
                              {["Activo", "Inactivo", "Suspenso", "Aposentado"].map(function(estado) {
                                return (
                                  <button
                                    key={estado}
                                    onClick={() => mudarStatus(c.id, estado)}
                                    className={`w-full text-left px-3 py-1.5 text-[12px] font-medium transition-colors flex items-center gap-2 ${
                                      c.estado === estado
                                        ? "bg-primary/10 text-primary font-bold"
                                        : "text-on-surface hover:bg-on-surface/5"
                                    }`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${
      estado === "Activo" ? "bg-green-500" :
                                        estado === "Inactivo" ? "bg-gray-400" :
                                      estado === "Suspenso" ? "bg-amber-500" :
                                      "bg-blue-500"
                                    }`} />
                                    {estado}
                                    {c.estado === estado && <span className="material-symbols-outlined text-[12px] ml-auto">check</span>}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <Button onClick={() => setConfirmDelete({ open: true, id: c.id, nome: c.nome_completo })} variant="ghost" size="icon-sm" title="Eliminar">
                          <span className="material-symbols-outlined text-[15px]">delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-outline-variant/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-[12px] font-semibold text-on-surface-variant/70 uppercase tracking-wide">
            Exibindo {colaboradores.length} de {paginacao.total} colaboradores
          </div>
          {paginacao.total_paginas > 1 && (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: Math.min(paginacao.total_paginas, 5) }, (_, i) => i + 1).map((p) => (
                <Button key={p} onClick={() => carregar(p)} variant={p === paginacao.pagina ? "default" : "outline"} size="sm" className="min-w-[32px]">
                  {p}
                </Button>
              ))}
            </div>
          )}
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">{editando ? "Editar Colaborador" : "Novo Colaborador"}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="px-6 pt-4 border-b border-outline-variant/20 flex gap-1 overflow-x-auto">
              {abas.map((a) => (
                <button
                  key={a.key}
                  onClick={() => setAba(a.key)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold rounded-t-lg transition-colors whitespace-nowrap ${
                    aba === a.key
                      ? "text-primary border-b-2 border-primary bg-primary/5"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">{a.icon}</span>
                  {a.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => guardar(e, editando ? (editando.rascunho ? "concluir" : undefined) : "concluir")}
              className="p-6"
            >
              {aba === "pessoal" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Nome Completo</label>
                    <input name="nome_completo" value={form.nome_completo || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Nome Curto</label>
                    <input name="nome_curto" value={form.nome_curto || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Data de Nascimento</label>
                    <input name="data_nascimento" type="date" value={form.data_nascimento || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Género</label>
                    <select name="genero" value={form.genero || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20">
                      <option value="">Selecionar</option>
                      {GENEROS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Estado Civil</label>
                    <select name="estado_civil" value={form.estado_civil || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20">
                      <option value="">Selecionar</option>
                      {ESTADOS_CIVIS.map(e => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Nacionalidade</label>
                    <input name="nacionalidade" value={form.nacionalidade || ""} onChange={handleInput} placeholder="Ex: Angolana" className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">NIF</label>
                    <input name="nif" value={form.nif || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">BI</label>
                    <input name="bi" value={form.bi || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">ID Biómetro</label>
                    <input name="id_biometrico" value={form.id_biometrico || ""} onChange={handleInput} placeholder="Nº do utilizador no biómetro" className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Validade BI</label>
                    <input name="bi_validade" type="date" value={form.bi_validade || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Habilitações</label>
                    <input name="habilitacoes" value={form.habilitacoes || ""} onChange={handleInput} placeholder="Ex: Licenciatura em Engenharia" className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Formação Académica</label>
                    <textarea name="formacao_academica" value={form.formacao_academica || ""} onChange={handleInput} rows={2} placeholder="Histórico de formação académica" className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                </div>
              )}

              {aba === "contacto" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Telefone</label>
                    <input name="telefone" value={form.telefone || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Telefone Emergência</label>
                    <input name="telefone_emergencia" value={form.telefone_emergencia || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Email Pessoal</label>
                    <input name="email_pessoal" type="email" value={form.email_pessoal || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Email Institucional</label>
                    <input name="email_institucional" type="email" value={form.email_institucional || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Endereço</label>
                    <input name="endereco" value={form.endereco || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Cidade</label>
                    <input name="cidade" value={form.cidade || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Província</label>
                    <input name="provincia" value={form.provincia || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                </div>
              )}

              {aba === "profissional" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Data de Admissão *</label>
                    <input name="data_admissao" type="date" value={form.data_admissao || ""} onChange={handleInput} required className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Tipo de Colaborador</label>
                    <select name="tipo_colaborador" value={form.tipo_colaborador || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20">
                      {TIPOS_COLABORADOR.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Unidade</label>
                    <select name="unidade_id" value={form.unidade_id || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20">
                      <option value="">Sem unidade</option>
                      {agruparUnidadesPorDepartamento(unidades).map(function (g) {
                        return (
                          <optgroup key={g.id} label={g.nome}>
                            {g.unidades.map(u => <option key={g.id + "_" + u.id} value={u.id}>{u.nome}</option>)}
                          </optgroup>
                        );
                      })}
                    </select>
                    <p className="text-[11px] text-on-surface-variant/60 px-1 mt-1.5">Unidade organizacional (dentro do sector/secção), agrupada por departamento.</p>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Estado</label>
                    <select name="estado" value={form.estado || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20">
                      {ESTADOS_COLABORADOR.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Nº Segurança Social</label>
                    <input name="numero_seguranca_social" value={form.numero_seguranca_social || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Dias de Descanso Semanal</label>
                    <div className="flex flex-wrap gap-2">
                      {DIAS_SEMANA.map(function (d) {
                        var seleccionado = String(form.dias_descanso || "0,6").split(",").map(function (x) { return x.trim(); }).indexOf(String(d.valor)) !== -1;
                        return (
                          <button
                            key={d.valor}
                            type="button"
                            onClick={() => toggleDiaDescanso(d.valor)}
                            className={
                              "px-3.5 py-2 rounded-lg text-[13px] font-semibold border transition-all " +
                              (seleccionado
                                ? "bg-primary text-white border-primary shadow-sm"
                                : "bg-background text-on-surface-variant border-outline-variant/50 hover:border-primary/40")
                            }
                          >
                            {d.sigla}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-on-surface-variant/60 px-1 mt-1.5">Marcados = dias em que NÃO trabalha. Quem trabalha ao sábado, desmarque &quot;Sáb&quot;. Sem picagem num dia de trabalho, o biómetro marca falta.</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Observações</label>
                    <textarea name="observacoes" value={form.observacoes || ""} onChange={handleInput} rows={3} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                </div>
              )}

              {aba === "financeiro" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Banco</label>
                    <input name="banco" value={form.banco || ""} onChange={handleInput} placeholder="Ex: BAI, BFA, Millennium" className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">Conta Bancária</label>
                    <input name="conta_bancaria" value={form.conta_bancaria || ""} onChange={handleInput} className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1 block mb-1">IBAN</label>
                    <input name="iban" value={form.iban || ""} onChange={handleInput} placeholder="AO06 0040 0000 1234 5678 9012 3" className="w-full px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                    <p className="text-[11px] text-on-surface-variant/60 px-1 mt-1.5">Pode escrever com espaços ou pontos. O sistema remove-os ao guardar. IBAN de Angola tem 25 caracteres (AO06 + 21).</p>
                  </div>
                </div>
              )}

              {aba === "documentos" && podeVerDocumentos && (
                <DocumentosTab
                  documentos={form.documentos || []}
                  podeEditar={podeEditarDocumentos}
                  podeDescarregar={podeDescarregarDocumentos}
                  colaboradorId={editando ? editando.id : null}
                  onRemoverDoc={removerDocumentoGravado}
                  onErro={(msg) => toast.addToast("error", msg)}
                  onChange={(docs) => {
                    var foto = null;
                    var cv = null;
                    for (var di = 0; di < docs.length; di++) {
                      if (docs[di].categoria === "fotografia") foto = docs[di];
                      if (docs[di].categoria === "curriculo") cv = docs[di];
                    }
                    setForm(function (actual) {
                      return Object.assign({}, actual, {
                        documentos: docs,
                        fotografia: foto && foto.ficheiro_url ? foto.ficheiro_url : actual.fotografia,
                        curriculo: cv && cv.ficheiro_url ? cv.ficheiro_url : actual.curriculo,
                      });
                    });
                  }}
                />
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-5 mt-5 border-t border-outline-variant/20">
                <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>Cancelar</Button>
                {(!editando || editando.rascunho) && (
                  <Button type="button" variant="outline" disabled={saving} onClick={(e) => guardar(e, "rascunho")}>
                    <span className="material-symbols-outlined text-[18px]">edit_note</span>
                    Guardar rascunho
                  </Button>
                )}
                <Button type="submit" disabled={saving} variant="default">
                  <span className="material-symbols-outlined text-[18px]">{saving ? "hourglass_empty" : "save"}</span>
                  {saving ? "A guardar..." : editando && !editando.rascunho ? "Atualizar" : "Concluir registo"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showViewModal && colaboradorView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-scrim/40" onClick={() => setShowViewModal(false)} />
          <div className="relative bg-surface rounded-xl shadow-2xl w-full max-w-lg md:max-w-3xl max-h-[90vh] overflow-y-auto border border-outline-variant/30">
            <div className="sticky top-0 bg-surface/80 backdrop-blur-md px-6 py-4 border-b border-outline-variant/20 rounded-t-xl flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface tracking-tight">Ficha do Colaborador</h3>
              <div className="flex items-center gap-2">
                <button onClick={gerarPDF} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-error/10 text-error text-[12px] font-semibold hover:bg-error/20 transition-all border border-error/10">
                  <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
                  Descarregar PDF
                </button>
                <button onClick={() => setShowViewModal(false)} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-black/5 transition-colors">
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-outline-variant/30 shadow-md bg-primary/10 flex items-center justify-center shrink-0">
                  {colaboradorView.fotografia ? (
                    <img src={imageUrl(colaboradorView.fotografia)} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-primary">{helpers.getInitials(colaboradorView.nome_completo)}</span>
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">{colaboradorView.nome_completo}</h2>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[13px] text-on-surface-variant/70">{colaboradorView.numero_colaborador}</span>
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${colaboradorView.estado === "Activo" ? "badge-success" : "badge-secondary"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${colaboradorView.estado === "Activo" ? "bg-success" : "bg-outline"}`} />
                      {colaboradorView.estado}
                    </span>
                    <span className="text-[12px] text-on-surface-variant/60 badge-primary px-2 py-0.5 rounded">
                      {(TIPOS_COLABORADOR.find(function(t) { return t.value === colaboradorView.tipo_colaborador; }) || {}).label || colaboradorView.tipo_colaborador}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">person</span>
                  Dados Pessoais
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    ["Nome Completo", colaboradorView.nome_completo],
                    ["Nome Curto", colaboradorView.nome_curto],
                    ["Data de Nascimento", colaboradorView.data_nascimento ? helpers.formatDate(colaboradorView.data_nascimento) : null],
                    ["Género", colaboradorView.genero === "M" ? "Masculino" : colaboradorView.genero === "F" ? "Feminino" : null],
                    ["Estado Civil", colaboradorView.estado_civil],
                    ["Nacionalidade", colaboradorView.nacionalidade],
                    ["NIF", colaboradorView.nif],
                    ["BI", colaboradorView.bi],
                    ["Validade BI", colaboradorView.bi_validade ? helpers.formatDate(colaboradorView.bi_validade) : null],
                    ["Habilitações", colaboradorView.habilitacoes],
                  ].map(function(pair) {
                    return (
                      <div key={pair[0]} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                        <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">{pair[0]}</p>
                        <p className="text-[13px] font-semibold text-on-surface">{pair[1] || "—"}</p>
                      </div>
                    );
                  })}
                </div>
                {colaboradorView.formacao_academica && (
                  <div className="mt-3 bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">Formação Académica</p>
                    <p className="text-[13px] text-on-surface">{colaboradorView.formacao_academica}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">contact_phone</span>
                  Contactos
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    ["Telefone", colaboradorView.telefone],
                    ["Telefone Emergência", colaboradorView.telefone_emergencia],
                    ["Email Pessoal", colaboradorView.email_pessoal],
                    ["Email Institucional", colaboradorView.email_institucional],
                    ["Cidade", colaboradorView.cidade],
                    ["Província", colaboradorView.provincia],
                  ].map(function(pair) {
                    return (
                      <div key={pair[0]} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                        <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">{pair[0]}</p>
                        <p className="text-[13px] font-semibold text-on-surface">{pair[1] || "—"}</p>
                      </div>
                    );
                  })}
                </div>
                {colaboradorView.endereco && (
                  <div className="mt-3 bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">Endereço</p>
                    <p className="text-[13px] text-on-surface">{colaboradorView.endereco}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">work</span>
                  Dados Profissionais
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    ["Data de Admissão", colaboradorView.data_admissao ? helpers.formatDate(colaboradorView.data_admissao) : null],
                    ["Nº Segurança Social", colaboradorView.numero_seguranca_social],
                    ["ID Biómetro", colaboradorView.id_biometrico],
                    ["Dias de Descanso", formatarDescanso(colaboradorView.dias_descanso || "0,6")],
                    ["Unidade", colaboradorView.unidade ? colaboradorView.unidade.nome : null],
                  ].map(function(pair) {
                    return (
                      <div key={pair[0]} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                        <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">{pair[0]}</p>
                        <p className="text-[13px] font-semibold text-on-surface">{pair[1] || "—"}</p>
                      </div>
                    );
                  })}
                </div>
                {colaboradorView.observacoes && (
                  <div className="mt-3 bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                    <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">Observações</p>
                    <p className="text-[13px] text-on-surface">{colaboradorView.observacoes}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">account_balance</span>
                  Dados Financeiros
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    ["Banco", colaboradorView.banco],
                    ["Conta Bancária", colaboradorView.conta_bancaria],
                    ["IBAN", colaboradorView.iban],
                  ].map(function(pair) {
                    return (
                      <div key={pair[0]} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                        <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide mb-0.5">{pair[0]}</p>
                        <p className="text-[13px] font-semibold text-on-surface">{pair[1] || "—"}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {podeVerDocumentos && (
                <div>
                  <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-primary">folder_open</span>
                    Documentos
                  </h4>

                  {documentosViewLoading ? (
                    <p className="text-[12px] text-on-surface-variant/50 bg-background/50 rounded-lg p-4 border border-outline-variant/20">A carregar documentos...</p>
                  ) : (
                    <div className="space-y-3">
                      {(() => {
                        var fotoDoc = docDaFicha("fotografia");
                        var fotoUrl = (fotoDoc && fotoDoc.ficheiro_url) || colaboradorView.fotografia;
                        var estadoFoto = (fotoDoc && fotoDoc.estado) || (fotoUrl ? "Validado" : "Em falta");
                        return (
                          <div className="bg-background/50 rounded-lg p-3 border border-outline-variant/20 flex items-center gap-4">
                            <div className="w-16 h-20 rounded-lg overflow-hidden border border-outline-variant/30 bg-primary/10 flex items-center justify-center shrink-0">
                              {fotoUrl ? (
                                <img src={imageUrl(fotoUrl)} alt="Fotografia" className="w-full h-full object-cover" />
                              ) : (
                                <span className="material-symbols-outlined text-outline">photo_camera</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-[11px] font-bold text-on-surface">Fotografia</p>
                                <Badge variant={VARIANTE_DOC_FICHA[estadoFoto] || "secondary"}>{estadoFoto}</Badge>
                              </div>
                              {fotoDoc && fotoDoc.carregado_em && (
                                <p className="text-[10px] text-on-surface-variant/60 mt-1">
                                  Carregada em {helpers.formatDate(fotoDoc.carregado_em)}{fotoDoc.carregado_por_nome ? " por " + fotoDoc.carregado_por_nome : ""}
                                </p>
                              )}
                              {!fotoDoc && fotoUrl && <p className="text-[10px] text-on-surface-variant/60 mt-1">Fotografia registada antes do controlo de documentos</p>}
                            </div>
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {DOCS_FICHA.map(renderDocumentoFicha)}
                      </div>

                      {documentosView.filter(function (d) { return d.categoria === "outro"; }).length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-wide">Outros documentos</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {documentosView.filter(function (d) { return d.categoria === "outro"; }).map(function (doc) {
                              var estado = doc.estado || "Em falta";
                              return (
                                <div key={doc.id} className="bg-background/50 rounded-lg p-3 border border-outline-variant/20">
                                  <div className="flex items-start justify-between gap-2 mb-1">
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-bold text-on-surface truncate">{doc.tipo_documento || "Outro documento"}</p>
                                      {doc.descricao && <p className="text-[10px] text-on-surface-variant/70">{doc.descricao}</p>}
                                    </div>
                                    <Badge variant={VARIANTE_DOC_FICHA[estado] || "secondary"}>{estado}</Badge>
                                  </div>
                                  <p className="text-[10px] text-on-surface-variant/60 truncate">{doc.ficheiro_nome}</p>
                                  {doc.carregado_em && (
                                    <p className="text-[10px] text-on-surface-variant/60">
                                      Carregado em {helpers.formatDate(doc.carregado_em)}{doc.carregado_por_nome ? " por " + doc.carregado_por_nome : ""}
                                    </p>
                                  )}
                                  {estado === "A corrigir" && doc.motivo_correcao && (
                                    <p className="text-[10px] text-error font-medium">Motivo: {doc.motivo_correcao}</p>
                                  )}
                                  <button onClick={() => abrirDocumentoFicha(doc)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline mt-1">
                                    <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                                    Ver documento
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">star</span>
                  Avaliações de Desempenho
                </h4>
                {avaliacoesColab.length === 0 ? (
                  <p className="text-[13px] text-on-surface-variant/50 bg-background/50 rounded-lg p-4 border border-outline-variant/20">Sem avaliações registadas</p>
                ) : (
                  <div className="space-y-2">
                    {avaliacoesColab.map((av) => (
                      <div key={av.id} className="bg-background/50 rounded-lg p-4 border border-outline-variant/20 flex items-center justify-between">
                        <div>
                          <p className="text-[13px] font-semibold text-on-surface">{av.ciclo ? av.ciclo.nome : "Ciclo #" + av.ciclo_id}</p>
                          <p className="text-[11px] text-on-surface-variant/60 mt-0.5">{av.data_avaliacao ? helpers.formatDate(av.data_avaliacao) : "Sem data"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-[12px] font-bold text-on-surface">{av.nota_final != null ? parseFloat(av.nota_final).toFixed(1) : "—"}</p>
                            <p className="text-[10px] text-on-surface-variant/50 uppercase">Nota Final</p>
                          </div>
                          <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${av.estado === "Concluída" ? "badge-success" : av.estado === "Em Progresso" ? "badge-warning" : "badge-secondary"}`}>
                            {av.estado || "Rascunho"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/20">
                <button onClick={() => { setShowViewModal(false); abrirEditar(colaboradorView); }} className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-primary/30 text-primary text-[13px] font-semibold hover:bg-primary/5 transition-all">
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                  Editar
                </button>
                <button onClick={gerarPDF} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[13px] font-semibold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95">
                  <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                  Descarregar PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
