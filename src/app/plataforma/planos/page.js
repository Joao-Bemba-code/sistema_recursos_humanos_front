"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";

var FORM_VAZIO = {
  nome: "",
  subtitulo: "",
  descricao: "",
  funcionalidades: "",
  preco_mensal: "0",
  duracao_dias: "30",
  max_utilizadores: "",
  modulos: [],
  destaque: false,
  activo: true,
};

// Lista local dos modulos do sistema. Serve de reserva caso a API de modulos
// nao esteja disponivel, para o formulario de planos nunca ficar vazio.
var MODULOS_FALLBACK = [
  { chave: "colaboradores", nome: "Colaboradores" },
  { chave: "contratos", nome: "Contratos" },
  { chave: "departamentos", nome: "Departamentos" },
  { chave: "assiduidade", nome: "Assiduidade" },
  { chave: "faltas", nome: "Faltas e Atrasos" },
  { chave: "ferias", nome: "Férias" },
  { chave: "avaliacao", nome: "Avaliação" },
  { chave: "formacao", nome: "Formação" },
  { chave: "folha_salarial", nome: "Folha Salarial" },
  { chave: "pedidos", nome: "Pedidos" },
  { chave: "advertencias", nome: "Advertências" },
  { chave: "processos_disciplinares", nome: "Processos Disciplinares" },
  { chave: "utilizadores", nome: "Utilizadores" },
  { chave: "relatorios", nome: "Relatórios" },
  { chave: "configuracoes", nome: "Configurações" },
  { chave: "portal", nome: "Portal" },
  { chave: "comunicados", nome: "Comunicados" },
  { chave: "tarefas", nome: "Gestão de Tarefas" },
  { chave: "documentos_colaborador", nome: "Documentos de Colaborador" },
];

var inputCls =
  "w-full px-3.5 py-2.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors";
var labelCls = "block text-[12px] font-semibold text-on-surface mb-1.5";
var btnAcaoCls = "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 bg-surface text-[11px] font-semibold text-on-surface-variant hover:border-primary/60 hover:text-primary transition-colors cursor-pointer whitespace-nowrap";
var btnPerigoCls = "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 bg-surface text-[11px] font-semibold text-on-surface-variant hover:border-error/60 hover:text-error transition-colors cursor-pointer whitespace-nowrap";
var btnSucessoCls = "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 bg-surface text-[11px] font-semibold text-success hover:border-success/60 transition-colors cursor-pointer whitespace-nowrap";

function formatarKz(valor) {
  var n = Number(valor) || 0;
  return n.toLocaleString("pt-AO") + " Kz";
}

export default function PlanosPage() {
  const toast = useToast();
  const [planos, setPlanos] = useState([]);
  const [modulos, setModulos] = useState(MODULOS_FALLBACK);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [modal, setModal] = useState(null); // null | { modo: "criar" } | { modo: "editar", plano }
  const [form, setForm] = useState(FORM_VAZIO);
  const [guardando, setGuardando] = useState(false);
  const [aProcessar, setAProcessar] = useState(null);

  const avisar = useCallback(function (tipo, texto) {
    if (toast && toast.addToast) toast.addToast(tipo, texto);
  }, [toast]);

  const carregar = useCallback(async function () {
    setLoading(true);
    try {
      var resultados = await Promise.allSettled([
        api.get("/api/planos"),
        api.get("/api/plataforma/modulos"),
      ]);
      if (resultados[0].status === "fulfilled") {
        setPlanos(resultados[0].value.dados || []);
      }
      if (resultados[1].status === "fulfilled" && Array.isArray(resultados[1].value.dados) && resultados[1].value.dados.length > 0) {
        setModulos(resultados[1].value.dados);
      } else {
        setModulos(MODULOS_FALLBACK);
      }
      if (resultados[0].status === "rejected") {
        setErro(resultados[0].reason.message || "Não foi possível carregar os planos");
      } else {
        setErro("");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(function () { carregar(); }, [carregar]);

  var abrirNovo = function () {
    setForm(FORM_VAZIO);
    setModal({ modo: "criar" });
  };

  var abrirEditar = function (plano) {
    setForm({
      nome: plano.nome || "",
      subtitulo: plano.subtitulo || "",
      descricao: plano.descricao || "",
      funcionalidades: Array.isArray(plano.funcionalidades) ? plano.funcionalidades.join("\n") : "",
      preco_mensal: plano.preco_mensal !== null && plano.preco_mensal !== undefined ? String(Number(plano.preco_mensal)) : "0",
      duracao_dias: String(plano.duracao_dias || 30),
      max_utilizadores: plano.max_utilizadores ? String(plano.max_utilizadores) : "",
      modulos: Array.isArray(plano.modulos) ? plano.modulos.slice() : [],
      destaque: plano.destaque === true,
      activo: plano.activo !== false,
    });
    setModal({ modo: "editar", plano: plano });
  };

  var alterar = function (campo, valor) {
    setForm(function (anterior) {
      var novo = Object.assign({}, anterior);
      novo[campo] = valor;
      return novo;
    });
  };

  var alternarModulo = function (chave) {
    setForm(function (anterior) {
      var lista = (anterior.modulos || []).slice();
      var idx = lista.indexOf(chave);
      if (idx === -1) lista.push(chave);
      else lista.splice(idx, 1);
      return Object.assign({}, anterior, { modulos: lista });
    });
  };

  var guardar = async function () {
    if (guardando || !modal) return;
    if (String(form.nome || "").trim().length < 2) {
      avisar("error", "Indique o nome do plano");
      return;
    }
    var preco = Number(form.preco_mensal);
    if (!isFinite(preco) || preco < 0) {
      avisar("error", "O preço não pode ser negativo");
      return;
    }
    var duracao = parseInt(form.duracao_dias, 10);
    if (!isFinite(duracao) || duracao < 1) {
      avisar("error", "A duração deve ser pelo menos 1 dia");
      return;
    }
    var maximo = form.max_utilizadores === "" ? null : parseInt(form.max_utilizadores, 10);
    if (maximo !== null && (!isFinite(maximo) || maximo < 1)) {
      avisar("error", "O máximo de utilizadores deve ser pelo menos 1 (ou vazio para sem limite)");
      return;
    }

    var funcionalidades = String(form.funcionalidades || "")
      .split("\n")
      .map(function (linha) { return linha.trim(); })
      .filter(Boolean);

    var corpo = {
      nome: String(form.nome).trim(),
      subtitulo: String(form.subtitulo || "").trim(),
      descricao: String(form.descricao || "").trim(),
      funcionalidades: funcionalidades,
      preco_mensal: preco,
      duracao_dias: duracao,
      max_utilizadores: maximo,
      modulos: form.modulos,
      destaque: !!form.destaque,
      activo: !!form.activo,
    };

    setGuardando(true);
    try {
      if (modal.modo === "criar") {
        await api.post("/api/planos", corpo);
        avisar("success", "Plano criado");
      } else {
        await api.put("/api/planos/" + modal.plano.id, corpo);
        avisar("success", "Plano actualizado");
      }
      setModal(null);
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setGuardando(false);
    }
  };

  var alterarActivo = async function (plano, activo) {
    if (aProcessar) return;
    setAProcessar(plano.id);
    try {
      await api.put("/api/planos/" + plano.id, { activo: activo });
      avisar("success", activo ? "Plano reactivado" : "Plano desactivado");
      await carregar();
    } catch (e) {
      avisar("error", e.message);
    } finally {
      setAProcessar(null);
    }
  };

  var nomeModulo = function (chave) {
    var m = modulos.find(function (x) { return x.chave === chave; });
    return m ? m.nome : chave;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Planos e preços"
        subtitulo="Planos vendidos às organizações: preço, duração, módulos e limite de utilizadores"
        breadcrumb={[{ label: "Plataforma", href: "/plataforma" }, { label: "Planos" }]}
        acoes={
          <>
            <button
              type="button"
              onClick={carregar}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/60 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              Actualizar
            </button>
            <Button onClick={abrirNovo}>
              <span className="material-symbols-outlined text-[18px]">add</span>
              Novo plano
            </Button>
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-outline-variant/40 bg-surface-card px-4 py-3">
        <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0">info</span>
        <p className="text-[12px] text-on-surface-variant leading-relaxed">
          Cada plano define o preço mensal, a duração e o limite de utilizadores da organização. Os módulos marcados
          ficam incluídos no plano; sem módulos marcados, o plano inclui todos os módulos.
        </p>
      </div>

      {erro && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {erro}
          <button type="button" onClick={carregar} className="ml-auto underline">Tentar de novo</button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map(function (i) {
            return <div key={i} className="h-56 rounded-xl bg-surface-container animate-pulse" />;
          })}
        </div>
      ) : planos.length === 0 ? (
        <div className="bg-surface-card border border-outline-variant/40 rounded-xl py-14 px-6 text-center">
          <span className="material-symbols-outlined text-[36px] text-outline block mb-2">workspace_premium</span>
          <p className="text-[14px] font-semibold text-on-surface">Ainda não há planos</p>
          <p className="text-[12px] text-on-surface-variant mt-1">Crie o primeiro plano para começar a vender.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {planos.map(function (plano) {
            var activo = plano.activo !== false;
            var mods = Array.isArray(plano.modulos) ? plano.modulos : [];
            return (
              <div key={plano.id} className={"bg-surface-card border rounded-xl p-5 flex flex-col gap-3 " + (activo ? "border-outline-variant/40" : "border-outline-variant/30 opacity-80")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-on-surface truncate">{plano.nome}</p>
                    {plano.subtitulo && <p className="text-[11px] font-semibold text-primary mt-0.5">{plano.subtitulo}</p>}
                    {plano.descricao && <p className="text-[12px] text-on-surface-variant mt-1 leading-snug">{plano.descricao}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {activo ? <Badge variant="success">Activo</Badge> : <Badge variant="outline" className="text-on-surface-variant">Inactivo</Badge>}
                    {plano.destaque && <Badge variant="info">Destaque</Badge>}
                  </div>
                </div>

                <div>
                  <p className="text-[22px] font-bold text-on-surface leading-none">{formatarKz(plano.preco_mensal)}</p>
                  <p className="text-[11px] text-on-surface-variant mt-1">por mês · {plano.duracao_dias} dias de duração</p>
                </div>

                <div className="rounded-lg bg-surface-container/60 border border-outline-variant/30 px-3 py-2 space-y-1">
                  <p className="text-[12px] text-on-surface">
                    <span className="font-semibold">Utilizadores:</span>{" "}
                    {plano.max_utilizadores ? "até " + plano.max_utilizadores : "sem limite"}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Módulos:</span>{" "}
                    {mods.length === 0 ? "todos os módulos" : mods.length + " módulo(s)"}
                  </p>
                </div>

                {mods.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {mods.map(function (chave) {
                      return <Badge key={chave} variant="outline" className="text-on-surface-variant">{nomeModulo(chave)}</Badge>;
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-1">
                  <button type="button" onClick={function () { abrirEditar(plano); }} className={btnAcaoCls}>
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Editar
                  </button>
                  {activo ? (
                    <button
                      type="button"
                      onClick={function () { alterarActivo(plano, false); }}
                      disabled={aProcessar === plano.id}
                      className={btnPerigoCls}
                    >
                      <span className="material-symbols-outlined text-[16px]">power_settings_new</span>
                      {aProcessar === plano.id ? "A guardar..." : "Desactivar"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={function () { alterarActivo(plano, true); }}
                      disabled={aProcessar === plano.id}
                      className={btnSucessoCls}
                    >
                      <span className="material-symbols-outlined text-[16px]">power_settings_new</span>
                      {aProcessar === plano.id ? "A guardar..." : "Reactivar"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={!!modal}
        onClose={function () { setModal(null); }}
        title={modal && modal.modo === "editar" ? "Editar plano · " + modal.plano.nome : "Novo plano"}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={function () { setModal(null); }}>Cancelar</Button>
            <Button onClick={guardar} disabled={guardando}>
              <span className="material-symbols-outlined text-[18px]">save</span>
              {guardando ? "A guardar..." : modal && modal.modo === "editar" ? "Guardar alterações" : "Criar plano"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Nome do plano *</label>
              <input type="text" value={form.nome} onChange={function (e) { alterar("nome", e.target.value); }} className={inputCls} placeholder="Ex: Profissional" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Texto curto acima do nome (landing page)</label>
              <input type="text" value={form.subtitulo} onChange={function (e) { alterar("subtitulo", e.target.value); }} className={inputCls} placeholder="Ex: Para equipas em crescimento" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Descrição</label>
              <textarea
                rows={2}
                value={form.descricao}
                onChange={function (e) { alterar("descricao", e.target.value); }}
                className={inputCls + " resize-none"}
                placeholder="Mais controlo sobre as rotinas de RH..."
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>O que inclui (uma linha por item)</label>
              <textarea
                rows={4}
                value={form.funcionalidades}
                onChange={function (e) { alterar("funcionalidades", e.target.value); }}
                className={inputCls + " resize-none"}
                placeholder={"Área do colaborador\nPedidos e aprovações\nFérias e documentos"}
              />
              <p className="text-[11px] text-on-surface-variant mt-1">Estes itens aparecem na lista "O que inclui" de cada plano na landing page.</p>
            </div>
            <div>
              <label className={labelCls}>Preço mensal (Kz) *</label>
              <input type="number" min="0" step="0.01" value={form.preco_mensal} onChange={function (e) { alterar("preco_mensal", e.target.value); }} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Duração (dias) *</label>
              <input type="number" min="1" max="3650" value={form.duracao_dias} onChange={function (e) { alterar("duracao_dias", e.target.value); }} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Máximo de utilizadores</label>
              <input type="number" min="1" value={form.max_utilizadores} onChange={function (e) { alterar("max_utilizadores", e.target.value); }} className={inputCls} placeholder="Vazio = sem limite" />
              <p className="text-[11px] text-on-surface-variant mt-1">Limite de contas de utilizador da organização. Vazio significa sem limite.</p>
            </div>
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Estado</label>
                <label className="flex items-center gap-2 h-[42px] px-3.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 cursor-pointer">
                  <input type="checkbox" checked={!!form.activo} onChange={function (e) { alterar("activo", e.target.checked); }} />
                  <span className="text-[13px] text-on-surface">Plano activo (disponível para venda)</span>
                </label>
              </div>
              <div>
                <label className={labelCls}>Destaque na landing page</label>
                <label className="flex items-center gap-2 h-[42px] px-3.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 cursor-pointer">
                  <input type="checkbox" checked={!!form.destaque} onChange={function (e) { alterar("destaque", e.target.checked); }} />
                  <span className="text-[13px] text-on-surface">Mostrar como &quot;MAIS ABRANGENTE&quot;</span>
                </label>
              </div>
            </div>
          </div>

          <div className="border-t border-outline-variant/30 pt-4">
            <h4 className="text-[12px] font-bold text-on-surface uppercase tracking-wider mb-1">Módulos incluídos</h4>
            <p className="text-[11px] text-on-surface-variant mb-3">Deixe todos desmarcados para incluir todos os módulos do sistema.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
                {modulos.map(function (m) {
                  var marcado = form.modulos.indexOf(m.chave) !== -1;
                  return (
                    <label
                      key={m.chave}
                      className={"flex items-center gap-2 px-3 py-2 rounded-lg border text-[12px] cursor-pointer transition-colors " +
                        (marcado ? "border-primary/60 bg-primary/5 text-on-surface" : "border-outline-variant/40 text-on-surface-variant hover:bg-surface-container/60")}
                    >
                      <input type="checkbox" checked={marcado} onChange={function () { alternarModulo(m.chave); }} />
                      {m.nome}
                    </label>
                  );
                })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
