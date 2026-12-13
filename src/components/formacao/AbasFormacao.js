"use client";

import Link from "next/link";

// Abas da sequencia do modulo de formacao. A mesma barra aparece em todas as
// paginas para o utilizador poder andar para a frente e para tras.
var ABAS = [
  { chave: "programas", label: "Programa", href: "/dashboard/formacao/programas", icon: "school" },
  { chave: "planos", label: "Plano", href: "/dashboard/formacao/planos", icon: "assignment" },
  { chave: "cursos", label: "Cursos", href: "/dashboard/formacao", icon: "description" },
  { chave: "inscricoes", label: "Inscrições", href: "/dashboard/formacao?aba=inscricoes", icon: "group" },
  { chave: "avaliacoes", label: "Avaliações", href: "/dashboard/formacao?aba=avaliacoes", icon: "star" },
  { chave: "ocorrencias", label: "Ocorrências", href: "/dashboard/formacao/ocorrencias", icon: "warning" },
];

export default function AbasFormacao({ ativa }) {
  return (
    <div className="flex gap-1 border-b border-outline-variant/20 overflow-x-auto">
      {ABAS.map(function (aba) {
        var activa = aba.chave === ativa;
        return (
          <Link
            key={aba.chave}
            href={aba.href}
            className={
              "flex items-center gap-1.5 px-4 py-3 text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap " +
              (activa
                ? "text-primary border-primary bg-primary/5"
                : "text-on-surface-variant hover:text-on-surface border-transparent")
            }
          >
            <span className="material-symbols-outlined text-[18px]">{aba.icon}</span>
            {aba.label}
          </Link>
        );
      })}
    </div>
  );
}
