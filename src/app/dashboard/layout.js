"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { moduloVisivelPara } from "@/lib/constants";
import TopNavBar from "@/components/layout/TopNavBar";
import PushNotificationManager from "@/components/PushNotificationManager";
import AlterarSenhaObrigatoria from "@/components/layout/AlterarSenhaObrigatoria";
import Configurar2FA from "@/components/seguranca/Configurar2FA";
import PageTransition from "@/components/ui/PageTransition";
import { ToastProvider } from "@/components/ui/Toast";

var ROTAS_MODULOS = {
  "/dashboard/portal": "portal",
  "/dashboard/comunicados": "comunicados",
  "/dashboard/minhas-formacoes": "minhas_formacoes",
  "/dashboard/colaboradores": "colaboradores",
  "/dashboard/documentos": "documentos_colaborador",
  "/dashboard/atividades": "atividades",
  "/dashboard/contratos": "contratos",
  "/dashboard/departamentos": "departamentos",
  "/dashboard/assiduidade": "assiduidade",
  "/dashboard/faltas": "faltas",
  "/dashboard/banco-horas": "banco_horas",
  "/dashboard/ferias": "ferias",
  "/dashboard/avaliacao": "avaliacao",
  "/dashboard/formacao": "formacao",
  "/dashboard/tarefas": "tarefas",
  "/dashboard/escalas": "assiduidade",
  "/dashboard/aviso-advertencia": "advertencias",
  "/dashboard/folha-salarial": "folha_salarial",
  "/dashboard/creditos": "creditos",
  "/dashboard/pedidos": "pedidos",
  "/dashboard/utilizadores": "utilizadores",
  "/dashboard/advertencias": "advertencias",
  "/dashboard/disciplinar": "processos_disciplinares",
  "/dashboard/relatorios": "relatorios",
  "/dashboard/configuracoes": "configuracoes",
};

var moduloDaRota = function (pathname) {
  if (!pathname || pathname === "/dashboard" || pathname === "/dashboard/") return null;
  var melhor = null;
  var len = -1;
  Object.keys(ROTAS_MODULOS).forEach(function (rota) {
    if (pathname === rota || pathname.indexOf(rota + "/") === 0) {
      if (rota.length > len) {
        len = rota.length;
        melhor = ROTAS_MODULOS[rota];
      }
    }
  });
  return melhor;
};

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const auth = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (auth && !auth.loading && !auth.isAuthenticated) {
      router.push("/login");
    }
  }, [auth, router]);

  useEffect(() => {
    if (auth && !auth.loading && auth.isAuthenticated && auth.sessaoValida && auth.utilizador) {
      const modulo = moduloDaRota(pathname);
      if (modulo !== null && !moduloVisivelPara(modulo, auth)) {
        const destino = auth.hasPermission("portal", "read") ? "/dashboard/portal" : "/dashboard";
        router.replace(destino);
      }
    }
  }, [auth, router, pathname]);

  // Conta da plataforma: tem area e login proprios, fora do dashboard.
  const superAdmin = !!(auth && auth.utilizador && auth.utilizador.super_admin);
  useEffect(() => {
    if (!auth || auth.loading || !auth.isAuthenticated || !auth.sessaoValida || !auth.utilizador) return;
    if (superAdmin) {
      router.replace("/plataforma");
    }
  }, [auth, router, superAdmin]);

  if (auth && auth.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-on-surface-variant">A carregar...</p>
        </div>
      </div>
    );
  }

  if (auth && !auth.isAuthenticated) {
    return null;
  }

  // A sessao so e confiavel depois de validada pela API. A conta da
  // plataforma (super-admin) nao pode usar o dashboard nem por instantes.
  if (!auth || !auth.sessaoValida || superAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-on-surface-variant">A redirecionar...</p>
        </div>
      </div>
    );
  }

  // Conta com palavra-passe temporaria: tem de a trocar antes de usar o painel.
  if (auth.utilizador && auth.utilizador.must_change_password) {
    return <AlterarSenhaObrigatoria />;
  }

  // Administrador da organizacao sem 2FA: so mostra a configuracao obrigatoria.
  if (auth.utilizador && auth.utilizador.exigir_2fa && !auth.utilizador.dois_fatores_activo) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-surface border-b border-outline-variant/40">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[20px] text-white">shield_lock</span>
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-on-surface leading-tight truncate">Segurança da conta</p>
                <p className="text-[11px] text-on-surface-variant truncate">Configuração obrigatória</p>
              </div>
            </div>
            <button
              type="button"
              onClick={function () { if (auth.logout) auth.logout(); }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-error hover:border-error/50 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span>Sair</span>
            </button>
          </div>
        </header>
        <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <div className="mb-6">
            <h1 className="text-[22px] font-bold tracking-tight text-on-surface">Proteja a sua conta de administração</h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-on-surface-variant">
              A verificação em dois passos é obrigatória para administradores. Vamos enviar um código de 6 dígitos para o seu e-mail.
            </p>
          </div>
          <Configurar2FA onConcluido={function () { if (auth.refreshUtilizador) auth.refreshUtilizador(); }} />
        </main>
      </div>
    );
  }

  const rotaBloqueada = (() => {
    if (!auth || !auth.utilizador) return false;
    const modulo = moduloDaRota(pathname);
    if (modulo === null) return false;
    return !moduloVisivelPara(modulo, auth);
  })();

  if (rotaBloqueada) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-on-surface-variant">A redirecionar...</p>
        </div>
      </div>
    );
  }

  // Identidade visual da organizacao da sessao (a conta da plataforma nao tem).
  const orgSessao = auth && auth.utilizador && auth.utilizador.organizacao ? auth.utilizador.organizacao : null;
  const nomeRodape = superAdmin ? "Plataforma SGHR" : (orgSessao ? (orgSessao.nome_curto || orgSessao.nome) : "SGHR");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopNavBar onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
      <main className="flex-grow max-w-[1440px] w-full mx-auto px-4 sm:px-5 md:px-16 py-4 sm:py-8">
        {auth && auth.utilizador && auth.utilizador.email_verificado === false && pathname !== "/dashboard/seguranca" && (
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[#f0c36d] bg-[#fff7e6] px-4 py-3 text-[#7a4b06]">
            <span className="material-symbols-outlined text-[21px] text-[#b45309] flex-shrink-0">mail</span>
            <p className="text-[13px] leading-snug flex-1">
              <strong>O seu e-mail ainda não foi confirmado.</strong> Confirme para proteger a sua conta e garantir que não perde o acesso.
            </p>
            <Link
              href="/dashboard/seguranca"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#b45309] px-3.5 text-[12px] font-bold text-white hover:bg-[#92400e] transition-colors flex-shrink-0"
            >
              Confirmar e-mail
            </Link>
          </div>
        )}
        <ToastProvider><PageTransition>{children}</PageTransition></ToastProvider>
      </main>
      <PushNotificationManager key={auth && auth.utilizador ? "push-global-" + auth.utilizador.id : "push-global"} utilizadorId={auth && auth.utilizador ? auth.utilizador.id : null} />
      <footer className="bg-surface border-t border-outline-variant/30 w-full py-8 mt-auto">
        <div className="flex flex-col md:flex-row justify-between items-center px-5 md:px-16 w-full max-w-[1440px] mx-auto gap-6">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold text-primary">{nomeRodape}</span>
            <span className="text-[13px] text-on-surface-variant/60 font-medium">&copy; 2026 {nomeRodape}. Todos os direitos reservados.</span>
          </div>
          <div className="flex flex-wrap justify-center md:justify-end items-center gap-x-6 gap-y-2 md:gap-8 text-center md:text-right">
            <Link href="/termos" className="text-[13px] font-medium text-on-surface-variant/80 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 hover:text-primary transition-colors">Termos e Condições</Link>
            <Link href="/privacidade" className="text-[13px] font-medium text-on-surface-variant/80 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 hover:text-primary transition-colors">Política de Dados</Link>
            <Link href="/dashboard/mensagens" className="text-[13px] font-medium text-on-surface-variant/80 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 hover:text-primary transition-colors">Suporte</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}