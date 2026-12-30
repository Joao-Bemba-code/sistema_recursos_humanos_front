"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

function formatarData(valor) {
  if (!valor) return "—";
  try {
    return new Date(valor).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) { return "—"; }
}

var FILTROS = [
  { valor: "email_nao_verificado", label: "E-mail por confirmar" },
  { valor: "sem_2fa", label: "Sem 2FA" },
  { valor: "todos", label: "Todas as contas" },
];

export default function SegurancaPlataformaPage() {
  const toast = useToast();
  const avisar = useCallback(function (tipo, texto) {
    if (toast && toast.addToast) toast.addToast(tipo, texto);
  }, [toast]);

  const [filtro, setFiltro] = useState("email_nao_verificado");
  const [buscaInput, setBuscaInput] = useState("");
  const [busca, setBusca] = useState("");
  const [contas, setContas] = useState([]);
  const [resumo, setResumo] = useState({ total_contas: 0, email_nao_verificado: 0, sem_2fa: 0 });
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [confirmacao, setConfirmacao] = useState(null);
  const [aExecutar, setAExecutar] = useState(false);

  const carregar = useCallback(async function (f, b) {
    setCarregando(true);
    setErro("");
    try {
      var qs = "?filtro=" + encodeURIComponent(f || filtro) + (b || busca ? "&search=" + encodeURIComponent(b || busca) : "");
      var r = await api.get("/api/plataforma/seguranca/contas" + qs);
      setContas((r && r.dados) || []);
      if (r && r.resumo) setResumo(r.resumo);
    } catch (err) {
      setErro((err && err.message) || "Não foi possível carregar as contas.");
    } finally {
      setCarregando(false);
    }
  }, [filtro, busca]);

  useEffect(function () {
    carregar(filtro, busca);
  }, [filtro, busca, carregar]);

  var aplicarBusca = function (e) {
    e.preventDefault();
    setBusca(buscaInput.trim());
  };

  var executarAccao = async function () {
    if (!confirmacao) return;
    setAExecutar(true);
    try {
      await confirmacao.executar();
      setConfirmacao(null);
      carregar(filtro, busca);
    } catch (err) {
      avisar("error", (err && err.message) || "Não foi possível concluir a acção.");
    } finally {
      setAExecutar(false);
    }
  };

  var pedirConfirmarEmail = function (conta) {
    setConfirmacao({
      titulo: "Confirmar e-mail",
      mensagem: "Confirma que o e-mail " + conta.email + " pertence a " + (conta.nome_completo || "esta conta") + "? A conta passa a poder entrar sem confirmação.",
      textoConfirmar: "Confirmar e-mail",
      variante: "normal",
      executar: async function () {
        await api.post("/api/plataforma/seguranca/contas/" + conta.id + "/verificar-email", { verificado: true });
        avisar("success", "E-mail marcado como confirmado.");
      },
    });
  };

  var pedirMarcarNaoConfirmado = function (conta) {
    setConfirmacao({
      titulo: "Marcar e-mail como não confirmado",
      mensagem: "A conta " + (conta.nome_completo || conta.email) + " passa a ter de confirmar o e-mail no próximo acesso. Use apenas se suspeitar que o e-mail não é real.",
      textoConfirmar: "Marcar como não confirmado",
      variante: "perigo",
      executar: async function () {
        await api.post("/api/plataforma/seguranca/contas/" + conta.id + "/verificar-email", { verificado: false });
        avisar("success", "E-mail marcado como não confirmado.");
      },
    });
  };

  var pedirRepor2fa = function (conta) {
    setConfirmacao({
      titulo: "Repor verificação em dois passos",
      mensagem: "O 2FA de " + (conta.nome_completo || conta.email) + " será desligado e os dispositivos confiáveis removidos. O utilizador configura de novo no próximo acesso.",
      textoConfirmar: "Repor 2FA",
      variante: "perigo",
      executar: async function () {
        await api.post("/api/plataforma/seguranca/contas/" + conta.id + "/repor-2fa", {});
        avisar("success", "Verificação em dois passos reposta.");
      },
    });
  };

  return (
    <div>
      <PageHeader
        titulo="Segurança das contas"
        subtitulo="Contas com e-mail por confirmar e sem verificação em dois passos, em todas as organizações."
        acoes={
          <button
            type="button"
            onClick={function () { carregar(filtro, busca); }}
            disabled={carregando}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-outline-variant/60 bg-surface text-[12px] font-bold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Actualizar
          </button>
        }
      />

      {/* Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="rounded-xl border border-outline-variant/50 bg-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">Contas de organizações</p>
          <p className="mt-1 text-[26px] font-bold text-on-surface leading-none">{resumo.total_contas || 0}</p>
        </div>
        <div className="rounded-xl border border-outline-variant/50 bg-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">E-mail por confirmar</p>
          <p className="mt-1 text-[26px] font-bold text-[#b45309] leading-none">{resumo.email_nao_verificado || 0}</p>
        </div>
        <div className="rounded-xl border border-outline-variant/50 bg-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">Sem verificação em dois passos</p>
          <p className="mt-1 text-[26px] font-bold text-primary leading-none">{resumo.sem_2fa || 0}</p>
        </div>
      </div>

      <div className="rounded-xl border border-outline-variant/50 bg-surface p-4 sm:p-5 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]">mark_email_read</span>
          </div>
          <div className="min-w-0 text-[12.5px] text-on-surface-variant space-y-1.5">
            <p className="text-[13px] font-bold text-on-surface">Como funcionam as confirmações</p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li><strong className="text-on-surface">Contas novas</strong> só entram depois de confirmar o e-mail (link enviado por e-mail) ou depois de o administrador confirmar aqui.</li>
              <li><strong className="text-on-surface">Contas antigas</strong> continuam a entrar normalmente, mas ficam marcadas como <strong className="text-on-surface">E-mail por confirmar</strong> até serem confirmadas.</li>
              <li>Se o e-mail for falso, corrija o e-mail na gestão de utilizadores da organização; depois confirme aqui ou marque como não confirmado para exigir confirmação.</li>
              <li>O <strong className="text-on-surface">2FA</strong> é obrigatório na conta da plataforma e opcional (recomendado) nas restantes. Pode ser reposto se o utilizador perder o telemóvel.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTROS.map(function (f) {
            var activo = filtro === f.valor;
            return (
              <button
                key={f.valor}
                type="button"
                onClick={function () { setFiltro(f.valor); }}
                className={"inline-flex items-center h-9 px-3.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer " +
                  (activo ? "bg-primary text-white" : "border border-outline-variant/60 bg-surface text-on-surface-variant hover:text-on-surface")}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <form onSubmit={aplicarBusca} className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">search</span>
            <input
              value={buscaInput}
              onChange={function (e) { setBuscaInput(e.target.value); }}
              placeholder="Pesquisar nome, e-mail ou utilizador"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface border border-outline-variant/50 text-[12.5px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-3.5 rounded-lg border border-outline-variant/60 bg-surface text-[12px] font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
          >
            Pesquisar
          </button>
        </form>
      </div>

      {erro && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold mb-4">
          <span className="material-symbols-outlined text-[20px]">error</span>
          <span>{erro}</span>
          <button type="button" onClick={function () { carregar(filtro, busca); }} className="ml-auto underline cursor-pointer">Tentar de novo</button>
        </div>
      )}

      {carregando && !contas.length ? (
        <div className="py-12 text-center text-[13px] text-on-surface-variant">A carregar contas...</div>
      ) : !contas.length ? (
        <div className="rounded-xl border border-dashed border-outline-variant/60 bg-surface-container/30 py-12 px-4 text-center">
          <span className="material-symbols-outlined text-[34px] text-outline">verified_user</span>
          <p className="text-[14px] font-bold text-on-surface mt-2">Nenhuma conta encontrada</p>
          <p className="text-[12px] text-on-surface-variant mt-1 max-w-md mx-auto">
            {filtro === "email_nao_verificado"
              ? "Todas as contas desta lista têm o e-mail confirmado."
              : "Não há contas para mostrar com estes critérios."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-outline-variant/50 bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-surface-container/50 border-b border-outline-variant/40">
                <tr className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                  <th className="px-4 py-3">Conta</th>
                  <th className="px-4 py-3">E-mail</th>
                  <th className="px-4 py-3">Organização</th>
                  <th className="px-4 py-3">2FA</th>
                  <th className="px-4 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {contas.map(function (c) {
                  return (
                    <tr key={c.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="text-[13px] font-semibold text-on-surface">{c.nome_completo || "—"}</p>
                        <p className="text-[11.5px] text-on-surface-variant mt-0.5">
                          {c.username || "—"}{c.perfil_nome ? " · " + c.perfil_nome : ""}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {c.super_admin && <Badge variant="info">Plataforma</Badge>}
                          {c.activo === false && <Badge variant="outline">Inactiva</Badge>}
                          {c.bloqueado && <Badge variant="warning">Bloqueada</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[12.5px] text-on-surface break-all">{c.email}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {c.email_verificado ? (
                            <Badge variant="success">Confirmado</Badge>
                          ) : (
                            <Badge variant="warning">Por confirmar</Badge>
                          )}
                          {!c.email_verificado && c.email_verificacao_obrigatoria && (
                            <span className="text-[11px] font-semibold text-error">Exige confirmação para entrar</span>
                          )}
                        </div>
                        {c.email_verificado_em && (
                          <p className="text-[11px] text-on-surface-variant/75 mt-1">Confirmado em {formatarData(c.email_verificado_em)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-on-surface-variant">
                        {c.organizacao_nome || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {c.dois_fatores_activo ? (
                          <Badge variant="success">Activo</Badge>
                        ) : (
                          <Badge variant="outline">Inactivo</Badge>
                        )}
                        <p className="text-[11px] text-on-surface-variant/75 mt-1">Último acesso: {formatarData(c.ultimo_login)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-end gap-1.5">
                          {c.email_verificado ? (
                            <button
                              type="button"
                              onClick={function () { pedirMarcarNaoConfirmado(c); }}
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 text-[11.5px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-[16px]">unpublished</span>
                              Marcar não confirmado
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={function () { pedirConfirmarEmail(c); }}
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-primary/40 bg-primary/5 text-[11.5px] font-bold text-primary hover:bg-primary/10 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-[16px]">mark_email_read</span>
                              Confirmar e-mail
                            </button>
                          )}
                          {c.dois_fatores_activo && (
                            <button
                              type="button"
                              onClick={function () { pedirRepor2fa(c); }}
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline-variant/60 text-[11.5px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                              Repor 2FA
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmacao}
        titulo={confirmacao ? confirmacao.titulo : ""}
        mensagem={confirmacao ? confirmacao.mensagem : ""}
        textoConfirmar={aExecutar ? "A processar..." : (confirmacao ? confirmacao.textoConfirmar : "Confirmar")}
        textoCancelar="Cancelar"
        variante={confirmacao ? confirmacao.variante : "normal"}
        onConfirm={aExecutar ? function () {} : executarAccao}
        onCancel={aExecutar ? function () {} : function () { setConfirmacao(null); }}
      />
    </div>
  );
}
