"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import PageHeader from "@/components/ui/PageHeader";
import Configurar2FA from "@/components/seguranca/Configurar2FA";

function formatarDataHora(valor) {
  if (!valor) return "—";
  try {
    return new Date(valor).toLocaleString("pt-PT", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch (e) {
    return "—";
  }
}

export default function SegurancaPage() {
  const auth = useAuth();
  const toast = useToast();
  const utilizador = auth ? auth.utilizador : null;
  const avisar = useCallback(function (tipo, texto) {
    if (toast && toast.addToast) toast.addToast(tipo, texto);
  }, [toast]);

  const [dispositivos, setDispositivos] = useState([]);
  const [carregandoDisp, setCarregandoDisp] = useState(false);
  const [diasLembranca, setDiasLembranca] = useState(14);

  // Gestao do 2FA activo
  const [modo, setModo] = useState(null); // "codigos" | "desativar"
  const [password, setPassword] = useState("");
  const [codigo, setCodigo] = useState("");
  const [aProcessar, setAProcessar] = useState(false);
  const [erroGestao, setErroGestao] = useState("");
  const [codigosNovos, setCodigosNovos] = useState([]);
  const [codigosConfirmados, setCodigosConfirmados] = useState(false);

  // Email
  const [aReenviar, setAReenviar] = useState(false);
  const [mensagemEmail, setMensagemEmail] = useState("");
  const [erroEmail, setErroEmail] = useState("");

  // Gestao do 2FA (codigo por e-mail para confirmar accoes sensiveis)
  const [mensagemGestao, setMensagemGestao] = useState("");
  const [aEnviarCodigo, setAEnviarCodigo] = useState(false);

  // Alterar o proprio e-mail (utilizadores do painel, nao o portal do colaborador)
  const [modoEmail, setModoEmail] = useState(false);
  const [novoEmail, setNovoEmail] = useState("");
  const [senhaEmail, setSenhaEmail] = useState("");
  const [aAlterarEmail, setAAlterarEmail] = useState(false);
  const [erroAlterarEmail, setErroAlterarEmail] = useState("");
  const [mensagemAlterarEmail, setMensagemAlterarEmail] = useState("");

  const doisFatoresActivo = !!(utilizador && utilizador.dois_fatores_activo);
  const emailVerificado = !!(utilizador && utilizador.email_verificado);
  const perfilPrincipal = utilizador && utilizador.perfil ? utilizador.perfil.nome : "";
  const ehPortalColaborador = perfilPrincipal === "Colaborador";
  const doisFatoresObrigatorio = !!(utilizador && utilizador.exigir_2fa);
  const temCodigosRecuperacao = !!(utilizador && Number(utilizador.dois_fatores_codigos_restantes) > 0);

  const carregarDispositivos = useCallback(async function () {
    if (!doisFatoresActivo) {
      setDispositivos([]);
      return;
    }
    setCarregandoDisp(true);
    try {
      const r = await api.get("/auth/2fa/dispositivos");
      setDispositivos((r && r.dados) || []);
      if (r && r.dias_lembranca) setDiasLembranca(r.dias_lembranca);
    } catch (e) {
      setDispositivos([]);
    } finally {
      setCarregandoDisp(false);
    }
  }, [doisFatoresActivo]);

  useEffect(function () {
    Promise.resolve().then(function () { carregarDispositivos(); });
  }, [carregarDispositivos]);

  const reenviarEmail = async function () {
    setAReenviar(true);
    setMensagemEmail("");
    setErroEmail("");
    try {
      const r = await api.post("/auth/email/reenviar-verificacao", {});
      setMensagemEmail((r && r.mensagem) || "Pedido enviado.");
    } catch (e) {
      setErroEmail((e && e.message) || "Não foi possível enviar o e-mail agora.");
    } finally {
      setAReenviar(false);
    }
  };

  const abrirModo = function (novoModo) {
    setModo(novoModo);
    setPassword("");
    setCodigo("");
    setErroGestao("");
    setMensagemGestao("");
    setCodigosNovos([]);
    setCodigosConfirmados(false);
  };

  const enviarCodigoGestao = async function () {
    setAEnviarCodigo(true);
    setErroGestao("");
    setMensagemGestao("");
    try {
      const r = await api.post("/auth/2fa/enviar-codigo", {});
      setMensagemGestao((r && r.mensagem) || "Código enviado para o seu e-mail.");
    } catch (e) {
      setErroGestao((e && e.message) || "Não foi possível enviar o código por e-mail.");
    } finally {
      setAEnviarCodigo(false);
    }
  };

  const submeterAlterarEmail = async function (e) {
    e.preventDefault();
    setAAlterarEmail(true);
    setErroAlterarEmail("");
    setMensagemAlterarEmail("");
    try {
      const r = await api.put("/auth/change-email", { new_email: novoEmail.trim(), current_password: senhaEmail });
      setMensagemAlterarEmail((r && r.mensagem) || "E-mail alterado. Confirme o novo endereço pelo link enviado.");
      setNovoEmail("");
      setSenhaEmail("");
      setModoEmail(false);
      if (auth && auth.refreshUtilizador) await auth.refreshUtilizador();
    } catch (e) {
      setErroAlterarEmail((e && e.message) || "Não foi possível alterar o e-mail.");
    } finally {
      setAAlterarEmail(false);
    }
  };

  const submeterGestao = async function (e) {
    e.preventDefault();
    if (!modo) return;
    setAProcessar(true);
    setErroGestao("");
    try {
      if (modo === "codigos") {
        const r = await api.post("/auth/2fa/codigos-recuperacao", { password: password, codigo: codigo.trim() });
        setCodigosNovos((r && r.codigos_recuperacao) || []);
        setCodigosConfirmados(false);
        setPassword("");
        setCodigo("");
        setModo(null);
        avisar("success", "Novos códigos de recuperação gerados.");
      } else {
        await api.post("/auth/2fa/desativar", { password: password, codigo: codigo.trim() });
        setModo(null);
        avisar("success", "Verificação em dois passos desactivada.");
        if (auth && auth.refreshUtilizador) await auth.refreshUtilizador();
        carregarDispositivos();
      }
    } catch (err) {
      setErroGestao((err && err.message) || "Não foi possível concluir a operação.");
    } finally {
      setAProcessar(false);
    }
  };

  const revogarDispositivo = async function (id) {
    try {
      const r = await api.delete("/auth/2fa/dispositivos/" + id);
      avisar("success", (r && r.mensagem) || "Dispositivo removido.");
      carregarDispositivos();
    } catch (e) {
      avisar("error", (e && e.message) || "Não foi possível remover o dispositivo.");
    }
  };

  const revogarTodos = async function () {
    try {
      const r = await api.delete("/auth/2fa/dispositivos");
      avisar("success", (r && r.mensagem) || "Dispositivos removidos.");
      carregarDispositivos();
    } catch (e) {
      avisar("error", (e && e.message) || "Não foi possível remover os dispositivos.");
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        titulo="Segurança da conta"
        subtitulo="Confirme o seu e-mail e proteja o acesso com verificação em dois passos."
        breadcrumb={[{ label: "Início", href: "/dashboard" }, { label: "Segurança" }]}
      />

      {/* Email */}
      <section className="bg-surface rounded-xl border border-outline-variant/40 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className={"w-10 h-10 rounded-xl grid place-items-center flex-shrink-0 " + (emailVerificado ? "bg-[#e8f7f0] text-[#0f766e]" : "bg-[#fff7e6] text-[#b45309]")}>
            <span className="material-symbols-outlined text-[21px]">{emailVerificado ? "mark_email_read" : "mail"}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-bold text-on-surface">E-mail</h2>
              <span className={"inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold " + (emailVerificado ? "bg-[#e8f7f0] text-[#0f766e]" : "bg-[#fff7e6] text-[#b45309]")}>
                {emailVerificado ? "Confirmado" : "Por confirmar"}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-on-surface-variant break-all">{utilizador ? utilizador.email : "—"}</p>
            {emailVerificado ? (
              <p className="mt-1.5 text-[12.5px] text-on-surface-variant/80">
                O e-mail desta conta está confirmado. Se mudar de e-mail, será necessário confirmar o novo endereço.
              </p>
            ) : (
              <>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-on-surface-variant/85">
                  Ainda não confirmámos este e-mail. Se for um e-mail real, receba o link de confirmação e abra-o.
                  {ehPortalColaborador
                    ? " Se o e-mail estiver errado, peça ao administrador da sua organização para o corrigir."
                    : " Se o e-mail estiver errado, pode alterá-lo mais abaixo."}
                </p>
                {mensagemEmail && (
                  <div className="mt-3 rounded-xl border border-outline-variant/40 bg-background px-3.5 py-2.5 text-[12.5px] text-on-surface">
                    {mensagemEmail}
                  </div>
                )}
                {erroEmail && (
                  <div className="mt-3 rounded-xl border border-error/15 bg-error-container px-3.5 py-2.5 text-[12.5px] font-semibold text-error">
                    {erroEmail}
                  </div>
                )}
                <button
                  type="button"
                  onClick={reenviarEmail}
                  disabled={aReenviar}
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface px-4 text-[13px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  {aReenviar ? "A enviar..." : "Reenviar e-mail de confirmação"}
                </button>
              </>
            )}
            {mensagemAlterarEmail && (
              <div className="mt-3 rounded-xl border border-[#0f766e]/20 bg-[#e8f7f0] px-3.5 py-2.5 text-[12.5px] text-on-surface">
                {mensagemAlterarEmail}
              </div>
            )}
            {!ehPortalColaborador && (
              <div className="mt-4">
                {!modoEmail ? (
                  <button
                    type="button"
                    onClick={function () { setModoEmail(true); setErroAlterarEmail(""); setMensagemAlterarEmail(""); }}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface px-4 text-[13px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">edit</span>
                    Alterar e-mail
                  </button>
                ) : (
                  <form onSubmit={submeterAlterarEmail} className="rounded-xl border border-outline-variant/40 bg-background p-4 space-y-3">
                    <p className="text-[13px] font-bold text-on-surface">Alterar o meu e-mail</p>
                    <p className="text-[12px] leading-relaxed text-on-surface-variant">
                      Depois de alterar, o novo endereço fica por confirmar até abrir o link que enviarmos para lá.
                    </p>
                    {erroAlterarEmail && (
                      <div className="rounded-xl border border-error/15 bg-error-container px-3.5 py-2.5 text-[12.5px] font-semibold text-error">
                        {erroAlterarEmail}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="novo-email" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70 mb-1">Novo e-mail</label>
                        <input
                          id="novo-email"
                          type="email"
                          value={novoEmail}
                          onChange={function (e) { setNovoEmail(e.target.value); }}
                          required
                          autoComplete="email"
                          spellCheck={false}
                          placeholder="novo@empresa.co.ao"
                          className="h-10 w-full rounded-lg border border-outline-variant/60 bg-surface px-3 text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="senha-email" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70 mb-1">Palavra-passe actual</label>
                        <input
                          id="senha-email"
                          type="password"
                          value={senhaEmail}
                          onChange={function (e) { setSenhaEmail(e.target.value); }}
                          required
                          autoComplete="current-password"
                          className="h-10 w-full rounded-lg border border-outline-variant/60 bg-surface px-3 text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={aAlterarEmail}
                        className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        {aAlterarEmail ? "A alterar..." : "Guardar novo e-mail"}
                      </button>
                      <button
                        type="button"
                        onClick={function () { setModoEmail(false); setErroAlterarEmail(""); setNovoEmail(""); setSenhaEmail(""); }}
                        disabled={aAlterarEmail}
                        className="inline-flex h-10 items-center rounded-xl border border-outline-variant/60 px-4 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-50 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2FA */}
      {!doisFatoresActivo ? (
        <Configurar2FA
          onConcluido={async function () {
            avisar("success", "Verificação em dois passos activada.");
            if (auth && auth.refreshUtilizador) await auth.refreshUtilizador();
            carregarDispositivos();
          }}
        />
      ) : (
        <>
          <section className="bg-surface rounded-xl border border-outline-variant/40 p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl grid place-items-center flex-shrink-0 bg-[#e8f7f0] text-[#0f766e]">
                <span className="material-symbols-outlined text-[21px]">verified_user</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[15px] font-bold text-on-surface">Verificação em dois passos</h2>
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-[#e8f7f0] text-[#0f766e]">Activa</span>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-on-surface-variant/85">
                  A sua conta está protegida com um código temporário enviado para o seu e-mail.
                  {doisFatoresObrigatorio
                    ? " Esta protecção é obrigatória nas contas de administração."
                    : " Pode desactivar quando quiser, confirmando a palavra-passe e um código."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {temCodigosRecuperacao && (
                    <button
                      type="button"
                      onClick={function () { abrirModo("codigos"); }}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface px-4 text-[13px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">autorenew</span>
                      Gerar novos códigos de recuperação
                    </button>
                  )}
                  {!doisFatoresObrigatorio && (
                    <button
                      type="button"
                      onClick={function () { abrirModo("desativar"); }}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-error/30 bg-surface px-4 text-[13px] font-semibold text-error transition-colors hover:bg-error/5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">lock_open</span>
                      Desactivar
                    </button>
                  )}
                </div>

                {modo && (
                  <form onSubmit={submeterGestao} className="mt-4 rounded-xl border border-outline-variant/40 bg-background p-4 space-y-3">
                    <p className="text-[13px] font-bold text-on-surface">
                      {modo === "codigos" ? "Confirmar identidade para gerar novos códigos" : "Confirmar identidade para desactivar"}
                    </p>
                    <p className="text-[12px] text-on-surface-variant">
                      Os códigos de recuperação antigos deixam de funcionar {modo === "codigos" ? "depois de gerar os novos" : "e o dispositivo deixa de ser lembrado"}.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={enviarCodigoGestao}
                        disabled={aEnviarCodigo}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface px-3 text-[12px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">mail</span>
                        {aEnviarCodigo ? "A enviar..." : "Receber código por e-mail"}
                      </button>
                      {mensagemGestao && (
                        <span className="text-[12px] text-on-surface-variant">{mensagemGestao}</span>
                      )}
                    </div>
                    {erroGestao && (
                      <div className="rounded-xl border border-error/15 bg-error-container px-3.5 py-2.5 text-[12.5px] font-semibold text-error">
                        {erroGestao}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70 mb-1">Palavra-passe</label>
                        <input
                          type="password"
                          value={password}
                          onChange={function (e) { setPassword(e.target.value); }}
                          required
                          autoComplete="current-password"
                          className="h-10 w-full rounded-lg border border-outline-variant/60 bg-surface px-3 text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70 mb-1">Código por e-mail ou da aplicação</label>
                        <input
                          value={codigo}
                          onChange={function (e) { setCodigo(e.target.value); }}
                          required
                          autoComplete="one-time-code"
                          placeholder="123456"
                          className="h-10 w-full rounded-lg border border-outline-variant/60 bg-surface px-3 text-[13px] font-mono tracking-wider text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={aProcessar}
                        className={"inline-flex h-10 items-center rounded-xl px-4 text-[13px] font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer " + (modo === "desativar" ? "bg-error hover:bg-error/90" : "bg-primary hover:bg-[#001b66]")}
                      >
                        {aProcessar ? "A confirmar..." : (modo === "codigos" ? "Gerar códigos" : "Desactivar 2FA")}
                      </button>
                      <button
                        type="button"
                        onClick={function () { abrirModo(null); }}
                        disabled={aProcessar}
                        className="inline-flex h-10 items-center rounded-xl border border-outline-variant/60 px-4 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-50 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {codigosNovos.length > 0 && (
                  <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.03] p-4">
                    <p className="text-[13px] font-bold text-on-surface">Novos códigos de recuperação</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-on-surface-variant">
                      Guarde-os agora num local seguro. Cada código serve para entrar uma única vez e não voltam a ser mostrados.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {codigosNovos.map(function (c) {
                        return (
                          <code key={c} className="rounded-lg border border-outline-variant/40 bg-surface px-2 py-2 text-center font-mono text-[13px] font-semibold tracking-wider text-on-surface">
                            {c}
                          </code>
                        );
                      })}
                    </div>
                    <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[12.5px] text-on-surface">
                      <input
                        type="checkbox"
                        checked={codigosConfirmados}
                        onChange={function (e) { setCodigosConfirmados(e.target.checked); }}
                        className="mt-0.5 h-4 w-4 cursor-pointer accent-[#0f766e]"
                      />
                      <span>Já guardei estes códigos num local seguro.</span>
                    </label>
                    <button
                      type="button"
                      onClick={function () { setCodigosNovos([]); setCodigosConfirmados(false); }}
                      disabled={!codigosConfirmados}
                      className="mt-3 inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-[12px] font-bold text-white hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      Concluir
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Dispositivos confiaveis */}
          <section className="bg-surface rounded-xl border border-outline-variant/40 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold text-on-surface">Dispositivos confiáveis</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-on-surface-variant/85">
                  Estes dispositivos não pedem código durante {diasLembranca} dias. Se perdeu um aparelho ou usou um computador público, remova-o aqui.
                </p>
              </div>
              {dispositivos.length > 0 && (
                <button
                  type="button"
                  onClick={revogarTodos}
                  className="inline-flex h-9 items-center rounded-lg border border-outline-variant/60 px-3 text-[12px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer"
                >
                  Remover todos
                </button>
              )}
            </div>

            {carregandoDisp ? (
              <p className="mt-4 text-[13px] text-on-surface-variant">A carregar dispositivos...</p>
            ) : dispositivos.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-outline-variant/60 bg-background/50 px-4 py-5 text-center">
                <p className="text-[13px] font-semibold text-on-surface">Nenhum dispositivo confiável</p>
                <p className="mt-1 text-[12px] text-on-surface-variant">
                  Ao entrar com 2FA, marque &ldquo;Lembrar este dispositivo por {diasLembranca} dias&rdquo; para não pedir código sempre.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-outline-variant/30 rounded-xl border border-outline-variant/40 overflow-hidden">
                {dispositivos.map(function (d) {
                  return (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 bg-background/40 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-on-surface break-words">{d.nome || "Dispositivo"}</p>
                        <p className="text-[11.5px] text-on-surface-variant mt-0.5">
                          Válido até {formatarDataHora(d.expira_em)}
                          {d.ultima_utilizacao_em ? " · Último uso " + formatarDataHora(d.ultima_utilizacao_em) : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={function () { revogarDispositivo(d.id); }}
                        className="inline-flex h-8 items-center rounded-lg border border-outline-variant/60 px-2.5 text-[11.5px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer"
                      >
                        Remover
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
