"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Send, CheckCircle2 } from "lucide-react";
import api from "@/lib/api";

// Pagina publica: o utilizador indica o email e a API envia o link de
// recuperacao. A resposta e sempre a mesma para nao revelar se o email existe.
export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErro("");
    try {
      await api.post("/auth/recuperar-senha", { email: email.trim() });
      setEnviado(true);
    } catch (err) {
      setErro((err && err.message) || "Não foi possível enviar o pedido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md bg-surface rounded-2xl border border-outline-variant/40 shadow-sm p-7 sm:p-9">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-xl font-extrabold italic text-white">s</span>
            <span className="text-xl font-extrabold tracking-tight text-on-surface">SGHR</span>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded text-[12px] font-semibold text-on-surface-variant transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft size={15} /> Login
          </Link>
        </div>

        {enviado ? (
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#e8f7f0] text-[#0f766e]">
              <CheckCircle2 size={26} />
            </div>
            <h1 className="text-[22px] font-bold tracking-tight text-on-surface">Verifique o seu e-mail</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-on-surface-variant">
              Se <strong className="text-on-surface break-all">{email.trim()}</strong> pertencer a uma conta com o e-mail confirmado,
              enviámos um link para criar uma nova palavra-passe.
            </p>
            <div className="mt-4 rounded-xl border border-outline-variant/40 bg-background px-4 py-3 text-left text-[13px] leading-relaxed text-on-surface-variant">
              <p className="font-semibold text-on-surface">O que fazer agora:</p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>Abra a caixa de entrada deste e-mail.</li>
                <li>Não encontrou? Veja a pasta de lixo eletrónico (Spam).</li>
                <li>Abra o link e crie a nova palavra-passe. O link vale 30 minutos.</li>
              </ol>
            </div>
            <div className="mt-6 space-y-2">
              <button
                type="button"
                onClick={() => setEnviado(false)}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-outline-variant/60 bg-surface text-[14px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary"
              >
                Usar outro e-mail
              </button>
              <Link
                href="/login"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-[14px] font-bold text-white transition-colors hover:bg-[#001b66]"
              >
                Voltar ao login
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-[22px] font-bold tracking-tight text-on-surface">Recuperar palavra-passe</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-on-surface-variant/80">
              Indique o e-mail da sua conta. Enviamos um link para criar uma nova palavra-passe.
            </p>

            {erro && (
              <div role="alert" className="mt-5 rounded-xl border border-error/15 bg-error-container px-3.5 py-3 text-[13px] font-semibold text-error">
                {erro}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                  E-mail
                </label>
                <div className="relative">
                  <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    spellCheck={false}
                    placeholder="nome@empresa.co.ao"
                    className="h-12 w-full rounded-xl border border-outline-variant/60 bg-surface pl-11 pr-4 text-[14px] text-on-surface transition-all placeholder:text-outline/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#001b66] hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                {loading ? "A enviar..." : (<><Send size={16} /> Enviar link de recuperação</>)}
              </button>
            </form>

            <p className="mt-6 border-t border-outline-variant/30 pt-5 text-center text-[12px] leading-relaxed text-on-surface-variant/70">
              Lembrou-se da palavra-passe? <Link href="/login" className="font-semibold text-primary hover:underline">Iniciar sessão</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
