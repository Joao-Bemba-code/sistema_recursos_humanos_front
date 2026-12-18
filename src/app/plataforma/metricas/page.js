"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";

var cartoes = [
  { chave: "organizacoes_activas", label: "Organizações activas", icone: "corporate_fare" },
  { chave: "utilizadores", label: "Utilizadores", icone: "group" },
  { chave: "colaboradores", label: "Colaboradores", icone: "badge" },
  { chave: "pedidos_demonstracao", label: "Pedidos de demonstração", icone: "mail" },
  { chave: "pedidos_novos", label: "Pedidos por tratar", icone: "mark_email_unread" },
  { chave: "testes_activos", label: "Testes activos", icone: "schedule" },
  { chave: "planos_activos", label: "Planos activos", icone: "price_change" },
];

function mesLegivel(valor) {
  var partes = String(valor || "").split("-");
  if (partes.length !== 2) return valor || "";
  var nomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return nomes[parseInt(partes[1], 10) - 1] + "/" + partes[0].slice(2);
}

export default function MetricasPage() {
  const toast = useToast();
  const [carregando, setCarregando] = useState(true);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async function () {
    setCarregando(true);
    try {
      var r = await api.get("/api/plataforma/metricas");
      setDados(r && r.dados ? r.dados : null);
      setErro("");
    } catch (e) {
      setErro(e.message || "Não foi possível carregar as métricas");
      if (toast && toast.addToast) toast.addToast("error", e.message || "Erro ao carregar métricas");
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(function () { carregar(); }, [carregar]);

  var totais = (dados && dados.totais) || {};
  var evolucao = (dados && dados.evolucao) || [];
  var series = [
    { chave: "organizacoes", label: "Organizações", cor: "bg-chart-1" },
    { chave: "utilizadores", label: "Utilizadores", cor: "bg-chart-2" },
    { chave: "demonstracoes", label: "Pedidos de demo", cor: "bg-chart-3" },
  ];
  var maximo = Math.max(1, ...evolucao.map(function (m) {
    return Math.max(m.organizacoes || 0, m.utilizadores || 0, m.demonstracoes || 0);
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Gráficos e métricas"
        subtitulo="Evolução agregada da plataforma. Nenhum dado interno das organizações é apresentado."
        breadcrumb={[{ label: "Plataforma", href: "/plataforma" }, { label: "Gráficos" }]}
        acoes={
          <button
            type="button"
            onClick={carregar}
            className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-outline-variant/40 text-[12px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Actualizar
          </button>
        }
      />

      {erro && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {erro}
          <button onClick={carregar} className="ml-auto underline">Tentar de novo</button>
        </div>
      )}

      {carregando ? (
        <div className="h-64 rounded-xl bg-surface-container animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            {cartoes.map(function (c) {
              return (
                <div key={c.chave} className="bg-surface-card border border-outline-variant/30 rounded-xl p-4">
                  <span className="material-symbols-outlined text-[19px] text-primary">{c.icone}</span>
                  <p className="text-2xl font-bold text-on-surface mt-2 leading-none">{totais[c.chave] ?? 0}</p>
                  <p className="text-[11px] text-on-surface-variant/70 mt-1.5 leading-snug">{c.label}</p>
                </div>
              );
            })}
          </div>

          <div className="bg-surface-card border border-outline-variant/30 rounded-xl p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-[14px] font-bold text-on-surface">Evolução dos últimos 6 meses</h2>
                <p className="text-[11px] text-on-surface-variant/60">Contagens por mês de criação</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {series.map(function (s) {
                  return (
                    <span key={s.chave} className="inline-flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                      <span className={"w-2.5 h-2.5 rounded-sm " + s.cor} /> {s.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {evolucao.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant/60 text-center py-10">Sem dados para mostrar.</p>
            ) : (
              <div className="flex items-end gap-2 sm:gap-4 h-52 sm:h-64 border-b border-outline-variant/30 pb-1">
                {evolucao.map(function (mes) {
                  return (
                    <div key={mes.mes} className="flex-1 h-full flex flex-col justify-end gap-1.5 group">
                      <div className="flex items-end justify-center gap-1 sm:gap-1.5 h-full">
                        {series.map(function (s) {
                          var valor = mes[s.chave] || 0;
                          var altura = Math.max(valor ? 4 : 0, (valor / maximo) * 100);
                          return (
                            <div key={s.chave} className="relative flex-1 max-w-[22px] h-full flex items-end">
                              <div
                                title={s.label + ": " + valor + " em " + mes.mes}
                                className={s.cor + " w-full rounded-t transition-all duration-300"}
                                style={{ height: altura + "%" }}
                              />
                            </div>
                          );
                        })}
                      </div>
                      <span className="text-center text-[10px] text-on-surface-variant/70">{mesLegivel(mes.mes)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
