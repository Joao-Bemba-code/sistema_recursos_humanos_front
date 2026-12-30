"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

export default function PlatformLoginForm() {
  const router = useRouter();
  const auth = useAuth();
  const loginPlataforma = auth ? auth.loginPlataforma : null;
  const verificar2fa = auth ? auth.verificar2fa : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [etapa, setEtapa] = useState("credenciais");
  const [desafio, setDesafio] = useState("");
  const [codigo, setCodigo] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [info2fa, setInfo2fa] = useState({ mensagem: "", emailVerificado: false, aEnviar: false, erro: "" });

  useEffect(() => {
    if (etapa !== "credenciais") return;
    if (auth && !auth.loading && auth.isAuthenticated && auth.utilizador && auth.utilizador.super_admin && !loading) {
      router.replace("/plataforma");
    }
  }, [auth, router, loading, etapa]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!loginPlataforma) throw new Error("Serviço indisponível");
      const response = await loginPlataforma(email.trim(), password);
      if (response && response.requer_2fa) {
        setDesafio(response.desafio);
        setCodigo("");
        setInfo2fa({
          mensagem: response.mensagem || "",
          emailVerificado: !!response.email_verificado,
          aEnviar: false,
          erro: "",
        });
        setEtapa("codigo");
        return;
      }
      if (!response || !response.utilizador || !response.utilizador.super_admin) {
        if (auth && auth.logout) auth.logout();
        throw new Error("Esta conta não tem acesso à plataforma.");
      }
      router.replace("/plataforma");
    } catch (err) {
      setError(err.message || "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!verificar2fa) throw new Error("Serviço indisponível");
      const response = await verificar2fa(desafio, codigo.trim(), lembrar, email.trim());
      if (!response || !response.utilizador || !response.utilizador.super_admin) {
        if (auth && auth.logout) auth.logout();
        throw new Error("Esta conta não tem acesso à plataforma.");
      }
      router.replace("/plataforma");
    } catch (err) {
      setError(err.message || "Código inválido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const reenviarCodigoEmail = async () => {
    setInfo2fa((s) => Object.assign({}, s, { aEnviar: true, erro: "" }));
    try {
      const r = await api.post("/auth/2fa/enviar-email", { desafio });
      setInfo2fa((s) => Object.assign({}, s, {
        aEnviar: false,
        mensagem: (r && r.mensagem) || s.mensagem,
        erro: (r && r.enviado === false && !r.aguarde_segundos) ? "Não foi possível enviar o código por e-mail agora." : "",
      }));
    } catch (err) {
      setInfo2fa((s) => Object.assign({}, s, {
        aEnviar: false,
        erro: (err && err.message) || "Não foi possível enviar o código por e-mail.",
      }));
    }
  };

  const voltar = () => {
    setEtapa("credenciais");
    setDesafio("");
    setCodigo("");
    setInfo2fa({ mensagem: "", emailVerificado: false, aEnviar: false, erro: "" });
    setError("");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-white">shield_person</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-on-surface leading-tight">Plataforma SGHR</h1>
            <p className="text-[11px] text-on-surface-variant/60">Gestão de organizações</p>
          </div>
        </div>

        <div className="bg-surface-card border border-outline-variant/30 rounded-2xl p-6 sm:p-7">
          {etapa === "credenciais" ? (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-on-surface tracking-tight mb-1">Acesso da plataforma</h2>
                <p className="text-[13px] text-on-surface-variant/70">
                  Área reservada ao super administrador das organizações.
                </p>
              </div>

              {error && (
                <div className="flex items-center gap-2.5 w-full p-3.5 mb-5 text-[13px] font-semibold rounded-xl bg-error-container text-error border border-error/10">
                  <span className="material-symbols-outlined text-[20px]">error</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/60 uppercase tracking-wider block">
                    Email
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[20px] text-outline">email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="username"
                      placeholder="nome@empresa.co.ao"
                      className="w-full h-11 pl-10 pr-4 bg-background border border-outline-variant/50 rounded-xl text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-outline"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-on-surface-variant/60 uppercase tracking-wider block">
                    Palavra-passe
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[20px] text-outline">lock</span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="w-full h-11 pl-10 pr-4 bg-background border border-outline-variant/50 rounded-xl text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-outline"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 mt-1 inline-flex items-center justify-center gap-2 bg-primary text-white text-[14px] font-semibold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      A entrar...
                    </>
                  ) : (
                    <>
                      Entrar na plataforma
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6">
                <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <span className="material-symbols-outlined text-[24px]">verified_user</span>
                </div>
                <h2 className="text-xl font-bold text-on-surface tracking-tight mb-1">Verificação em dois passos</h2>
                <p className="text-[13px] text-on-surface-variant/70">
                  {info2fa.mensagem || "Introduza o código de 6 dígitos enviado para o seu e-mail. Também pode usar um código da aplicação autenticadora ou de recuperação."}
                </p>
              </div>

              {error && (
                <div className="flex items-center gap-2.5 w-full p-3.5 mb-5 text-[13px] font-semibold rounded-xl bg-error-container text-error border border-error/10">
                  <span className="material-symbols-outlined text-[20px]">error</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerify} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="codigo-2fa-plataforma" className="text-[11px] font-bold text-on-surface-variant/60 uppercase tracking-wider block">
                    Código de verificação
                  </label>
                  <input
                    id="codigo-2fa-plataforma"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    spellCheck={false}
                    placeholder="123456 ou código de recuperação"
                    className="w-full h-11 px-4 bg-background border border-outline-variant/50 rounded-xl text-[14px] text-center font-mono tracking-wider focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-[12px] placeholder:tracking-normal placeholder:text-outline"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-on-surface">
                  <input
                    type="checkbox"
                    checked={lembrar}
                    onChange={(e) => setLembrar(e.target.checked)}
                    className="mt-0.5 h-4 w-4 cursor-pointer accent-primary"
                  />
                  <span>
                    Lembrar este dispositivo por 14 dias
                    <span className="block text-[11px] text-on-surface-variant/60">Não será pedido código neste navegador durante 2 semanas.</span>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading || !codigo.trim()}
                  className="w-full h-11 mt-1 inline-flex items-center justify-center gap-2 bg-primary text-white text-[14px] font-semibold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      A verificar...
                    </>
                  ) : (
                    <>
                      Confirmar e entrar
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 rounded-xl border border-outline-variant/40 bg-background px-3.5 py-3">
                {info2fa.erro && (
                  <p className="mb-2 text-[12.5px] font-semibold text-error">{info2fa.erro}</p>
                )}
                {info2fa.emailVerificado ? (
                  <>
                    <p className="text-[12.5px] leading-relaxed text-on-surface-variant">
                      Não recebeu o código? Veja o lixo eletrónico (Spam) ou peça um novo.
                    </p>
                    <button
                      type="button"
                      onClick={reenviarCodigoEmail}
                      disabled={info2fa.aEnviar || !desafio}
                      className="mt-2 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface px-3 text-[12px] font-semibold text-on-surface transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {info2fa.aEnviar ? "A enviar..." : "Reenviar código por e-mail"}
                    </button>
                  </>
                ) : (
                  <p className="text-[12.5px] leading-relaxed text-on-surface-variant">
                    O e-mail desta conta ainda não está confirmado. Use o código da aplicação autenticadora ou um código de recuperação.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={voltar}
                className="mt-4 text-[12px] font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              >
                ← Voltar e corrigir e-mail ou palavra-passe
              </button>
            </>
          )}

          {etapa === "credenciais" && (
            <div className="mt-5 pt-5 border-t border-outline-variant/30 text-center">
              <Link href="/login" className="text-[12px] font-semibold text-primary hover:underline">
                Voltar ao login do sistema
              </Link>
            </div>
          )}
        </div>

        <p className="text-[11px] text-on-surface-variant/60 text-center mt-4 leading-relaxed">
          Só contas da plataforma entram aqui. Administradores e colaboradores de uma organização usam o login normal.
        </p>
      </div>
    </div>
  );
}
