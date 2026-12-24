"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";

// Modelo de contrato de trabalho da organizacao (PDF, DOC ou DOCX). Fica na
// Gestao Documental. Ao gerar o contrato, o sistema usa este ficheiro como
// base e preenche-o com os dados do contrato e do colaborador.
export default function ModeloContrato({ toast }) {
  var [orgId, setOrgId] = useState(null);
  var [url, setUrl] = useState("");
  var [nome, setNome] = useState("");
  var [aCarregar, setACarregar] = useState(false);

  useEffect(function () {
    api.get("/api/organizacoes")
      .then(function (data) {
        var orgs = (data && data.dados) || [];
        if (orgs.length > 0) {
          setOrgId(orgs[0].id);
          setUrl(orgs[0].modelo_contrato_url || "");
          setNome(orgs[0].modelo_contrato_nome || "");
        }
      })
      .catch(function () {});
  }, []);

  var avisar = function (tipo, texto) {
    if (toast) toast.addToast(tipo, texto);
  };

  var carregar = useCallback(async function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file || !orgId) return;
    setACarregar(true);
    try {
      var formData = new FormData();
      formData.append("modelo", file);
      var resp = await api.upload("/api/organizacoes/" + orgId + "/modelo-contrato", formData);
      if (resp.dados) {
        setUrl(resp.dados.modelo_contrato_url || "");
        setNome(resp.dados.modelo_contrato_nome || file.name);
        avisar("success", "Modelo de contrato carregado com sucesso");
      }
    } catch (err) {
      avisar("error", err.message || "Erro ao carregar o modelo de contrato");
    } finally {
      setACarregar(false);
      e.target.value = "";
    }
  }, [orgId, toast]);

  var remover = useCallback(async function () {
    if (!orgId) return;
    setACarregar(true);
    try {
      await api.delete("/api/organizacoes/" + orgId + "/modelo-contrato");
      setUrl("");
      setNome("");
      avisar("success", "Modelo de contrato removido");
    } catch (err) {
      avisar("error", err.message || "Erro ao remover o modelo de contrato");
    } finally {
      setACarregar(false);
    }
  }, [orgId, toast]);

  return (
    <div className="bg-surface rounded-xl border border-outline-variant/20 p-5 space-y-4">
      <div>
        <h3 className="text-[15px] font-bold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-primary">description</span>
          Modelo de contrato de trabalho
        </h3>
        <p className="text-[12px] text-on-surface-variant/60 mt-1">
          Modelo da organização (PDF, DOC ou DOCX). Ao gerar o contrato, o sistema usa este modelo com os dados do contrato e do colaborador já preenchidos. Sem modelo, usa a minuta padrão do sistema.
        </p>
      </div>

      <div className="border-2 border-dashed border-outline-variant/40 rounded-xl p-5 bg-surface-container/20">
        {url ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-primary text-[22px]">description</span>
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-on-surface truncate">{nome || "Modelo de contrato"}</p>
                <a href={api.urlComToken(url)} target="_blank" rel="noopener noreferrer" className="text-[12px] text-primary hover:underline">Ver / descarregar</a>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="cursor-pointer px-3 py-2 rounded-lg border border-primary/30 text-primary text-[12px] font-semibold hover:bg-primary/5 transition-all">
                <input type="file" accept=".pdf,.doc,.docx" onChange={carregar} className="hidden" />
                {aCarregar ? "A carregar..." : "Substituir"}
              </label>
              <button type="button" onClick={remover} disabled={aCarregar} className="px-3 py-2 rounded-lg border border-error/30 text-error text-[12px] font-semibold hover:bg-error/5 transition-all disabled:opacity-50">
                Remover
              </button>
            </div>
          </div>
        ) : (
          <label className="cursor-pointer block text-center py-4">
            <input type="file" accept=".pdf,.doc,.docx" onChange={carregar} className="hidden" />
            <span className="material-symbols-outlined text-[36px] text-outline-variant/40 block mb-2">upload_file</span>
            <span className="text-[13px] font-semibold text-on-surface block">{aCarregar ? "A carregar..." : "Carregar modelo de contrato"}</span>
            <span className="text-[11px] text-on-surface-variant/60 block mt-1">PDF, DOC ou DOCX</span>
          </label>
        )}
      </div>
    </div>
  );
}
