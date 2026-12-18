"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

// Conta da plataforma vai para a area de plataforma; colaborador para o
// portal; os restantes para o painel da sua organizacao.
function destinoDe(u) {
  if (u && u.super_admin) return "/plataforma";
  const perfilNome = u && u.perfil ? u.perfil.nome : "";
  return perfilNome === "Colaborador" ? "/dashboard/portal" : "/dashboard";
}

const destaques = [
  "Pedidos, férias e documentos no mesmo sítio",
  "Acompanhamento claro de cada aprovação",
  "Acessos definidos por perfil e organização",
];

export default function LoginForm() {
  const router = useRouter();
  const auth = useAuth();
  const login = auth ? auth.login : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPalavraPasse, setMostrarPalavraPasse] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (auth && auth.isAuthenticated && auth.utilizador && !loading) {
      router.replace(destinoDe(auth.utilizador));
    }
  }, [auth, router, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (login) {
        const response = await login(email, password);
        router.push(destinoDe(response.utilizador));
      }
    } catch (err) {
      setError(err.message || "Credenciais inválidas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Painel de marca */}
      <aside className="hidden lg:flex relative w-[46%] shrink-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#001b66] via-primary to-[#4648d4] px-12 py-12 text-white xl:px-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "26px 26px" }} />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 text-2xl font-extrabold italic shadow-lg ring-1 ring-white/20">s</span>
            <span className="text-2xl font-extrabold tracking-tight">SGHR</span>
          </div>
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/60">Sistema de Gestão de Recursos Humanos</p>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">
            A gestão de pessoas, <span className="text-[#b9c6ff]">mais simples.</span>
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-white/70">
            Um espaço único para a sua equipa tratar de pedidos, assiduidade, férias e documentos.
          </p>
          <ul className="mt-9 space-y-4">
            {destaques.map((texto) => (
              <li key={texto} className="flex items-start gap-3 text-[13px] text-white/85">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#9ff0c8]" />
                <span>{texto}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-3 border-t border-white/15 pt-6 text-[11px] text-white/55">
          <span className="h-px w-8 bg-white/30" />
          Multi-organização · Acesso por perfil
        </div>
      </aside>

      {/* Formulário */}
      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-9 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 lg:hidden">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-lg font-extrabold italic text-white">s</span>
              <span className="text-base font-extrabold tracking-tight text-on-surface">SGHR</span>
            </div>
            <Link href="/" className="ml-auto inline-flex items-center gap-2 text-[12px] font-semibold text-on-surface-variant transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded">
              <ArrowLeft size={15} /> Voltar ao início
            </Link>
          </div>

          <div className="mb-8">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary/80 lg:hidden">Sistema de Gestão de Recursos Humanos</p>
            <h2 className="text-[28px] font-bold tracking-tight text-on-surface">Iniciar sessão</h2>
            <p className="mt-1.5 text-[14px] text-on-surface-variant/80">Insira as suas credenciais para aceder ao sistema.</p>
          </div>

          {error && (
            <div role="alert" className="mb-6 flex items-start gap-2.5 rounded-xl border border-error/15 bg-error-container px-3.5 py-3 text-[13px] font-semibold text-error">
              <span className="mt-0.5">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate={false}>
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">Email</label>
              <div className="relative">
                <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="nome@empresa.co.ao"
                  className="h-12 w-full rounded-xl border border-outline-variant/60 bg-surface pl-11 pr-4 text-[14px] text-on-surface transition-all placeholder:text-outline/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="palavra-passe" className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/70">Palavra-passe</label>
              <div className="relative">
                <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
                <input
                  id="palavra-passe"
                  type={mostrarPalavraPasse ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Introduza a palavra-passe"
                  className="h-12 w-full rounded-xl border border-outline-variant/60 bg-surface pl-11 pr-12 text-[14px] text-on-surface transition-all placeholder:text-outline/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPalavraPasse(!mostrarPalavraPasse)}
                  aria-label={mostrarPalavraPasse ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
                  aria-pressed={mostrarPalavraPasse}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-outline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {mostrarPalavraPasse ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#001b66] hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
                  A entrar...
                </>
              ) : (
                <>
                  Aceder à plataforma
                  <ArrowRight size={17} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 border-t border-outline-variant/30 pt-6 text-center text-[11px] leading-relaxed text-on-surface-variant/60">
            Precisa de acesso? Fale com o administrador da sua organização.
          </p>
        </div>
      </main>
    </div>
  );
}
