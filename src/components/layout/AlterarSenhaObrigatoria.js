"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

// Mostrado a quem entra com uma palavra-passe temporaria (must_change_password).
// A API so deixa ver o perfil e trocar a palavra-passe ate esta troca acontecer.
export default function AlterarSenhaObrigatoria() {
  const auth = useAuth();
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [aEnviar, setAEnviar] = useState(false);

  async function submeter(e) {
    e.preventDefault();
    setErro("");
    if (nova !== confirmar) {
      setErro("A confirmação não coincide com a nova palavra-passe.");
      return;
    }
    setAEnviar(true);
    try {
      await api.put("/auth/change-password", { password_atual: atual, password_nova: nova });
      await auth.refreshUtilizador();
    } catch (erroPedido) {
      setErro(erroPedido.message || "Não foi possível alterar a palavra-passe.");
      setAEnviar(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <form onSubmit={submeter} className="w-full max-w-[440px] bg-surface rounded-xl border border-outline-variant/40 p-6 sm:p-8 shadow-sm">
        <h1 className="text-xl font-bold text-on-surface mb-1">Altere a sua palavra-passe</h1>
        <p className="text-[13px] text-on-surface-variant mb-6">
          Esta conta tem uma palavra-passe temporária. Escolha uma nova para continuar.
        </p>

        {erro && (
          <div className="mb-4 rounded-lg bg-error/10 text-error text-[13px] px-3 py-2" role="alert">
            {erro}
          </div>
        )}

        <label className="block text-[13px] font-medium text-on-surface-variant mb-1" htmlFor="senha-atual">
          Palavra-passe actual
        </label>
        <input
          id="senha-atual"
          type="password"
          autoComplete="current-password"
          required
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
          className="w-full mb-4 rounded-lg border border-outline-variant px-3 py-2 text-sm bg-background"
        />

        <label className="block text-[13px] font-medium text-on-surface-variant mb-1" htmlFor="senha-nova">
          Nova palavra-passe
        </label>
        <input
          id="senha-nova"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          className="w-full mb-1 rounded-lg border border-outline-variant px-3 py-2 text-sm bg-background"
        />
        <p className="text-[11px] text-on-surface-variant mb-4">Mínimo 8 caracteres, com letras e números.</p>

        <label className="block text-[13px] font-medium text-on-surface-variant mb-1" htmlFor="senha-confirmar">
          Repetir nova palavra-passe
        </label>
        <input
          id="senha-confirmar"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
          className="w-full mb-6 rounded-lg border border-outline-variant px-3 py-2 text-sm bg-background"
        />

        <button
          type="submit"
          disabled={aEnviar}
          className="w-full rounded-lg bg-primary text-on-primary py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {aEnviar ? "A guardar..." : "Guardar e continuar"}
        </button>

        <button
          type="button"
          onClick={() => auth.logout()}
          className="w-full mt-3 text-[13px] text-on-surface-variant hover:text-primary"
        >
          Terminar sessão
        </button>
      </form>
    </div>
  );
}
