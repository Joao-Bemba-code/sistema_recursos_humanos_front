"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "@/lib/api";

// Pagina publica aberta a partir do link enviado por e-mail.
// Le o token ?token=... e confirma a conta no servidor.
export default function VerificarEmailPage() {
  const [estado, setEstado] = useState("a-verificar"); // a-verificar | sucesso | erro
  const [mensagem, setMensagem] = useState("");

  useEffect(function () {
    var token = "";
    try {
      token = new URLSearchParams(window.location.search).get("token") || "";
    } catch (e) {
      token = "";
    }

    if (!token) {
      setEstado("erro");
      setMensagem("O link não tem código de confirmação. Abra o link completo que recebeu no e-mail.");
      return;
    }

    var activo = true;
    api.post("/auth/verificar-email", { token: token })
      .then(function (r) {
        if (!activo) return;
        setEstado("sucesso");
        setMensagem((r && r.mensagem) || "E-mail confirmado com sucesso.");
      })
      .catch(function (e) {
        if (!activo) return;
        setEstado("erro");
        setMensagem((e && e.message) || "Link inválido ou expirado. Peça um novo e-mail de confirmação.");
      });

    return function () { activo = false; };
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md bg-surface rounded-2xl border border-outline-variant/40 shadow-sm p-7 sm:p-9 text-center">
        <div className="mb-5 inline-flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-xl font-extrabold italic text-white">s</span>
          <span className="text-xl font-extrabold tracking-tight text-on-surface">SGHR</span>
        </div>

        {estado === "a-verificar" && (
          <>
            <div className="mx-auto mb-4 h-10 w-10 rounded-full border-4 border-outline-variant border-t-primary animate-spin" />
            <h1 className="text-[20px] font-bold text-on-surface">A confirmar o e-mail...</h1>
            <p className="mt-2 text-[13px] text-on-surface-variant">Isto leva apenas alguns segundos.</p>
          </>
        )}

        {estado === "sucesso" && (
          <>
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#e8f7f0] text-[#0f766e]">
              <span className="material-symbols-outlined text-[26px]">mark_email_read</span>
            </div>
            <h1 className="text-[20px] font-bold text-on-surface">E-mail confirmado</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-on-surface-variant">{mensagem}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-[14px] font-bold text-white transition-colors hover:bg-[#001b66]"
            >
              Ir para o login
            </Link>
          </>
        )}

        {estado === "erro" && (
          <>
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-error-container text-error">
              <span className="material-symbols-outlined text-[26px]">link_off</span>
            </div>
            <h1 className="text-[20px] font-bold text-on-surface">Não foi possível confirmar</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-on-surface-variant">{mensagem}</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-on-surface-variant/80">
              Entre no sistema e peça um novo e-mail em <strong className="text-on-surface">Segurança da conta</strong>,
              ou peça ao administrador para confirmar a conta.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-[14px] font-bold text-white transition-colors hover:bg-[#001b66]"
            >
              Voltar ao login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
