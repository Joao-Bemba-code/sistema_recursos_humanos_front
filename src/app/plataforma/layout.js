"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/Toast";
import Configurar2FA from "@/components/seguranca/Configurar2FA";

var ABAS = [
  { href: "/plataforma", label: "Visão geral", icone: "dashboard" },
  { href: "/plataforma/planos", label: "Planos", icone: "workspace_premium" },
  { href: "/plataforma/metricas", label: "Gráficos", icone: "bar_chart" },
  { href: "/plataforma/auditoria", label: "Auditoria", icone: "history" },
  { href: "/plataforma/suporte", label: "Suporte", icone: "forum" },
  { href: "/plataforma/seguranca", label: "Segurança", icone: "security" },
  { href: "/plataforma/integracoes", label: "Integrações", icone: "api" },
];

export default function PlataformaLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const auth = useAuth();

  var noLogin = pathname === "/plataforma/login" || pathname.indexOf("/plataforma/login/") === 0;
  var superAdmin = !!(auth && auth.utilizador && auth.utilizador.super_admin);

  useEffect(function () {
    if (noLogin) return;
    if (!auth || auth.loading) return;
    if (!auth.isAuthenticated) {
      router.replace("/plataforma/login");
      return;
    }
    // so entra depois de o perfil ter sido confirmado pela API (sessaoValida).
    // Isto impede que um localStorage manipulado mostre o painel sequer por
    // uns instantes antes do redirect.
    if (!auth.sessaoValida || !superAdmin) {
      router.replace("/dashboard");
    }
  }, [auth && auth.loading, auth && auth.isAuthenticated, auth && auth.sessaoValida, superAdmin, router, noLogin]);

  var sair = function () {
    if (auth && auth.logout) auth.logout();
    router.replace("/plataforma/login");
  };

  if (noLogin) {
    return children;
  }

  if (auth && auth.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-outline-variant border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-on-surface-variant">A carregar...</p>
        </div>
      </div>
    );
  }

  if (!auth || !auth.isAuthenticated) {
    return null;
  }

  // Nao renderizar nada do painel para quem nao e super-admin validado.
  if (!auth.sessaoValida || !superAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-outline-variant border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-on-surface-variant">A redirecionar...</p>
        </div>
      </div>
    );
  }

  // Conta da plataforma e obrigada a ter 2FA: sem isso so mostra a configuracao.
  if (auth.utilizador && !auth.utilizador.dois_fatores_activo) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-surface border-b border-outline-variant/40">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[20px] text-white">shield_person</span>
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-on-surface leading-tight truncate">Segurança da plataforma</p>
                <p className="text-[11px] text-on-surface-variant truncate">Configuração obrigatória</p>
              </div>
            </div>
            <button
              type="button"
              onClick={sair}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span>Sair</span>
            </button>
          </div>
        </header>
        <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <div className="mb-6">
            <h1 className="text-[22px] font-bold tracking-tight text-on-surface">Proteja a conta da plataforma</h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-on-surface-variant">
              A conta do super administrador gere todas as organizações. Para continuar, active a verificação em dois passos.
            </p>
          </div>
          <Configurar2FA iniciarAutomatico={true} />
        </main>
      </div>
    );
  }

  var nome = auth.utilizador && auth.utilizador.nome_completo ? auth.utilizador.nome_completo : "Administrador";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="bg-surface border-b border-outline-variant/40">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[20px] text-white">support_agent</span>
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-on-surface leading-tight truncate">Painel de suporte</p>
              <p className="text-[11px] text-on-surface-variant truncate">Plataforma SGHR</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="hidden sm:block text-right min-w-0">
              <p className="text-[12px] font-semibold text-on-surface truncate max-w-[180px]">{nome}</p>
              <p className="text-[11px] text-on-surface-variant">Super administrador</p>
            </div>
            <button
              type="button"
              onClick={sair}
              title="Terminar sessão"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <nav aria-label="Navegação do painel de suporte" className="bg-surface border-b border-outline-variant/40">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto">
          {ABAS.map(function (aba) {
            var activa = aba.href === "/plataforma" ? pathname === aba.href : pathname.indexOf(aba.href) === 0;
            return (
              <Link
                key={aba.href}
                href={aba.href}
                aria-current={activa ? "page" : undefined}
                className={"inline-flex items-center gap-1.5 h-9 px-3 rounded-lg whitespace-nowrap text-[12px] font-semibold transition-colors " +
                  (activa
                    ? "bg-primary text-white"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface")}
              >
                <span className="material-symbols-outlined text-[18px]">{aba.icone}</span>
                {aba.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="flex-grow w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <ToastProvider>{children}</ToastProvider>
      </main>

      <footer className="border-t border-outline-variant/40 bg-surface">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-1">
          <p className="text-[11px] text-on-surface-variant">Plataforma SGHR &copy; 2026</p>
          <p className="text-[11px] text-on-surface-variant">Acesso exclusivo do super administrador</p>
        </div>
      </footer>
    </div>
  );
}
