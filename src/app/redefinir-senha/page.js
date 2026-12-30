"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Eye, EyeOff, LockKeyhole, Link2Off, Clock } from "lucide-react";
import api from "@/lib/api";

// Pagina publica aberta a partir do link enviado por e-mail.
// 1) Le o token ?token=... e confirma no servidor se ainda e valido.
// 2) So com o token valido mostra o formulario da nova palavra-passe.
var FORMATO_TOKEN = /^[a-f0-9]{64}$/i;

export default function RedefinirSenhaPage() {
  const [estado, setEstado] = useState("a-verificar"); // a-verificar | valido | invalido | expirado | indisponivel | erro
  const [token, setToken] = useState("");
  const [emailMascarado, setEmailMascarado] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    var valor = "";
    try {
      valor = new URLSearchParams(window.location.search).get("token") || "";
    } catch (e) {
      valor = "";
    }
    valor = valor.trim();
    setToken(valor);

    if (!valor || !FORMATO_TOKEN.test(valor)) {
      setEstado("invalido");
      return;
    }

    var activo = true;
    api.post("/auth/redefinir-senha/validar", { token: valor })
      .then(function (r) {
        if (!activo) return;
        if (r && r.valido) {
          setEmailMascarado((r && r.email_mascarado) || "");
          setEstado("valido");
        } else {
          var motivo = (r && r.motivo) || "invalido";
          setEstado(motivo === "expirado" ? "expirado" : (motivo === "indisponivel" ? "indisponivel" : "invalido"));
        }
      })
      .catch(function () {
        if (activo) setEstado("erro");
      });

    return function () { activo = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro("");
    if (password !== confirmar) {
      setErro("As duas palavras-passe não coincidem.");
      return;
    }
    setLoading(true);
    try {
      const r = await api.post("/auth/redefinir-senha", { token: token, password: password });
      setSucesso(
        (r && r.mensagem) || "Palavra-passe alterada com sucesso. Já pode iniciar sessão com a nova palavra-passe."
      );
    } catch (err) {
      // Link usado entretanto ou expirado: volta ao ecra de link invalido.
      if (err && err.status === 400 && /expir|inválido|invalido/i.test(String(err.message || ""))) {
        setEstado(/expir/i.test(String(err.message || "")) ? "expirado" : "invalido");
      }
      setErro((err && err.message) || "Link inválido ou expirado. Peça um novo link de recuperação.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md bg-surface rounded-2xl border border-outline-variant/40 shadow-sm p-7 sm:p-9">
        <div className="mb-6 inline-flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-xl font-extrabold italic text-white">s</span>
          <span className="text-xl font-extrabold tracking-tight text-on-surface">SGHR</span>
        </div>

        {sucesso ? (
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#e8f7f0] text-[#0f766e]">
              <span className="material-symbols-outlined text-[26px]">lock_reset</span>
            </div>
            <h1 className="text-[20px] font-bold text-on-surface">Palavra-passe alterada</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-on-surface-variant">{sucesso}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-[14px] font-bold text-white transition-colors hover:bg-[#001b66]"
            >
              Ir para o login
            </Link>
          </div>
        ) : estado === "a-verificar" ? (
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 rounded-full border-4 border-outline-variant border-t-primary animate-spin" />
            <h1 className="text-[18px] font-bold text-on-surface">A verificar o link...</h1>
            <p className="mt-2 text-[13px] text-on-surface-variant">Isto leva apenas alguns segundos.</p>
          </div>
        ) : estado !== "valido" ? (
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-error-container text-error">
              {estado === "expirado" ? <Clock size={26} /> : <Link2Off size={26} />}
            </div>
            <h1 className="text-[20px] font-bold text-on-surface">
              {estado === "expirado" ? "O link expirou" : estado === "indisponivel" ? "Conta indisponível" : estado === "erro" ? "Não foi possível verificar" : "Link inválido"}
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-on-surface-variant">
              {estado === "expirado"
                ? "O link de recuperação já não é válido (vale 30 minutos e só pode ser usado uma vez). Peça um novo link."
                : estado === "indisponivel"
                ? "Esta conta está desactivada ou bloqueada. Contacte o administrador."
                : estado === "erro"
                ? "Não foi possível confirmar o link agora. Verifique a ligação e tente novamente."
                : "Este link não tem um código de recuperação válido. Abra o link completo que recebeu no e-mail, ou peça um novo."}
            </p>
            <div className="mt-6 space-y-2">
              {estado !== "indisponivel" && (
                <Link
                  href="/recuperar-senha"
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-[14px] font-bold text-white transition-colors hover:bg-[#001b66]"
                >
                  Pedir novo link
                </Link>
              )}
              <Link
                href="/login"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-outline-variant/60 bg-surface text-[14px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary"
              >
                Voltar ao login
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-[22px] font-bold tracking-tight text-on-surface">Criar nova palavra-passe</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-on-surface-variant/80">
              {emailMascarado ? <>Conta: <strong className="text-on-surface">{emailMascarado}</strong>. </> : null}
              Use pelo menos 8 caracteres, com letras e números. Não use palavras-passe comuns.
            </p>

            {erro && (
              <div role="alert" className="mt-5 rounded-xl border border-error/15 bg-error-container px-3.5 py-3 text-[13px] font-semibold text-error">
                {erro}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="nova-palavra-passe" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                  Nova palavra-passe
                </label>
                <div className="relative">
                  <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
                  <input
                    id="nova-palavra-passe"
                    type={mostrar ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Nova palavra-passe"
                    className="h-12 w-full rounded-xl border border-outline-variant/60 bg-surface pl-11 pr-12 text-[14px] text-on-surface transition-all placeholder:text-outline/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrar(!mostrar)}
                    aria-label={mostrar ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
                    aria-pressed={mostrar}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-outline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {mostrar ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="confirmar-palavra-passe" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">
                  Confirmar palavra-passe
                </label>
                <div className="relative">
                  <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
                  <input
                    id="confirmar-palavra-passe"
                    type={mostrar ? "text" : "password"}
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Repita a nova palavra-passe"
                    className="h-12 w-full rounded-xl border border-outline-variant/60 bg-surface pl-11 pr-4 text-[14px] text-on-surface transition-all placeholder:text-outline/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#001b66] hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
              >
                {loading ? "A guardar..." : "Alterar palavra-passe"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
