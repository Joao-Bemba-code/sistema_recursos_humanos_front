"use client";

import { useState } from "react";
import { ShieldCheck, Mail, AlertTriangle, CheckCircle2, Send } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

// Assistente de activacao da verificacao em dois passos POR EMAIL.
// Metodo principal: o sistema envia um codigo de 6 digitos para o email
// confirmado da conta; o utilizador introduz o codigo para confirmar.
// Usado na pagina /dashboard/seguranca, no bloqueio obrigatorio do painel
// (administradores) e no painel da plataforma (super-admin).
export default function Configurar2FA({ onConcluido, onCancelar }) {
  const auth = useAuth();
  const utilizador = auth ? auth.utilizador : null;
  const emailVerificado = !!(utilizador && utilizador.email_verificado);

  const [passo, setPasso] = useState("inicio"); // inicio | codigo | concluido
  const [codigo, setCodigo] = useState("");
  const [emailMascarado, setEmailMascarado] = useState("");
  const [info, setInfo] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [aReenviarEmail, setAReenviarEmail] = useState(false);
  const [msgEmail, setMsgEmail] = useState("");

  const pedirCodigo = async () => {
    setLoading(true);
    setErro("");
    try {
      const res = await api.post("/auth/2fa/email/iniciar", {});
      setEmailMascarado((res && res.email_mascarado) || "");
      setInfo((res && res.mensagem) || "Enviámos um código de 6 dígitos para o seu e-mail.");
      setCodigo("");
      setPasso("codigo");
    } catch (err) {
      setErro((err && err.message) || "Não foi possível enviar o código por e-mail.");
    } finally {
      setLoading(false);
    }
  };

  const confirmar = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErro("");
    try {
      const res = await api.post("/auth/2fa/email/confirmar", { codigo: codigo.trim() });
      setInfo((res && res.mensagem) || "Verificação em dois passos activada.");
      setPasso("concluido");
    } catch (err) {
      setErro((err && err.message) || "Código inválido. Confirme o código recebido no e-mail.");
    } finally {
      setLoading(false);
    }
  };

  const reenviarEmailConfirmacao = async () => {
    setAReenviarEmail(true);
    setMsgEmail("");
    try {
      const r = await api.post("/auth/email/reenviar-verificacao", {});
      setMsgEmail((r && r.mensagem) || "Enviámos um link de confirmação para o seu e-mail.");
    } catch (err) {
      setMsgEmail((err && err.message) || "Não foi possível enviar o e-mail agora.");
    } finally {
      setAReenviarEmail(false);
    }
  };

  const concluir = async () => {
    setLoading(true);
    try {
      if (auth && auth.refreshUtilizador) await auth.refreshUtilizador();
      if (onConcluido) onConcluido();
    } finally {
      setLoading(false);
    }
  };

  if (!emailVerificado) {
    return (
      <div className="rounded-2xl border border-outline-variant/40 bg-surface p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff7e6] text-[#b45309]">
            <Mail size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] font-bold text-on-surface">Confirme primeiro o seu e-mail</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-on-surface-variant">
              A verificação em dois passos envia o código para o seu e-mail. Confirme o endereço
              {utilizador && utilizador.email ? <> <strong className="text-on-surface break-all">{utilizador.email}</strong></> : null} para continuar.
            </p>
            {msgEmail && (
              <div className="mt-3 rounded-xl border border-outline-variant/40 bg-background px-3.5 py-2.5 text-[12.5px] text-on-surface">
                {msgEmail}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={reenviarEmailConfirmacao}
                disabled={aReenviarEmail}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={15} />
                {aReenviarEmail ? "A enviar..." : "Reenviar e-mail de confirmação"}
              </button>
              {onCancelar && (
                <button
                  type="button"
                  onClick={onCancelar}
                  className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-outline-variant/60 px-4 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (passo === "inicio") {
    return (
      <div className="rounded-2xl border border-outline-variant/40 bg-surface p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] font-bold text-on-surface">Verificação em dois passos</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-on-surface-variant">
              Proteja a sua conta com um código de 6 dígitos enviado para o seu e-mail
              {utilizador && utilizador.email ? <> (<strong className="text-on-surface break-all">{utilizador.email}</strong>)</> : null}. Mesmo que alguém
              descubra a sua palavra-passe, não consegue entrar sem o código.
            </p>
            {erro && (
              <div className="mt-3 rounded-xl border border-error/15 bg-error-container px-3.5 py-2.5 text-[13px] font-semibold text-error">
                {erro}
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={pedirCodigo}
                disabled={loading}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={15} />
                {loading ? "A enviar código..." : "Enviar código para o meu e-mail"}
              </button>
              {onCancelar && (
                <button
                  type="button"
                  onClick={onCancelar}
                  className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-outline-variant/60 px-4 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (passo === "codigo") {
    return (
      <div className="rounded-2xl border border-outline-variant/40 bg-surface p-6">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Mail size={20} />
          </div>
          <div>
            <h3 className="text-[16px] font-bold text-on-surface">Introduza o código recebido</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-on-surface-variant">
              {info || "Enviámos um código de 6 dígitos para o seu e-mail."}
              {" "}Não encontrou? Veja o lixo eletrónico (Spam) ou peça um novo código.
            </p>
          </div>
        </div>

        {erro && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-error/15 bg-error-container px-3.5 py-2.5 text-[13px] font-semibold text-error">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={confirmar} className="space-y-3">
          <div>
            <label htmlFor="codigo-ativar-2fa-email" className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
              Código de 6 dígitos
            </label>
            <input
              id="codigo-ativar-2fa-email"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className="h-11 w-full rounded-xl border border-outline-variant/60 bg-surface px-3.5 text-center font-mono text-[18px] tracking-[0.3em] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading || codigo.replace(/\D/g, "").length < 6}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "A confirmar..." : "Confirmar e activar"}
            </button>
            <button
              type="button"
              onClick={pedirCodigo}
              disabled={loading}
              className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-outline-variant/60 px-4 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-50"
            >
              Reenviar código
            </button>
            <button
              type="button"
              onClick={() => { setPasso("inicio"); setErro(""); setCodigo(""); }}
              disabled={loading}
              className="inline-flex h-10 cursor-pointer items-center rounded-xl px-3 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-50"
            >
              Voltar
            </button>
            {onCancelar && (
              <button
                type="button"
                onClick={onCancelar}
                className="inline-flex h-10 cursor-pointer items-center rounded-xl px-3 text-[13px] font-semibold text-on-surface-variant hover:text-on-surface"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f7f0] text-[#0f766e]">
          <CheckCircle2 size={22} />
        </div>
        <div>
          <h3 className="text-[16px] font-bold text-on-surface">Verificação em dois passos activada</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-on-surface-variant">
            {info || "Ao entrar, será enviado um código de 6 dígitos para o seu e-mail."}
          </p>
          <button
            type="button"
            onClick={concluir}
            disabled={loading}
            className="mt-4 inline-flex h-10 cursor-pointer items-center rounded-xl bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#001b66] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "A concluir..." : "Concluir"}
          </button>
        </div>
      </div>
    </div>
  );
}
