"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";

var FORM_VAZIO = {
  nome: "",
  nome_curto: "",
  nif: "",
  email: "",
  telefone: "",
  endereco: "",
  cidade: "",
  provincia: "",
  pais: "Angola",
  website: "",
  dominio: "",
  admin_nome: "",
  admin_email: "",
  admin_password: "",
};

// O logo pode vir do Cloudinary (URL completa) ou do disco local do backend
// ("/uploads/..."), que precisa do endereco da API a frente.
function srcLogo(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return api.urlComToken(url);
}

function iniciais(nome) {
  var partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "OR";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

var inputCls =
  "w-full px-3.5 py-2.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors";

var inputBarraCls =
  "w-full h-10 pl-9 pr-3 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors";

var labelCls = "block text-[12px] font-semibold text-on-surface mb-1.5";
var legendaCls = "text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1 xl:hidden";
var btnAcaoCls = "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 bg-surface text-[11px] font-semibold text-on-surface-variant hover:border-primary/60 hover:text-primary transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed";
var btnNeutroCls = "inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/60 transition-colors cursor-pointer";

export default function PlataformaPage() {
  const router = useRouter();
  const auth = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [resumo, setResumo] = useState({ organizacoes: 0, organizacoes_activas: 0, utilizadores: 0, colaboradores: 0 });
  const [organizacoes, setOrganizacoes] = useState([]);
  const [busca, setBusca] = useState("");
  const [pedidos, setPedidos] = useState([]);
  const [buscaPedido, setBuscaPedido] = useState("");
  const [aba, setAba] = useState("organizacoes");
  const [mudandoEstado, setMudandoEstado] = useState(null);
  const [ocupadoPedido, setOcupadoPedido] = useState("");
  // Conversao de pedido em conta de teste + envio de credenciais por email.
  const [modalConverter, setModalConverter] = useState(null);
  const [planos, setPlanos] = useState([]);
  const [planoId, setPlanoId] = useState("");
  const [diasTeste, setDiasTeste] = useState(7);
  // true quando o administrador escreve a duracao a mao. Se ficar false,
  // a duracao vem sempre do plano escolhido (duracao_dias).
  const [diasManual, setDiasManual] = useState(false);
  const [convertendo, setConvertendo] = useState(false);
  const [credenciaisDemo, setCredenciaisDemo] = useState(null);

  const [modalCriar, setModalCriar] = useState(false);
  const [modalEditar, setModalEditar] = useState(null);
  const [modalLogo, setModalLogo] = useState(null);
  const [modalEstado, setModalEstado] = useState(null);
  const [credenciais, setCredenciais] = useState(null);

  // Repor palavra-passe de uma conta da organizacao (suporte).
  const [modalSenha, setModalSenha] = useState(null);
  const [utilizadoresOrg, setUtilizadoresOrg] = useState([]);
  const [carregandoUtilizadores, setCarregandoUtilizadores] = useState(false);
  const [buscaUtilizador, setBuscaUtilizador] = useState("");
  const [utilizadorSenha, setUtilizadorSenha] = useState(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [repondo, setRepondo] = useState(false);
  const [senhaReposta, setSenhaReposta] = useState(null);

  const [form, setForm] = useState(FORM_VAZIO);
  const [editForm, setEditForm] = useState(FORM_VAZIO);
  const [guardando, setGuardando] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const superAdmin = !!(auth && auth.utilizador && auth.utilizador.super_admin);

  useEffect(function () {
    if (auth && !auth.loading && auth.isAuthenticated && !superAdmin) {
      router.replace("/dashboard");
    }
  }, [auth, superAdmin, router]);

  const avisar = useCallback(function (tipo, texto) {
    if (toast && toast.addToast) toast.addToast(tipo, texto);
  }, [toast]);

  // Cada seccao carrega de forma independente. Antes, um Promise.all fazia com
  // que uma falha em "resumo" ou "organizacoes" impedisse tambem de mostrar os
  // pedidos de demonstracao.
  const carregarResumo = useCallback(async function () {
    var r = await api.get("/api/plataforma/resumo");
    if (r && r.dados) setResumo(r.dados);
  }, []);

  const carregarOrganizacoes = useCallback(async function () {
    var r = await api.get("/api/plataforma/organizacoes");
    if (r && r.dados) setOrganizacoes(r.dados);
  }, []);

  const carregarDemonstracoes = useCallback(async function () {
    var r = await api.get("/api/plataforma/demonstracoes");
    if (r && r.dados) setPedidos(r.dados);
  }, []);

  const carregar = useCallback(async function () {
    var resultados = await Promise.allSettled([
      carregarResumo(),
      carregarOrganizacoes(),
      carregarDemonstracoes(),
    ]);
    var falhas = resultados.filter(function (r) { return r.status === "rejected"; });
    setErro(falhas.length ? "Não foi possível actualizar todas as secções. Tente novamente." : "");
    setLoading(false);
  }, [carregarResumo, carregarOrganizacoes, carregarDemonstracoes]);

  useEffect(function () {
    if (!superAdmin) return;
    var vivo = true;
    setLoading(true);
    Promise.allSettled([
      carregarResumo(),
      carregarOrganizacoes(),
      carregarDemonstracoes(),
    ]).then(function (resultados) {
      if (!vivo) return;
      var falhas = resultados.filter(function (r) { return r.status === "rejected"; });
      setErro(falhas.length ? "Não foi possível actualizar todas as secções. Tente novamente." : "");
      setLoading(false);
    });
    return function () { vivo = false; };
  }, [superAdmin, carregarResumo, carregarOrganizacoes, carregarDemonstracoes]);

  var actualizarTudo = function () {
    setLoading(true);
    carregar();
  };

  var abrirCriar = function () {
    setForm(FORM_VAZIO);
    setModalCriar(true);
  };

  var abrirEditar = function (org) {
    setEditForm({
      nome: org.nome || "",
      nome_curto: org.nome_curto || "",
      nif: org.nif || "",
      email: org.email || "",
      telefone: org.telefone || "",
      endereco: org.endereco || "",
      cidade: org.cidade || "",
      provincia: org.provincia || "",
      pais: org.pais || "Angola",
      website: org.website || "",
      dominio: org.dominio || "",
    });
    setModalEditar(org);
  };

  var alterarCampo = function (campo, valor) {
    setForm(function (anterior) {
      var novo = Object.assign({}, anterior);
      novo[campo] = valor;
      return novo;
    });
  };

  var alterarCampoEdicao = function (campo, valor) {
    setEditForm(function (anterior) {
      var novo = Object.assign({}, anterior);
      novo[campo] = valor;
      return novo;
    });
  };

  var criarOrganizacao = async function () {
    if (guardando) return;
    if (!form.nome.trim()) {
      avisar("error", "Indique o nome da organização");
      return;
    }
    var temAdmin = form.admin_nome || form.admin_email || form.admin_password;
    if (temAdmin && (!form.admin_nome || !form.admin_email || !form.admin_password)) {
      avisar("error", "Para o primeiro administrador indique nome, email e palavra-passe");
      return;
    }
    if (temAdmin && form.admin_password.length < 8) {
      avisar("error", "A palavra-passe do administrador deve ter pelo menos 8 caracteres");
      return;
    }

    setGuardando(true);
    try {
      var resp = await api.post("/api/plataforma/organizacoes", form);
      setModalCriar(false);
      setForm(FORM_VAZIO);
      avisar("success", resp.mensagem || "Organização criada");
      if (resp.dados && resp.dados.admin) setCredenciais(resp.dados.admin);
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setGuardando(false);
    }
  };

  var guardarEdicao = async function () {
    if (!modalEditar || guardando) return;
    if (!editForm.nome.trim()) {
      avisar("error", "O nome da organização não pode ficar vazio");
      return;
    }
    setGuardando(true);
    try {
      await api.put("/api/plataforma/organizacoes/" + modalEditar.id, editForm);
      setModalEditar(null);
      avisar("success", "Organização actualizada");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setGuardando(false);
    }
  };

  var confirmarEstado = async function () {
    if (!modalEstado || guardando) return;
    setGuardando(true);
    try {
      await api.post("/api/plataforma/organizacoes/" + modalEstado.id + "/estado", { activo: modalEstado.activo === false });
      setModalEstado(null);
      avisar("success", modalEstado.activo === false ? "Organização activada" : "Organização desactivada");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setGuardando(false);
    }
  };

  var abrirSenha = function (org) {
    setModalSenha(org);
    setUtilizadoresOrg([]);
    setBuscaUtilizador("");
    setUtilizadorSenha(null);
    setNovaSenha("");
    setSenhaReposta(null);
    setCarregandoUtilizadores(true);
    api.get("/api/plataforma/organizacoes/" + org.id + "/utilizadores")
      .then(function (resp) {
        setUtilizadoresOrg((resp.dados && resp.dados.utilizadores) || []);
      })
      .catch(function (e) {
        avisar("error", e.message);
      })
      .finally(function () {
        setCarregandoUtilizadores(false);
      });
  };

  var gerarSenha = function () {
    var alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    var bytes = new Uint32Array(12);
    if (typeof window !== "undefined" && window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 4294967296);
    }
    var senha = "";
    for (var j = 0; j < bytes.length; j++) senha += alfabeto.charAt(bytes[j] % alfabeto.length);
    setNovaSenha(senha);
  };

  var reporSenha = async function () {
    if (repondo) return;
    if (!modalSenha || !utilizadorSenha) {
      avisar("error", "Escolha o utilizador a repor");
      return;
    }
    if (novaSenha.length < 8) {
      avisar("error", "A nova palavra-passe deve ter pelo menos 8 caracteres");
      return;
    }
    setRepondo(true);
    try {
      var resp = await api.post(
        "/api/plataforma/organizacoes/" + modalSenha.id + "/utilizadores/" + utilizadorSenha.id + "/senha",
        { password: novaSenha }
      );
      setSenhaReposta({
        organizacao: modalSenha.nome,
        utilizador: (resp && resp.dados) || utilizadorSenha,
        password: novaSenha,
      });
      avisar("success", "Palavra-passe reposta");
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setRepondo(false);
    }
  };

  var carregarLogo = async function (ficheiro) {
    if (!modalLogo || !ficheiro) return;
    setUploadingLogo(true);
    try {
      var dados = new FormData();
      dados.append("logo", ficheiro);
      var resp = await api.upload("/api/plataforma/organizacoes/" + modalLogo.id + "/logo", dados);
      if (resp.dados && resp.dados.logo_url) {
        setModalLogo(function (anterior) {
          return anterior ? Object.assign({}, anterior, { logo_url: resp.dados.logo_url }) : anterior;
        });
      }
      avisar("success", "Logo actualizado");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  var mudarEstadoPedido = async function (pedido, estado) {
    if (mudandoEstado) return;
    setMudandoEstado(pedido.id);
    try {
      await api.patch("/api/plataforma/demonstracoes/" + pedido.id, { estado: estado });
      avisar("success", "Estado do pedido actualizado");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setMudandoEstado(null);
    }
  };

  // Abrir conversao: carrega os planos para o administrador escolher e mostra
  // quantos dias de teste a conta tera (por omissao 7, data fim 7 dias depois).
  var abrirConverter = async function (pedido) {
    setModalConverter(pedido);
    setCredenciaisDemo(null);
    setPlanoId("");
    setDiasTeste(7);
    setDiasManual(false);
    try {
      var r = await api.get("/api/planos");
      var lista = (r && r.dados) || [];
      setPlanos(lista.filter(function (p) { return p.activo !== false; }));
      var teste = lista.find(function (p) { return /teste/i.test(p.nome); });
      if (teste) {
        setPlanoId(teste.id);
        setDiasTeste(parseInt(teste.duracao_dias, 10) || 7);
      }
    } catch (e) {
      avisar("error", "Não foi possível carregar os planos: " + e.message);
    }
  };

  // Ao escolher um plano, a duracao passa a ser a do plano escolhido.
  var escolherPlanoConverter = function (id) {
    setPlanoId(id);
    setDiasManual(false);
    var escolhido = planos.find(function (p) { return p.id === id; });
    var dias = escolhido ? parseInt(escolhido.duracao_dias, 10) : 0;
    setDiasTeste(dias > 0 ? dias : 7);
  };

  var converterPedido = async function () {
    if (!modalConverter || convertendo) return;
    setConvertendo(true);
    try {
      var r = await api.post("/api/plataforma/demonstracoes/" + modalConverter.id + "/converter", {
        plano_id: planoId || undefined,
        dias: diasManual ? diasTeste : undefined,
      });
      setCredenciaisDemo(r && r.dados ? r.dados : r);
      avisar("success", "Conta de teste criada. Envie as credenciais ao cliente.");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setConvertendo(false);
    }
  };

  var reenviarCredenciais = async function (pedido) {
    if (ocupadoPedido) return;
    setOcupadoPedido("reenviar:" + pedido.id);
    try {
      var r = await api.post("/api/plataforma/demonstracoes/" + pedido.id + "/reenviar", {});
      setCredenciaisDemo({
        organizacao: { nome: pedido.empresa },
        administrador: { email: r.dados.email },
        password_temporaria: r.dados.password_temporaria,
        email: r.dados.envio,
      });
      avisar("success", "Novas credenciais geradas e enviadas.");
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setOcupadoPedido("");
    }
  };

  var reactivarTeste = async function (pedido) {
    if (ocupadoPedido) return;
    setOcupadoPedido("reactivar:" + pedido.id);
    try {
      var r = await api.post("/api/plataforma/demonstracoes/" + pedido.id + "/reactivar", {});
      var diasReactivados = (r && r.dados && r.dados.dias) || 7;
      avisar("success", "Período de teste reactivado por " + diasReactivados + " dias.");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setOcupadoPedido("");
    }
  };

  var copiarCredenciais = async function () {
    if (!credenciaisDemo) return;
    var texto = "Email: " + ((credenciaisDemo.administrador && credenciaisDemo.administrador.email) || "") +
      "\nPalavra-passe: " + (credenciaisDemo.password_temporaria || "") +
      "\nAcesso: https://www.kamgest-srh.com/login";
    try {
      await navigator.clipboard.writeText(texto);
      avisar("success", "Credenciais copiadas.");
    } catch (e) {
      avisar("error", "Não foi possível copiar. Selecione o texto manualmente.");
    }
  };

  var termoPedido = buscaPedido.trim().toLowerCase();
  var pedidosVisiveis = termoPedido
    ? pedidos.filter(function (p) {
        return [p.nome, p.empresa, p.email, p.telefone, p.mensagem].some(function (v) {
          return v && String(v).toLowerCase().indexOf(termoPedido) !== -1;
        });
      })
    : pedidos;

  var termo = busca.trim().toLowerCase();
  var visiveis = termo
    ? organizacoes.filter(function (o) {
        return [o.nome, o.nome_curto, o.nif, o.cidade, o.dominio, o.email].some(function (v) {
          return v && String(v).toLowerCase().indexOf(termo) !== -1;
        });
      })
    : organizacoes;

  var termoUtilizador = buscaUtilizador.trim().toLowerCase();
  var utilizadoresVisiveis = termoUtilizador
    ? utilizadoresOrg.filter(function (u) {
        return [u.nome_completo, u.email, u.username].some(function (v) {
          return v && String(v).toLowerCase().indexOf(termoUtilizador) !== -1;
        });
      })
    : utilizadoresOrg;

  var novosPedidos = pedidos.filter(function (p) { return p.estado === "Novo"; }).length;

  var cartoes = [
    { label: "Organizações", valor: resumo.organizacoes, icone: "corporate_fare" },
    { label: "Organizações activas", valor: resumo.organizacoes_activas, icone: "verified" },
    { label: "Utilizadores", valor: resumo.utilizadores, icone: "group" },
    { label: "Colaboradores", valor: resumo.colaboradores, icone: "badge" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Painel de suporte"
        subtitulo="Organizações, pedidos de demonstração e contas de teste"
        breadcrumb={[{ label: "Plataforma" }]}
        acoes={
          <>
            <button type="button" onClick={actualizarTudo} className={btnNeutroCls}>
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              Actualizar
            </button>
            <Button onClick={abrirCriar}>
              <span className="material-symbols-outlined text-[18px]">add_business</span>
              Nova organização
            </Button>
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-outline-variant/40 bg-surface-card px-4 py-3">
        <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0">shield</span>
        <p className="text-[12px] text-on-surface-variant leading-relaxed">
          Conta da plataforma. Aqui só são geridas organizações, contagens, pedidos de demonstração e contas de teste.
          Os dados internos de cada organização nunca são mostrados.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cartoes.map(function (c) {
          return (
            <div key={c.label} className="bg-surface-card border border-outline-variant/40 rounded-xl p-4 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-primary/10 text-primary grid place-items-center flex-shrink-0">
                <span className="material-symbols-outlined text-[20px]">{c.icone}</span>
              </span>
              <div className="min-w-0">
                <p className="text-[22px] font-bold text-on-surface leading-none">{c.valor}</p>
                <p className="text-[11px] font-semibold text-on-surface-variant mt-1 leading-tight">{c.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {erro && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {erro}
          <button type="button" onClick={actualizarTudo} className="ml-auto underline">Tentar de novo</button>
        </div>
      )}

      {/* Separadores: separa claramente organizações de pedidos */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant/40">
        <button
          type="button"
          onClick={function () { setAba("organizacoes"); }}
          aria-pressed={aba === "organizacoes"}
          className={"inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer " +
            (aba === "organizacoes" ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface")}
        >
          <span className="material-symbols-outlined text-[18px]">corporate_fare</span>
          Organizações
          <span className="ml-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">{organizacoes.length}</span>
        </button>
        <button
          type="button"
          onClick={function () { setAba("pedidos"); }}
          aria-pressed={aba === "pedidos"}
          className={"inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer " +
            (aba === "pedidos" ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface")}
        >
          <span className="material-symbols-outlined text-[18px]">inbox</span>
          Pedidos de demonstração
          <span className="ml-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">{pedidos.length}</span>
          {novosPedidos > 0 && (
            <span className="ml-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-warning/15 text-warning">{novosPedidos} novos</span>
          )}
        </button>
      </div>

      {/* ==================== ORGANIZACOES ==================== */}
      {aba === "organizacoes" && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-sm">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">search</span>
              <input
                type="text"
                value={busca}
                onChange={function (e) { setBusca(e.target.value); }}
                placeholder="Pesquisar organização, NIF, cidade..."
                aria-label="Pesquisar organizações"
                className={inputBarraCls}
              />
            </div>
            <span className="text-[12px] text-on-surface-variant">{visiveis.length} de {organizacoes.length} organizações</span>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(function (i) {
                return <div key={i} className="h-20 rounded-xl bg-surface-container animate-pulse" />;
              })}
            </div>
          ) : visiveis.length === 0 ? (
            <div className="bg-surface-card border border-outline-variant/40 rounded-xl py-14 px-6 text-center">
              <span className="material-symbols-outlined text-[36px] text-outline block mb-2">corporate_fare</span>
              <p className="text-[14px] font-semibold text-on-surface">
                {organizacoes.length === 0 ? "Ainda não há organizações" : "Nenhuma organização encontrada"}
              </p>
              <p className="text-[12px] text-on-surface-variant mt-1">
                {organizacoes.length === 0 ? "Crie a primeira organização para começar." : "Altere a pesquisa."}
              </p>
            </div>
          ) : (
            <div className="bg-surface-card border border-outline-variant/40 rounded-xl overflow-hidden">
              <div className="hidden xl:grid grid-cols-[minmax(0,1.7fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_100px_auto] gap-4 px-5 py-3 border-b border-outline-variant/40 bg-surface-container text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                <span>Organização</span>
                <span>Contacto</span>
                <span>Equipa</span>
                <span>Estado</span>
                <span className="text-right">Acções</span>
              </div>

              <div className="divide-y divide-outline-variant/30">
                {visiveis.map(function (org) {
                  var logo = srcLogo(org.logo_url);
                  var activa = org.activo !== false;
                  var ocupado = false;
                  return (
                    <div
                      key={org.id}
                      className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_100px_auto] gap-3 xl:gap-4 px-4 sm:px-5 py-4 items-center"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {logo ? (
                          <div className="w-10 h-10 rounded-lg bg-white border border-outline-variant/40 flex items-center justify-center overflow-hidden flex-shrink-0">
                            <img src={logo} alt={"Logo de " + org.nome} className="max-h-8 max-w-full object-contain" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                            <span className="text-[12px] font-bold text-primary">{iniciais(org.nome)}</span>
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-on-surface truncate">{org.nome}</p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {[org.nome_curto, org.nif ? "NIF " + org.nif : null].filter(Boolean).join(" · ") || "Sem sigla"}
                          </p>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <p className={legendaCls}>Contacto</p>
                        <p className="text-[12px] text-on-surface-variant truncate">{org.email || "Sem email"}</p>
                        <p className="text-[11px] text-on-surface-variant truncate">
                          {[org.telefone, org.cidade].filter(Boolean).join(" · ") || org.dominio || "—"}
                        </p>
                      </div>

                      <div>
                        <p className={legendaCls}>Equipa</p>
                        <p className="text-[12px] text-on-surface-variant">
                          <span className="font-semibold text-on-surface">{org.utilizadores}</span> utilizadores
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          <span className="font-semibold text-on-surface">{org.colaboradores}</span> colaboradores
                        </p>
                      </div>

                      <div>
                        <p className={legendaCls}>Estado</p>
                        {activa ? (
                          <Badge variant="success">Activa</Badge>
                        ) : (
                          <Badge variant="outline" className="text-on-surface-variant">Desactivada</Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 xl:justify-end">
                        <button
                          type="button"
                          onClick={function () { abrirSenha(org); }}
                          className={btnAcaoCls}
                          title="Repor palavra-passe de um utilizador"
                        >
                          <span className="material-symbols-outlined text-[16px]">key</span>
                          Palavra-passe
                        </button>
                        <button
                          type="button"
                          onClick={function () { abrirEditar(org); }}
                          className={btnAcaoCls}
                          title="Editar organização"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={function () { setModalLogo(org); }}
                          className={btnAcaoCls}
                          title="Alterar logo"
                        >
                          <span className="material-symbols-outlined text-[16px]">image</span>
                          Logo
                        </button>
                        <button
                          type="button"
                          onClick={function () { setModalEstado(org); }}
                          title={activa ? "Desactivar organização" : "Activar organização"}
                          className={btnAcaoCls + (activa ? " hover:border-error/60 hover:text-error" : " text-success hover:border-success/60 hover:text-success")}
                        >
                          <span className="material-symbols-outlined text-[16px]">power_settings_new</span>
                          {activa ? "Desactivar" : "Activar"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== PEDIDOS DE DEMONSTRACAO ==================== */}
      {aba === "pedidos" && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-sm">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">search</span>
              <input
                type="text"
                value={buscaPedido}
                onChange={function (e) { setBuscaPedido(e.target.value); }}
                placeholder="Pesquisar nome, empresa, email..."
                aria-label="Pesquisar pedidos de demonstração"
                className={inputBarraCls}
              />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[12px] text-on-surface-variant">{pedidosVisiveis.length} de {pedidos.length} pedidos</span>
              <button
                type="button"
                onClick={carregarDemonstracoes}
                title="Actualizar lista de pedidos"
                aria-label="Actualizar pedidos de demonstração"
                className="h-10 w-10 grid place-items-center rounded-lg border border-outline-variant/60 text-on-surface-variant hover:text-primary hover:border-primary/60 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
            </div>
          </div>

          {pedidosVisiveis.length === 0 ? (
            <div className="bg-surface-card border border-outline-variant/40 rounded-xl py-10 px-6 text-center">
              <span className="material-symbols-outlined text-[32px] text-outline block mb-2">inbox</span>
              <p className="text-[13px] font-semibold text-on-surface">
                {pedidos.length === 0 ? "Ainda não há pedidos de demonstração" : "Nenhum pedido encontrado"}
              </p>
              <p className="text-[12px] text-on-surface-variant mt-1">
                {pedidos.length === 0 ? "Os pedidos do formulário do site aparecem aqui." : "Altere a pesquisa."}
              </p>
            </div>
          ) : (
            <div className="bg-surface-card border border-outline-variant/40 rounded-xl divide-y divide-outline-variant/30">
              {pedidosVisiveis.map(function (p) {
                var convertido = p.estado === "Convertido";
                return (
                  <div key={p.id} className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-on-surface truncate">
                          {p.nome} <span className="font-normal text-on-surface-variant">· {p.empresa}</span>
                        </p>
                        <p className="text-[11px] text-on-surface-variant truncate">
                          <a href={"mailto:" + p.email} className="underline hover:text-primary">{p.email}</a>
                          {p.telefone ? (" · " + p.telefone) : ""}
                          {" · " + new Date(p.createdAt).toLocaleString("pt-AO")}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <Badge variant={p.estado === "Novo" ? "warning" : p.estado === "Contactado" ? "info" : "success"}>{p.estado}</Badge>
                        {convertido ? (
                          <>
                            <button
                              type="button"
                              onClick={function () { reactivarTeste(p); }}
                              disabled={!!ocupadoPedido}
                              title="Reactivar período de teste por 7 dias"
                              className={btnAcaoCls}
                            >
                              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                              {ocupadoPedido === "reactivar:" + p.id ? "A reactivar..." : "Reactivar teste"}
                            </button>
                            <button
                              type="button"
                              onClick={function () { reenviarCredenciais(p); }}
                              disabled={!!ocupadoPedido}
                              title="Gerar novas credenciais e enviar por email"
                              className={btnAcaoCls}
                            >
                              <span className="material-symbols-outlined text-[16px]">forward_to_inbox</span>
                              {ocupadoPedido === "reenviar:" + p.id ? "A enviar..." : "Reenviar credenciais"}
                            </button>
                          </>
                        ) : (
                          <>
                            <select
                              value={p.estado}
                              disabled={mudandoEstado === p.id}
                              onChange={function (e) { mudarEstadoPedido(p, e.target.value); }}
                              aria-label={"Estado do pedido de " + p.nome}
                              className="h-9 px-2.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[12px] text-on-surface outline-none focus:border-primary"
                            >
                              <option value="Novo">Novo</option>
                              <option value="Contactado">Contactado</option>
                              <option value="Fechado">Fechado</option>
                            </select>
                            <button
                              type="button"
                              onClick={function () { abrirConverter(p); }}
                              disabled={p.estado === "Fechado"}
                              title={p.estado === "Fechado" ? "Reabra o pedido antes de criar a conta" : "Criar conta de teste"}
                              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-primary text-[12px] font-semibold text-white hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span className="material-symbols-outlined text-[16px]">person_add</span>
                              Criar conta de teste
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="text-[12px] text-on-surface-variant whitespace-pre-line leading-relaxed">{p.mensagem}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== CRIAR ==================== */}
      <Modal
        isOpen={modalCriar}
        onClose={function () { setModalCriar(false); }}
        title="Nova organização"
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={function () { setModalCriar(false); }}>Cancelar</Button>
            <Button onClick={criarOrganizacao} disabled={guardando}>
              <span className="material-symbols-outlined text-[18px]">add_business</span>
              {guardando ? "A criar..." : "Criar organização"}
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div>
            <h4 className="text-[12px] font-bold text-on-surface uppercase tracking-wider mb-3">Dados da organização</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Nome da organização *</label>
                <input type="text" value={form.nome} onChange={function (e) { alterarCampo("nome", e.target.value); }} className={inputCls} placeholder="Ex: CENFFOR - Centro de Formação" />
              </div>
              <div>
                <label className={labelCls}>Sigla</label>
                <input type="text" value={form.nome_curto} onChange={function (e) { alterarCampo("nome_curto", e.target.value); }} className={inputCls} placeholder="CENFFOR" />
              </div>
              <div>
                <label className={labelCls}>NIF</label>
                <input type="text" value={form.nif} onChange={function (e) { alterarCampo("nif", e.target.value); }} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input type="email" value={form.email} onChange={function (e) { alterarCampo("email", e.target.value); }} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Telefone</label>
                <input type="text" value={form.telefone} onChange={function (e) { alterarCampo("telefone", e.target.value); }} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Endereço</label>
                <input type="text" value={form.endereco} onChange={function (e) { alterarCampo("endereco", e.target.value); }} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Cidade</label>
                <input type="text" value={form.cidade} onChange={function (e) { alterarCampo("cidade", e.target.value); }} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Província</label>
                <input type="text" value={form.provincia} onChange={function (e) { alterarCampo("provincia", e.target.value); }} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Website</label>
                <input type="url" value={form.website} onChange={function (e) { alterarCampo("website", e.target.value); }} className={inputCls} placeholder="https://" />
              </div>
              <div>
                <label className={labelCls}>Domínio de email</label>
                <input type="text" value={form.dominio} onChange={function (e) { alterarCampo("dominio", e.target.value); }} className={inputCls} placeholder="empresa.co.ao" />
              </div>
            </div>
          </div>

          <div className="border-t border-outline-variant/30 pt-5">
            <h4 className="text-[12px] font-bold text-on-surface uppercase tracking-wider mb-1">Primeiro administrador</h4>
            <p className="text-[12px] text-on-surface-variant mb-3">
              Opcional, mas sem esta conta ninguém consegue entrar na organização. O nome de utilizador é gerado
              automaticamente a partir do email.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Nome completo</label>
                <input type="text" value={form.admin_nome} onChange={function (e) { alterarCampo("admin_nome", e.target.value); }} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Email de acesso</label>
                <input type="email" value={form.admin_email} onChange={function (e) { alterarCampo("admin_email", e.target.value); }} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Palavra-passe (mínimo 8 caracteres)</label>
                <input type="password" value={form.admin_password} onChange={function (e) { alterarCampo("admin_password", e.target.value); }} className={inputCls} autoComplete="new-password" />
                <p className="text-[11px] text-on-surface-variant mt-1">
                  Entregue estes dados ao administrador da organização. Ele poderá alterar a palavra-passe depois de entrar.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* ==================== EDITAR ==================== */}
      <Modal
        isOpen={!!modalEditar}
        onClose={function () { setModalEditar(null); }}
        title={modalEditar ? "Editar " + modalEditar.nome : "Editar organização"}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={function () { setModalEditar(null); }}>Cancelar</Button>
            <Button onClick={guardarEdicao} disabled={guardando}>
              <span className="material-symbols-outlined text-[18px]">save</span>
              {guardando ? "A guardar..." : "Guardar alterações"}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>Nome da organização *</label>
            <input type="text" value={editForm.nome} onChange={function (e) { alterarCampoEdicao("nome", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Sigla</label>
            <input type="text" value={editForm.nome_curto} onChange={function (e) { alterarCampoEdicao("nome_curto", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>NIF</label>
            <input type="text" value={editForm.nif} onChange={function (e) { alterarCampoEdicao("nif", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" value={editForm.email} onChange={function (e) { alterarCampoEdicao("email", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Telefone</label>
            <input type="text" value={editForm.telefone} onChange={function (e) { alterarCampoEdicao("telefone", e.target.value); }} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Endereço</label>
            <input type="text" value={editForm.endereco} onChange={function (e) { alterarCampoEdicao("endereco", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Cidade</label>
            <input type="text" value={editForm.cidade} onChange={function (e) { alterarCampoEdicao("cidade", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Província</label>
            <input type="text" value={editForm.provincia} onChange={function (e) { alterarCampoEdicao("provincia", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Website</label>
            <input type="url" value={editForm.website} onChange={function (e) { alterarCampoEdicao("website", e.target.value); }} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Domínio de email</label>
            <input type="text" value={editForm.dominio} onChange={function (e) { alterarCampoEdicao("dominio", e.target.value); }} className={inputCls} />
          </div>
        </div>
      </Modal>

      {/* ==================== LOGO ==================== */}
      <Modal
        isOpen={!!modalLogo}
        onClose={function () { setModalLogo(null); }}
        title={modalLogo ? "Logo de " + modalLogo.nome : "Logo"}
        size="md"
      >
        {modalLogo && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-outline-variant/50 rounded-xl p-4 text-center">
              {modalLogo.logo_url ? (
                <div className="w-full h-28 flex items-center justify-center bg-white rounded-lg border border-outline-variant/30 overflow-hidden">
                  <img src={srcLogo(modalLogo.logo_url)} alt={"Logo de " + modalLogo.nome} className="max-h-24 max-w-full object-contain" />
                </div>
              ) : (
                <div className="py-6">
                  <span className="material-symbols-outlined text-[32px] text-outline block mb-1">image</span>
                  <p className="text-[12px] text-on-surface-variant">Sem logo definido</p>
                </div>
              )}
            </div>
            <p className="text-[12px] text-on-surface-variant">
              O logo aparece na barra do sistema e nos PDFs desta organização (folha salarial, contratos e relatórios).
              Use PNG, JPG ou WEBP até 2 MB.
            </p>
            <label className={"flex items-center justify-center gap-2 w-full h-10 rounded-lg border border-primary/50 text-primary text-[13px] font-semibold cursor-pointer hover:bg-primary/5 transition-colors " + (uploadingLogo ? "opacity-60 pointer-events-none" : "")}>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={function (e) { carregarLogo(e.target.files[0]); }} />
              <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
              {uploadingLogo ? "A carregar..." : modalLogo.logo_url ? "Substituir logo" : "Carregar logo"}
            </label>
          </div>
        )}
      </Modal>

      {/* ==================== ACTIVAR / DESACTIVAR ==================== */}
      <Modal
        isOpen={!!modalEstado}
        onClose={function () { setModalEstado(null); }}
        title={modalEstado && modalEstado.activo === false ? "Activar organização" : "Desactivar organização"}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={function () { setModalEstado(null); }}>Cancelar</Button>
            <Button
              variant={modalEstado && modalEstado.activo === false ? "default" : "destructive"}
              onClick={confirmarEstado}
              disabled={guardando}
            >
              {guardando ? "A guardar..." : modalEstado && modalEstado.activo === false ? "Activar" : "Desactivar"}
            </Button>
          </>
        }
      >
        {modalEstado && (
          <p className="text-[13px] text-on-surface-variant leading-relaxed">
            {modalEstado.activo === false ? (
              <>A organização <strong className="text-on-surface">{modalEstado.nome}</strong> volta a poder entrar no sistema.</>
            ) : (
              <>A organização <strong className="text-on-surface">{modalEstado.nome}</strong> deixa de conseguir entrar no sistema. Nenhum dado é apagado: os utilizadores apenas ficam sem acesso até reactivar.</>
            )}
          </p>
        )}
      </Modal>

      {/* ==================== REPOR PALAVRA-PASSE ==================== */}
      <Modal
        isOpen={!!modalSenha}
        onClose={function () { setModalSenha(null); }}
        title={modalSenha ? "Repor palavra-passe · " + modalSenha.nome : "Repor palavra-passe"}
        size="md"
        footer={
          senhaReposta ? (
            <Button onClick={function () { setModalSenha(null); }}>Concluir</Button>
          ) : (
            <>
              <Button variant="outline" onClick={function () { setModalSenha(null); }}>Cancelar</Button>
              <Button onClick={reporSenha} disabled={repondo || !utilizadorSenha}>
                <span className="material-symbols-outlined text-[18px]">key</span>
                {repondo ? "A repor..." : "Repor palavra-passe"}
              </Button>
            </>
          )
        }
      >
        {senhaReposta ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-success/10 border border-success/20">
              <span className="material-symbols-outlined text-[20px] text-success mt-0.5">check_circle</span>
              <p className="text-[12px] text-on-surface leading-relaxed">
                A palavra-passe de <strong>{senhaReposta.utilizador.nome_completo || senhaReposta.utilizador.email}</strong> em{" "}
                <strong>{senhaReposta.organizacao}</strong> foi reposta.
              </p>
            </div>
            <div className="rounded-lg bg-surface-container/60 border border-outline-variant/40 p-4 space-y-2">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Utilizador</p>
                <p className="text-[13px] font-semibold text-on-surface break-all">{senhaReposta.utilizador.email || senhaReposta.utilizador.username}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Nova palavra-passe</p>
                <p className="text-[13px] font-bold text-on-surface break-all font-mono">{senhaReposta.password}</p>
              </div>
            </div>
            <p className="text-[11px] text-on-surface-variant">
              Entregue estes dados à pessoa e recomende que altere a palavra-passe depois de entrar. Não volta a ser
              mostrada.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              Escolha a conta desta organização e defina uma nova palavra-passe. O utilizador será obrigado a
              alterá-la no próximo acesso e eventuais bloqueios por tentativas ficam limpos.
            </p>

            <div>
              <label className={labelCls}>Procurar utilizador</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">search</span>
                <input
                  type="text"
                  value={buscaUtilizador}
                  onChange={function (e) { setBuscaUtilizador(e.target.value); }}
                  placeholder="Nome, email ou nome de utilizador"
                  className={inputCls + " pl-9"}
                />
              </div>
            </div>

            <div className="rounded-lg border border-outline-variant/40 overflow-hidden">
              {carregandoUtilizadores ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-outline-variant border-t-primary rounded-full animate-spin" />
                </div>
              ) : utilizadoresVisiveis.length === 0 ? (
                <div className="py-8 px-4 text-center">
                  <span className="material-symbols-outlined text-[28px] text-outline block mb-1">person_off</span>
                  <p className="text-[12px] text-on-surface-variant">
                    {utilizadoresOrg.length === 0 ? "Esta organização não tem utilizadores." : "Nenhum resultado para a procura."}
                  </p>
                </div>
              ) : (
                <div className="max-h-44 overflow-y-auto divide-y divide-outline-variant/30">
                  {utilizadoresVisiveis.map(function (u) {
                    var escolhido = utilizadorSenha && utilizadorSenha.id === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={function () { setUtilizadorSenha(u); }}
                        className={"w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer " + (escolhido ? "bg-primary/10" : "hover:bg-surface-container/60")}
                      >
                        <span className={"w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 " + (escolhido ? "border-primary" : "border-outline-variant")}>
                          {escolhido && <span className="w-2 h-2 rounded-full bg-primary" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-semibold text-on-surface truncate">{u.nome_completo}</span>
                          <span className="block text-[11px] text-on-surface-variant truncate">
                            {[u.email, u.username].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        {u.bloqueado && <Badge variant="outline" className="text-error">Bloqueado</Badge>}
                        {!u.activo && <Badge variant="outline" className="text-on-surface-variant">Inactivo</Badge>}
                        {u.email_verificado === false && <Badge variant="outline" className="text-warning">E-mail por confirmar</Badge>}
                        {u.dois_fatores_activo && <Badge variant="outline" className="text-[#0f766e]">2FA</Badge>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {utilizadorSenha && (
              <div>
                <label className={labelCls}>Nova palavra-passe (mínimo 8 caracteres)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={novaSenha}
                    onChange={function (e) { setNovaSenha(e.target.value); }}
                    className={inputCls + " font-mono"}
                    autoComplete="new-password"
                    placeholder="Nova palavra-passe"
                  />
                  <button
                    type="button"
                    onClick={gerarSenha}
                    className="flex items-center gap-1.5 h-10 px-3 rounded-lg border border-primary/50 text-primary text-[12px] font-semibold whitespace-nowrap hover:bg-primary/5 transition-colors flex-shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">casino</span>
                    Gerar
                  </button>
                </div>
                <p className="text-[11px] text-on-surface-variant mt-1">
                  A palavra-passe só é mostrada uma vez. Recomende ao utilizador que a altere depois de entrar.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ==================== CREDENCIAIS DO ADMINISTRADOR ==================== */}
      <Modal
        isOpen={!!credenciais}
        onClose={function () { setCredenciais(null); }}
        title="Administrador criado"
        size="sm"
        footer={<Button onClick={function () { setCredenciais(null); }}>Entendido</Button>}
      >
        {credenciais && (
          <div className="space-y-3">
            <p className="text-[13px] text-on-surface-variant">
              Entregue estes dados ao administrador da organização. A palavra-passe é a que definiu no formulário.
            </p>
            <div className="rounded-lg bg-surface-container/60 border border-outline-variant/40 p-4 space-y-2">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Nome</p>
                <p className="text-[13px] font-semibold text-on-surface">{credenciais.nome}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Email</p>
                <p className="text-[13px] font-semibold text-on-surface break-all">{credenciais.email}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Nome de utilizador</p>
                <p className="text-[13px] font-semibold text-on-surface break-all">{credenciais.username}</p>
              </div>
            </div>
            <p className="text-[11px] text-on-surface-variant">
              No primeiro acesso o sistema pede a alteração da palavra-passe.
            </p>
          </div>
        )}
      </Modal>

      {/* ==================== CONVERTER PEDIDO EM CONTA DE TESTE ==================== */}
      <Modal
        isOpen={!!modalConverter}
        onClose={function () { setModalConverter(null); }}
        title={modalConverter ? "Criar conta de teste · " + modalConverter.empresa : "Criar conta de teste"}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={function () { setModalConverter(null); }}>Cancelar</Button>
            <Button onClick={converterPedido} disabled={convertendo}>
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              {convertendo ? "A criar..." : "Criar conta e enviar credenciais"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-primary/5 border border-primary/20 p-3.5 text-[12px] text-on-surface-variant leading-relaxed">
            Será criada a organização <strong className="text-on-surface">{modalConverter && modalConverter.empresa}</strong> e uma
            conta de administrador com o email <strong className="text-on-surface">{modalConverter && modalConverter.email}</strong>.
            As credenciais são enviadas para esse email e a conta expira automaticamente ao fim do período de teste.
          </div>
          <div>
            <label className={labelCls}>Plano</label>
            <select value={planoId} onChange={function (e) { escolherPlanoConverter(e.target.value); }} className={inputCls}>
              <option value="">Sem plano (apenas teste)</option>
              {planos.map(function (p) {
                return (
                  <option key={p.id} value={p.id}>
                    {p.nome} · {Number(p.preco_mensal).toLocaleString("pt-AO")} Kz/mês
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className={labelCls}>Duração do teste (dias)</label>
            <input
              type="number"
              min="1"
              max="365"
              value={diasTeste}
              onChange={function (e) { setDiasManual(true); setDiasTeste(parseInt(e.target.value, 10) || 1); }}
              className={inputCls}
            />
            <p className="text-[11px] text-on-surface-variant mt-1">Por omissão, a duração do plano escolhido (ou 7 dias sem plano). Podes alterar à mão. Findo o prazo a conta é bloqueada até reactivação pelo suporte.</p>
          </div>
        </div>
      </Modal>

      {/* ==================== CREDENCIAIS DA CONTA DE TESTE ==================== */}
      <Modal
        isOpen={!!credenciaisDemo}
        onClose={function () { setCredenciaisDemo(null); }}
        title="Conta de teste criada"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={copiarCredenciais}>
              <span className="material-symbols-outlined text-[18px]">content_copy</span>
              Copiar
            </Button>
            <Button onClick={function () { setCredenciaisDemo(null); }}>Entendido</Button>
          </>
        }
      >
        {credenciaisDemo && (
          <div className="space-y-3">
            {credenciaisDemo.email && !credenciaisDemo.email.enviado && (
              <p className="rounded-lg bg-error-container text-error text-[12px] p-3 leading-relaxed">
                A conta foi criada, mas o email não foi enviado: {credenciaisDemo.email.mensagem}
                {" "}Entregue as credenciais abaixo ao cliente.
              </p>
            )}
            <div className="rounded-lg bg-surface-container/60 border border-outline-variant/40 p-4 space-y-3">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Organização</p>
                <p className="text-[13px] font-semibold text-on-surface">
                  {(credenciaisDemo.organizacao && credenciaisDemo.organizacao.nome) || (modalConverter && modalConverter.empresa) || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Email de acesso</p>
                <p className="text-[13px] font-semibold text-on-surface break-all">
                  {(credenciaisDemo.administrador && credenciaisDemo.administrador.email) || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Palavra-passe temporária</p>
                <p className="text-[14px] font-bold text-on-surface break-all font-mono">{credenciaisDemo.password_temporaria}</p>
              </div>
              {credenciaisDemo.subscricao && (
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Teste até</p>
                  <p className="text-[13px] font-semibold text-on-surface">{credenciaisDemo.subscricao.data_fim}</p>
                </div>
              )}
            </div>
            <p className="text-[11px] text-on-surface-variant">
              Esta palavra-passe só é mostrada uma vez. O utilizador será obrigado a alterá-la no primeiro acesso.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
