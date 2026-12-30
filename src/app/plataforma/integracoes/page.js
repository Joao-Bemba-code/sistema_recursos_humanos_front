"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

// Integracoes: chaves de API para outros sistemas (ex.: sistema central de RH)
// lerem os colaboradores de UMA organizacao. Cada chave fica limitada a sua
// organizacao; a chave completa so e mostrada uma vez, ao ser criada.

var VARIANTE_ESTADO = { activa: "success", expirada: "warning", revogada: "outline" };
var ROTULO_ESTADO = { activa: "Activa", expirada: "Expirada", revogada: "Revogada" };

var FORM_VAZIO = { organizacao_id: "", nome: "", scopes: ["colaboradores:ler"], expira_em: "" };

var inputCls =
  "w-full px-3.5 py-2.5 rounded-lg bg-surface-container/60 border border-outline-variant/50 text-[13px] text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors";
var labelCls = "block text-[12px] font-semibold text-on-surface mb-1.5";

function formatarData(valor) {
  if (!valor) return "—";
  try {
    return new Date(valor).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) { return "—"; }
}

function formatarDia(valor) {
  if (!valor) return "Nunca";
  try {
    return new Date(valor).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch (e) { return "—"; }
}

export default function IntegracoesPlataformaPage() {
  const toast = useToast();
  const avisar = useCallback(function (tipo, texto) {
    if (toast && toast.addToast) toast.addToast(tipo, texto);
  }, [toast]);

  const [chaves, setChaves] = useState([]);
  const [organizacoes, setOrganizacoes] = useState([]);
  const [scopesDisponiveis, setScopesDisponiveis] = useState([
    { chave: "colaboradores:ler", nome: "Ler colaboradores", descricao: "Listar e consultar colaboradores (sem dados sensiveis)." },
  ]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const [modalNova, setModalNova] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [aCriar, setACriar] = useState(false);

  const [chaveCriada, setChaveCriada] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const [paraRevogar, setParaRevogar] = useState(null);
  const [aRevogar, setARevogar] = useState(false);
  const [abrindoDocs, setAbrindoDocs] = useState(false);

  const carregar = useCallback(async function () {
    setCarregando(true);
    try {
      var r = await api.get("/api/plataforma/integracoes/chaves");
      setChaves(Array.isArray(r.dados) ? r.dados : []);
      setErro("");
    } catch (e) {
      setErro((e && e.message) || "Não foi possível carregar as chaves de API");
    } finally {
      setCarregando(false);
    }
  }, []);

  const carregarAuxiliares = useCallback(async function () {
    try {
      var r = await api.get("/api/plataforma/integracoes/meta");
      if (r && Array.isArray(r.scopes) && r.scopes.length) setScopesDisponiveis(r.scopes);
    } catch (e) { /* manter catalogo por defeito */ }
    try {
      var ro = await api.get("/api/plataforma/organizacoes");
      setOrganizacoes(Array.isArray(ro.dados) ? ro.dados : []);
    } catch (e) { /* a lista de organizacoes e opcional para mostrar */ }
  }, []);

  useEffect(function () {
    carregar();
    carregarAuxiliares();
  }, [carregar, carregarAuxiliares]);

  var abrirNova = function () {
    setForm(Object.assign({}, FORM_VAZIO, { scopes: scopesDisponiveis.map(function (s) { return s.chave; }) }));
    setModalNova(true);
  };

  var alternarScope = function (chave) {
    setForm(function (anterior) {
      var actual = Array.isArray(anterior.scopes) ? anterior.scopes.slice() : [];
      var idx = actual.indexOf(chave);
      if (idx === -1) actual.push(chave);
      else actual.splice(idx, 1);
      return Object.assign({}, anterior, { scopes: actual });
    });
  };

  var criarChave = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    if (aCriar) return;
    if (!form.organizacao_id) {
      avisar("error", "Escolha a organização.");
      return;
    }
    if (String(form.nome || "").trim().length < 2) {
      avisar("error", "Indique um nome para a chave.");
      return;
    }
    if (!form.scopes.length) {
      avisar("error", "Escolha pelo menos uma permissão.");
      return;
    }
    var payload = {
      organizacao_id: form.organizacao_id,
      nome: String(form.nome || "").trim(),
      scopes: form.scopes,
    };
    if (form.expira_em) {
      var data = new Date(form.expira_em + "T23:59:59");
      if (isNaN(data.getTime()) || data.getTime() <= Date.now()) {
        avisar("error", "A data de expiração tem de ser no futuro.");
        return;
      }
      payload.expira_em = data.toISOString();
    }
    setACriar(true);
    try {
      var r = await api.post("/api/plataforma/integracoes/chaves", payload);
      setModalNova(false);
      setChaveCriada({ chave: r.chave, dados: r.dados });
      setCopiado(false);
      carregar();
    } catch (err) {
      avisar("error", (err && err.message) || "Não foi possível criar a chave de API");
    } finally {
      setACriar(false);
    }
  };

  var copiarChave = async function () {
    if (!chaveCriada) return;
    try {
      await navigator.clipboard.writeText(chaveCriada.chave);
      setCopiado(true);
      avisar("success", "Chave copiada");
    } catch (e) {
      avisar("error", "Não foi possível copiar automaticamente. Seleccione e copie o texto.");
    }
  };

  var revogarChave = async function () {
    if (!paraRevogar || aRevogar) return;
    setARevogar(true);
    try {
      await api.delete("/api/plataforma/integracoes/chaves/" + paraRevogar.id);
      avisar("success", "Chave revogada. Deixa de funcionar imediatamente.");
      setParaRevogar(null);
      carregar();
    } catch (err) {
      avisar("error", (err && err.message) || "Não foi possível revogar a chave");
    } finally {
      setARevogar(false);
    }
  };

  // A documentacao e restrita: pede um token curto (2 min) autenticado e abre
  // o Swagger numa nova aba. O servidor troca o token por um cookie HttpOnly.
  var abrirDocs = async function () {
    if (abrindoDocs) return;
    var janela = null;
    try {
      janela = window.open("about:blank", "_blank");
    } catch (e) { janela = null; }
    setAbrindoDocs(true);
    try {
      var r = await api.post("/api/plataforma/integracoes/docs-token", {});
      var url = api.baseURL + "/api/docs?token=" + encodeURIComponent((r && r.token) || "");
      if (janela) {
        try { janela.opener = null; } catch (e) { /* ignorar */ }
        janela.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (e) {
      if (janela) {
        try { janela.close(); } catch (e2) { /* ignorar */ }
      }
      avisar("error", (e && e.message) || "Não foi possível abrir a documentação.");
    } finally {
      setAbrindoDocs(false);
    }
  };

  var urlDocs = api.baseURL + "/api/docs";
  var urlBaseIntegracao = api.baseURL + "/api/integracoes/v1";

  return (
    <div>
      <PageHeader
        titulo="Integrações"
        subtitulo="Chaves de API para outros sistemas lerem os colaboradores de cada organização, com isolamento total entre organizações."
        acoes={
          <button
            type="button"
            onClick={abrirDocs}
            disabled={abrindoDocs}
            title="Acesso restrito ao super-admin"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-outline-variant/60 bg-surface text-[12px] font-bold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">menu_book</span>
            {abrindoDocs ? "A abrir..." : "Documentação (Swagger)"}
          </button>
        }
      />

      {/* Como funciona */}
      <div className="rounded-xl border border-outline-variant/50 bg-surface p-4 sm:p-5 mb-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center flex-shrink-0">
            <span className="material-symbols-outlined text-[20px]">api</span>
          </div>
          <div className="min-w-0 text-[12.5px] text-on-surface-variant space-y-1.5">
            <p className="text-[13px] font-bold text-on-surface">Endpoint de colaboradores (só leitura)</p>
            <p>
              O outro sistema pede <code className="px-1 py-0.5 rounded bg-surface-container font-mono text-[11.5px] text-on-surface">{urlBaseIntegracao}/colaboradores</code>{" "}
              com a chave no cabeçalho <code className="px-1 py-0.5 rounded bg-surface-container font-mono text-[11.5px] text-on-surface">X-API-Key</code> (ou{" "}
              <code className="px-1 py-0.5 rounded bg-surface-container font-mono text-[11.5px] text-on-surface">Authorization: Bearer sghr_...</code>).
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li><strong className="text-on-surface">Cada chave pertence a uma só organização</strong> e só devolve colaboradores dessa organização.</li>
              <li>Devolve nome, número de colaborador, número do contrato activo, função, cargo, departamento, unidade, estado, data de admissão e contactos institucionais.</li>
              <li>Dados sensíveis (NIF, BI, IBAN, salários, morada, etc.) nunca são devolvidos.</li>
              <li>A chave completa só é mostrada <strong className="text-on-surface">uma vez</strong>, ao criar. Na base de dados fica apenas um hash.</li>
              <li>Pode revogar a chave a qualquer momento; deixa de funcionar imediatamente.</li>
              <li><strong className="text-on-surface">A documentação Swagger é restrita</strong>: só abre a partir deste painel, com a sua sessão de super-admin. Sem sessão válida, o servidor responde 401.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <p className="text-[12px] text-on-surface-variant">
          {chaves.length === 0 ? "Ainda não existem chaves de API." : chaves.length + (chaves.length === 1 ? " chave de API" : " chaves de API")}
        </p>
        <button
          type="button"
          onClick={abrirNova}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Nova chave de API
        </button>
      </div>

      {erro && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-error-container text-error text-[13px] font-semibold mb-4">
          <span className="material-symbols-outlined text-[20px]">error</span>
          {erro}
          <button type="button" onClick={carregar} className="ml-auto underline cursor-pointer">Tentar de novo</button>
        </div>
      )}

      {carregando && !chaves.length ? (
        <div className="py-12 text-center text-[13px] text-on-surface-variant">A carregar chaves de API...</div>
      ) : !chaves.length ? (
        <div className="rounded-xl border border-dashed border-outline-variant/60 bg-surface-container/30 py-12 px-4 text-center">
          <span className="material-symbols-outlined text-[34px] text-outline">key</span>
          <p className="text-[14px] font-bold text-on-surface mt-2">Sem chaves de API</p>
          <p className="text-[12px] text-on-surface-variant mt-1 max-w-md mx-auto">
            Crie uma chave para a organização que o outro sistema vai integrar. Depois entregue a chave, de forma segura, a quem gere esse sistema.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {chaves.map(function (c) {
            var activa = c.estado === "activa";
            return (
              <div key={c.id} className="rounded-xl border border-outline-variant/50 bg-surface p-4 flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-bold text-on-surface">{c.nome}</p>
                    <Badge variant={VARIANTE_ESTADO[c.estado] || "outline"}>{ROTULO_ESTADO[c.estado] || c.estado}</Badge>
                    {c.organizacao && <Badge variant="info">{c.organizacao.nome}</Badge>}
                  </div>
                  <p className="text-[12px] text-on-surface-variant mt-1">
                    Chave: <code className="px-1.5 py-0.5 rounded bg-surface-container font-mono text-[11.5px] text-on-surface">{c.prefixo}…</code>
                    {" · "}
                    Permissões: {(c.scopes || []).join(", ") || "—"}
                  </p>
                  <p className="text-[11px] text-on-surface-variant/75 mt-1">
                    Criada em {formatarData(c.createdAt)} · Última utilização: {c.ultima_utilizacao_em ? formatarData(c.ultima_utilizacao_em) : "nunca"}
                    {" · "}Expira: {c.expira_em ? formatarDia(c.expira_em) : "nunca"}
                  </p>
                </div>
                {activa ? (
                  <button
                    type="button"
                    onClick={function () { setParaRevogar(c); }}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-outline-variant/60 bg-surface text-[12px] font-semibold text-on-surface-variant hover:border-error/60 hover:text-error transition-colors cursor-pointer flex-shrink-0"
                  >
                    <span className="material-symbols-outlined text-[16px]">block</span>
                    Revogar
                  </button>
                ) : (
                  <span className="text-[11px] text-on-surface-variant/70 whitespace-nowrap">
                    {c.revogada_em ? "Revogada em " + formatarData(c.revogada_em) : "Fora de validade"}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: nova chave */}
      <Modal
        isOpen={modalNova}
        onClose={function () { if (!aCriar) setModalNova(false); }}
        title="Nova chave de API"
        size="md"
        footer={(
          <>
            <button
              type="button"
              onClick={function () { setModalNova(false); }}
              disabled={aCriar}
              className="h-9 px-3.5 rounded-lg border border-outline-variant/60 text-[12px] font-semibold text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={criarChave}
              disabled={aCriar}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">key</span>
              {aCriar ? "A criar..." : "Criar chave"}
            </button>
          </>
        )}
      >
        <form onSubmit={criarChave} className="space-y-3.5">
          <div>
            <label htmlFor="int-org" className={labelCls}>Organização</label>
            <select
              id="int-org"
              value={form.organizacao_id}
              onChange={function (e) { setForm(function (f) { return Object.assign({}, f, { organizacao_id: e.target.value }); }); }}
              className={inputCls}
            >
              <option value="">Escolher organização...</option>
              {organizacoes.map(function (o) {
                return <option key={o.id} value={o.id}>{o.nome}{o.activo === false ? " (inactiva)" : ""}</option>;
              })}
            </select>
            <p className="text-[11px] text-on-surface-variant/70 mt-1">
              A chave só dá acesso aos dados desta organização.
            </p>
          </div>
          <div>
            <label htmlFor="int-nome" className={labelCls}>Nome da chave</label>
            <input
              id="int-nome"
              type="text"
              value={form.nome}
              onChange={function (e) { setForm(function (f) { return Object.assign({}, f, { nome: e.target.value }); }); }}
              maxLength={120}
              placeholder="Ex.: Sistema Central de RH"
              className={inputCls}
            />
          </div>
          <div>
            <span className={labelCls}>Permissões</span>
            <div className="space-y-2">
              {scopesDisponiveis.map(function (s) {
                return (
                  <label key={s.chave} className="flex items-start gap-2.5 rounded-lg border border-outline-variant/50 bg-surface-container/40 px-3 py-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={form.scopes.indexOf(s.chave) !== -1}
                      onChange={function () { alternarScope(s.chave); }}
                    />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-semibold text-on-surface">{s.nome}</span>
                      <span className="block text-[11px] text-on-surface-variant">{s.descricao || s.chave}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="int-expira" className={labelCls}>Expira em (opcional)</label>
            <input
              id="int-expira"
              type="date"
              value={form.expira_em}
              onChange={function (e) { setForm(function (f) { return Object.assign({}, f, { expira_em: e.target.value }); }); }}
              className={inputCls}
            />
            <p className="text-[11px] text-on-surface-variant/70 mt-1">
              Deixe vazio para a chave não expirar. Pode revoga-la manualmente a qualquer momento.
            </p>
          </div>
        </form>
      </Modal>

      {/* Modal: chave criada (mostrada uma unica vez) */}
      <Modal
        isOpen={!!chaveCriada}
        onClose={function () { setChaveCriada(null); }}
        title="Chave de API criada"
        size="md"
        footer={(
          <button
            type="button"
            onClick={function () { setChaveCriada(null); }}
            className="h-9 px-4 rounded-lg bg-primary text-white text-[12px] font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Concluído
          </button>
        )}
      >
        {chaveCriada && (
          <div className="space-y-3.5">
            <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-3 text-[12px] text-on-surface">
              <span className="material-symbols-outlined text-[18px] text-warning flex-shrink-0">warning</span>
              <span>
                <strong>Guarde esta chave agora.</strong> Por segurança não volta a ser mostrada. Se a perder, revogue-a e crie outra.
              </span>
            </div>
            <div>
              <span className={labelCls}>Chave de API{chaveCriada.dados && chaveCriada.dados.organizacao ? " · " + chaveCriada.dados.organizacao.nome : ""}</span>
              <div className="flex items-stretch gap-2">
                <code className="flex-1 min-w-0 rounded-lg border border-outline-variant/60 bg-surface-container/60 px-3 py-2.5 font-mono text-[11.5px] text-on-surface break-all select-all">
                  {chaveCriada.chave}
                </code>
                <button
                  type="button"
                  onClick={copiarChave}
                  className="inline-flex items-center gap-1.5 h-auto px-3 rounded-lg border border-outline-variant/60 bg-surface text-[12px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors cursor-pointer flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">{copiado ? "check" : "content_copy"}</span>
                  {copiado ? "Copiada" : "Copiar"}
                </button>
              </div>
            </div>
            <div>
              <span className={labelCls}>Exemplo de pedido</span>
              <pre className="rounded-lg border border-outline-variant/50 bg-surface-container/50 p-3 text-[11px] leading-relaxed text-on-surface overflow-x-auto">
{`curl -H "X-API-Key: ${chaveCriada.chave}" \\
  "${urlBaseIntegracao}/colaboradores?pagina=1&limite=50"`}
              </pre>
              <p className="text-[11px] text-on-surface-variant/70 mt-1">
                Documentação completa (acesso restrito ao super-admin):{" "}
                <button type="button" onClick={abrirDocs} disabled={abrindoDocs} className="text-primary underline cursor-pointer disabled:opacity-50">
                  abrir Swagger
                </button>
                <span className="block mt-0.5 font-mono text-[10.5px] break-all">{urlDocs}</span>
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!paraRevogar}
        titulo="Revogar chave de API?"
        mensagem={paraRevogar ? "A chave «" + paraRevogar.nome + "» (" + paraRevogar.prefixo + "…) deixa de funcionar imediatamente. O sistema que a usa perde o acesso até receber uma chave nova." : ""}
        textoConfirmar={aRevogar ? "A revogar..." : "Revogar"}
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={revogarChave}
        onCancel={function () { if (!aRevogar) setParaRevogar(null); }}
      />
    </div>
  );
}
