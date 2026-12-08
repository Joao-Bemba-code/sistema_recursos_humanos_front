"use client";

import { useRef } from "react";

// Campo de pesquisa "ao vivo": mostra um indicador enquanto os resultados
// estão a ser carregados e permite limpar o texto com um clique.
// Não tem botão de submeter — a pesquisa é aplicada automaticamente.
export default function LiveSearchInput({
  value,
  onChange,
  placeholder = "Pesquisar...",
  loading = false,
  ariaLabel,
  className = "",
  inputClassName = "",
}) {
  const inputRef = useRef(null);

  function limpar() {
    onChange("");
    if (inputRef.current) inputRef.current.focus();
  }

  return (
    <div className={"relative " + className}>
      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none">
        search
      </span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className={
          "w-full pl-10 pr-10 py-2.5 bg-background border border-outline-variant/50 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-[14px] " +
          inputClassName
        }
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
        {loading ? (
          <span
            role="status"
            aria-label="A pesquisar"
            className="material-symbols-outlined text-[18px] text-primary animate-spin"
          >
            progress_activity
          </span>
        ) : value ? (
          <button
            type="button"
            onClick={limpar}
            aria-label="Limpar pesquisa"
            title="Limpar pesquisa"
            className="w-7 h-7 rounded-full flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
