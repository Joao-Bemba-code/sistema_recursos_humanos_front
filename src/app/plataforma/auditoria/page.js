"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Badge from "@/components/ui/Badge";

var inputCls =
  "h-10 w-full px-3 rounded-lg bg-surface-container/60 border border-outline-variant/40 text-[13px] text-on-surface outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all";

var btnCls =
  "inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-outline-variant/50 text-[12px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap";

var FILTROS_VAZIOS = { busca: "", modulo: "", accao: "", de: "", ate: "" };

var ROTULO_ACCao = {
  Criar: "Criar",
  Actualizar: "Actualizar",
  Eliminar: "Eliminar",
  Login: "Iniciar sessão",
  Logout: "Terminar sessão",
};

export default function AuditoriaPage() {
  const [registos, setRegistos] = useState([]);
  const [resumo, setResumo] = useState({
    total: 0,
    por_accao: {},
    por_modulo: {},
    ultimos_7_dias: {},
    modulos: [],
    accoes: [],
  });
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [paginas, setPaginas] = useState(1);
  const [limite, setLimite] = useState(40);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [aplicados, setAplicados] = useState(FILTROS_VAZIOS);

  const carregar = useCallback(async function () {
    setCarregando(true);
    try {
      var p = new URLSearchParams();
      Object.keys(aplicados).forEach(function (chave) {
        if (aplicados[chave]) p.set(chave, aplicados[chave]);
      });
      p.set("pagina", String(pagina));
      p.set("limite", String(limite));
      var query = p.toString();
      var resultados = await Promise.allSettled([
        api.get("/api/auditoria?" + query),
        api.get("/api/auditoria/resumo?" + query),
      ]);
      if (resultados[0].status === "fulfilled") {
        var r = resultados[0].value;
        var lista = r.dados || [];
        var totalGeral = r.total || 0;
        var totalPaginas = r.paginas || 1;
        // Se a pagina actual ficou fora do intervalo (ex.: depois de filtrar),
        // volta para a ultima pagina valida.
        if (pagina > totalPaginas) {
          setPagina(totalPaginas);
          return;
        }
        setRegistos(lista);
        setTotal(totalGeral);
        setPaginas(totalPaginas);
      }
      if (resultados[1].status === "fulfilled" && resultados[1].value.dados) {
        setResumo(resultados[1].value.dados);
      }
      var falhas = resultados.filter(function (r) { return r.status === "rejected"; });
      if (falhas.length === 2) {
        setErro(falhas[0].reason.message || "Não foi possível carregar a auditoria");
      } else {
        setErro("");
      }
    } catch (e) {
      setErro(e.message || "Não foi possível carregar a auditoria");
    } finally {
      setCarregando(false);
    }
  }, [aplicados, pagina, limite]);

  useEffect(function () { carregar(); }, [carregar]);

  // Muda um filtro. Os selectores e datas aplicam logo; a pesquisa so aplica
  // quando o utilizador carrega em Filtrar ou prime Enter.
  var mudarFiltro = function (chave, valor) {
    var novos = Object.assign({}, filtros);
    novos[chave] = valor;
    setFiltros(novos);
    setPagina(1);
    if (chave !== "busca") setAplicados(novos);
  };

  var aplicar = function (e) {
    if (e) e.preventDefault();
    setPagina(1);
    setAplicados(Object.assign({}, filtros));
  };

  var limpar = function () {
    setFiltros(FILTROS_VAZIOS);
    setAplicados(FILTROS_VAZIOS);
    setPagina(1);
  };

  var temFiltros = Object.keys(aplicados).some(function (k) { return !!aplicados[k]; });

  var filtrarPorAccao = function (accao) {
    var novos = Object.assign({}, filtros, { accao: filtros.accao === accao ? "" : accao });
    setFiltros(novos);
    setAplicados(novos);
    setPagina(1);
  };

  var exportar = async function () {
    try {
      var p = new URLSearchParams();
      Object.keys(aplicados).forEach(function (chave) {
        if (aplicados[chave]) p.set(chave, aplicados[chave]);
      });
      var r = await api.get("/api/auditoria/exportar?" + p.toString());
      var linhas = (r.dados || []).map(function (item) {
        return [
          item.createdAt,
          (item.utilizador && item.utilizador.nome_completo) || "Acesso anónimo",
          item.accao,
          item.modulo,
          item.entidade || "",
          item.ip_address || "",
          item.descricao || "",
        ].map(function (v) { return '"' + String(v === null || v === undefined ? "" : v).replace(/"/g, '""') + '"'; }).join(";");
      });
      var csv = "\uFEFFData;Utilizador;Acção;Módulo;Entidade;IP;Descrição\n" + linhas.join("\n");
      var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      var a = document.createElement("a");
      a.href = url;
      a.download = "auditoria-" + new Date().toISOString().slice(0, 10) + ".csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErro(e.message || "Não foi possível exportar");
    }
  };

  var dias = Object.keys(resumo.ultimos_7_dias || {}).sort();
  var maxDia = Math.max(1, ...dias.map(function (d) { return resumo.ultimos_7_dias[d] || 0; }));
  var inicioLista = total === 0 ? 0 : (pagina - 1) * limite + 1;
  var fimLista = Math.min(total, pagina * limite);

  var modulos = resumo.modulos || [];
  var accoes = resumo.accoes || [];
  if (filtros.modulo && modulos.indexOf(filtros.modulo) === -1) modulos = modulos.concat([filtros.modulo]);
  if (filtros.accao && accoes.indexOf(filtros.accao) === -1) accoes = accoes.concat([filtros.accao]);

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Auditoria e logs"
        subtitulo="Registo de quem fez o quê, quando e a partir de que endereço IP."
        breadcrumb={[{ label: "Plataforma", href: "/plataforma" }, { label: "Auditoria" }]}
        acoes={
          <button type="button" onClick={exportar} className={btnCls}>
            <span className="material-symbols-outlined text-[18px]">download</span>
            Exportar CSV
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 bg-surface-card border border-outline-variant/30 rounded-xl p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/60">Actividade nos últimos 7 dias</p>
          <div className="flex items-end gap-2 h-24 mt-4">
            {dias.map(function (dia) {
              var valor = resumo.ultimos_7_dias[dia] || 0;
              return (
                <div key={dia} className="flex-1 flex flex-col items-center justify-end gap-1 h-full" title={dia + ": " + valor}>
                  <span className="text-[10px] text-on-surface-variant/70">{valor}</span>
                  <div className="w-full max-w-[36px] bg-primary rounded-t" style={{ height: Math.max(3, (valor / maxDia) * 72) + "px" }} />
                  <span className="text-[9px] text-on-surface-variant/60">{dia.slice(5)}</span>
                </div>
              );
            })}
            {dias.length === 0 && <p className="text-[12px] text-on-surface-variant/60">Sem actividade.</p>}
          </div>
        </div>
        <div className="bg-surface-card border border-outline-variant/30 rounded-xl p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant/60">Registos com os filtros actuais</p>
          <p className="text-3xl font-bold text-on-surface mt-3 leading-none">{resumo.total || 0}</p>
          <p className="text-[11px] text-on-surface-variant mt-2">Clique numa acção para filtrar.</p>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {Object.keys(resumo.por_accao || {})
              .sort(function (a, b) { return resumo.por_accao[b] - resumo.por_accao[a]; })
              .slice(0, 6)
              .map(function (accao) {
                var activa = filtros.accao === accao;
                return (
                  <button
                    key={accao}
                    type="button"
                    onClick={function () { filtrarPorAccao(accao); }}
                    className={"cursor-pointer rounded-full transition-opacity " + (activa ? "ring-2 ring-primary/40 rounded-full" : "hover:opacity-80")}
                    title={activa ? "Remover filtro desta acção" : "Filtrar por " + accao}
                  >
                    <Badge variant="outline">{ROTULO_ACCao[accao] || accao}: {resumo.por_accao[accao]}</Badge>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      <form onSubmit={aplicar} className="bg-surface-card border border-outline-variant/30 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-outline">search</span>
            <input
              type="text"
              value={filtros.busca}
              onChange={function (e) { mudarFiltro("busca", e.target.value); }}
              placeholder="Pesquisar descrição, entidade ou acção..."
              className={inputCls + " pl-9"}
              aria-label="Pesquisar auditoria"
            />
          </div>
          <select
            value={filtros.modulo}
            onChange={function (e) { mudarFiltro("modulo", e.target.value); }}
            className={inputCls}
            aria-label="Filtrar por módulo"
          >
            <option value="">Todos os módulos</option>
            {modulos.map(function (m) { return <option key={m} value={m}>{m}</option>; })}
          </select>
          <select
            value={filtros.accao}
            onChange={function (e) { mudarFiltro("accao", e.target.value); }}
            className={inputCls}
            aria-label="Filtrar por acção"
          >
            <option value="">Todas as acções</option>
            {accoes.map(function (a) { return <option key={a} value={a}>{ROTULO_ACCao[a] || a}</option>; })}
          </select>
          <select
            value={String(limite)}
            onChange={function (e) { setLimite(parseInt(e.target.value, 10)); setPagina(1); }}
            className={inputCls}
            aria-label="Registos por página"
          >
            <option value="25">25 por página</option>
            <option value="40">40 por página</option>
            <option value="100">100 por página</option>
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/60 mb-1">De</label>
            <input
              type="date"
              value={filtros.de}
              onChange={function (e) { mudarFiltro("de", e.target.value); }}
              className={inputCls}
              aria-label="Data inicial"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/60 mb-1">Até</label>
            <input
              type="date"
              value={filtros.ate}
              onChange={function (e) { mudarFiltro("ate", e.target.value); }}
              className={inputCls}
              aria-label="Data final"
            />
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3 lg:justify-end">
            {temFiltros && (
              <button type="button" onClick={limpar} className={btnCls}>
                <span className="material-symbols-outlined text-[18px]">close</span>
                Limpar filtros
              </button>
            )}
            <button type="submit" className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-primary text-white text-[12px] font-semibold hover:bg-primary/90 transition-colors cursor-pointer">
              <span className="material-symbols-outlined text-[18px]">filter_alt</span>
              Filtrar
            </button>
          </div>
        </div>
      </form>

      {erro && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {erro}
          <button type="button" onClick={carregar} className="ml-auto underline cursor-pointer">Tentar de novo</button>
        </div>
      )}

      <div className="bg-surface-card border border-outline-variant/30 rounded-xl overflow-hidden">
        <div className="hidden md:grid grid-cols-[150px_1.3fr_110px_1fr_120px] gap-3 px-5 py-3 border-b border-outline-variant/30 bg-surface-container/40 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/60">
          <span>Data</span><span>Utilizador</span><span>Acção</span><span>Descrição</span><span>IP</span>
        </div>
        {carregando ? (
          <div className="space-y-2 p-4">
            {[1, 2, 3, 4].map(function (i) { return <div key={i} className="h-12 rounded-lg bg-surface-container animate-pulse" />; })}
          </div>
        ) : registos.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <span className="material-symbols-outlined text-[36px] text-on-surface-variant/25 block mb-2">history</span>
            <p className="text-[13px] font-semibold text-on-surface">Sem registos para estes filtros</p>
            {temFiltros && (
              <button type="button" onClick={limpar} className="mt-2 text-[12px] font-semibold text-primary underline cursor-pointer">
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/20">
            {registos.map(function (item) {
              return (
                <div key={item.id} className="grid grid-cols-1 md:grid-cols-[150px_1.3fr_110px_1fr_120px] gap-1 md:gap-3 px-4 sm:px-5 py-3.5 text-[12px]">
                  <span className="text-on-surface-variant/70">{new Date(item.createdAt).toLocaleString("pt-AO")}</span>
                  <span className="font-semibold text-on-surface truncate">
                    {(item.utilizador && item.utilizador.nome_completo) || "Acesso anónimo"}
                  </span>
                  <span><Badge variant={/eliminar|falhou/i.test(item.accao) ? "error" : "info"}>{item.accao}</Badge></span>
                  <span className="text-on-surface-variant leading-snug">
                    {item.descricao || item.modulo}
                    {item.modulo && item.descricao && (
                      <span className="block text-[10px] uppercase tracking-wider text-on-surface-variant/50 mt-0.5">{item.modulo}</span>
                    )}
                  </span>
                  <span className="text-on-surface-variant/60 font-mono text-[11px] truncate">{item.ip_address || "—"}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-on-surface-variant">
          <span>A mostrar {inicioLista}–{fimLista} de {total} registos</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={pagina <= 1} onClick={function () { setPagina(1); }} className={btnCls + " h-9 px-2.5"} title="Primeira página">
              <span className="material-symbols-outlined text-[18px]">first_page</span>
            </button>
            <button type="button" disabled={pagina <= 1} onClick={function () { setPagina(pagina - 1); }} className={btnCls + " h-9"}>
              Anterior
            </button>
            <span className="px-1 whitespace-nowrap">Página {pagina} de {paginas}</span>
            <button type="button" disabled={pagina >= paginas} onClick={function () { setPagina(pagina + 1); }} className={btnCls + " h-9"}>
              Seguinte
            </button>
            <button type="button" disabled={pagina >= paginas} onClick={function () { setPagina(paginas); }} className={btnCls + " h-9 px-2.5"} title="Última página">
              <span className="material-symbols-outlined text-[18px]">last_page</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
