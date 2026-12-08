"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import helpers from "@/lib/helpers";
import { Button } from "@/components/ui/Button";
import LiveSearchInput from "@/components/ui/LiveSearchInput";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

var NOME_DIA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
var NOME_DIA_CURTO = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Linha vazia de um dia: sem horas = descanso.
var linhaVazia = function () {
  return {
    hora_entrada: "",
    hora_saida: "",
    duracao_dias: 0,
    tem_almoco: true,
    hora_saida_almoco: "",
    hora_entrada_almoco: "",
  };
};

// Escala vazia (7 dias, tudo descanso)
var diaVazio = function () {
  var d = {};
  for (var i = 0; i < 7; i++) d[i] = linhaVazia();
  return d;
};

// Escala de escritorio: segunda a sexta 08:00-16:00 com almoco 12:00-13:00
var escalaPadraoSemana = function () {
  var d = diaVazio();
  for (var i = 1; i <= 5; i++) {
    d[i] = {
      hora_entrada: "08:00",
      hora_saida: "16:00",
      duracao_dias: 0,
      tem_almoco: true,
      hora_saida_almoco: "12:00",
      hora_entrada_almoco: "13:00",
    };
  }
  return d;
};

var temHoras = function (linha) {
  return !!(linha && (linha.hora_entrada || linha.hora_saida));
};

// Turno que passa da meia-noite (ex.: 20:00-04:00 dos segurancas)
var eTurnoNocturno = function (linha) {
  if (!linha || !linha.hora_entrada || !linha.hora_saida) return false;
  return linha.hora_saida <= linha.hora_entrada;
};

// Numero de dias ate a saida: 0 = mesmo dia (ou nocturno), 2 = sai dois dias
// depois. A hora de saida conta como estando no dia inicio + duracao.
var diasDoTurno = function (linha) {
  if (!linha) return 0;
  return Math.max(0, Math.min(6, parseInt(linha.duracao_dias, 10) || 0));
};

// Texto de ajuda: "Entra Seg 08:00 · Sai Qua 08:00"
var resumoTurno = function (dia, linha) {
  if (!temHoras(linha)) return "";
  var dur = diasDoTurno(linha);
  var diaSaida = (dia + (dur || (eTurnoNocturno(linha) ? 1 : 0))) % 7;
  return "Entra " + NOME_DIA_CURTO[dia] + " " + linha.hora_entrada +
    " · Sai " + NOME_DIA_CURTO[diaSaida] + " " + linha.hora_saida;
};

// Dias cobertos por um turno comecado antes (ex.: turno de Segunda com duracao
// 2 cobre Terca e Quarta). Devolve { dia: { inicio, duracao } }.
var calcularCobertura = function (form) {
  var coberto = {};
  for (var d = 0; d < 7; d++) {
    var linha = form[d];
    if (!temHoras(linha)) continue;
    var dur = diasDoTurno(linha);
    for (var k = 1; k <= dur; k++) {
      var alvo = (d + k) % 7;
      if (!coberto[alvo]) coberto[alvo] = { inicio: d, duracao: dur };
    }
  }
  return coberto;
};

// Limpa as horas dos dias cobertos por turnos de varios dias. Garante que um
// dia dentro de um turno nunca aparece como um turno independente.
var aplicarCobertura = function (form) {
  var res = {};
  for (var k = 0; k < 7; k++) res[k] = { ...linhaVazia(), ...(form[k] || {}) };
  for (var d = 0; d < 7; d++) {
    if (!temHoras(res[d])) continue;
    var dur = diasDoTurno(res[d]);
    for (var j = 1; j <= dur; j++) res[(d + j) % 7] = linhaVazia();
  }
  return res;
};

export default function EscalasPage() {
  var [aba, setAba] = useState("escalas");

  // ---- Escalas ----
  var [colaboradores, setColaboradores] = useState([]);
  var [loading, setLoading] = useState(true);
  var [search, setSearch] = useState("");
  var [selecionadoId, setSelecionadoId] = useState(null);
  var [escalaForm, setEscalaForm] = useState(diaVazio());
  var [aGuardar, setAGuardar] = useState(false);

  // ---- Feriados ----
  var [feriados, setFeriados] = useState([]);
  var [loadingFeriados, setLoadingFeriados] = useState(false);
  var [formFeriado, setFormFeriado] = useState({ data: "", data_fim: "", descricao: "" });
  var [aSalvarFeriado, setASalvarFeriado] = useState(false);
  var [confirmDeleteFeriado, setConfirmDeleteFeriado] = useState(null);

  var [msg, setMsg] = useState(null);

  var carregarEscalas = async function () {
    try {
      setLoading(true);
      var resp = await api.get("/api/escalas");
      var dados = resp.dados || [];
      setColaboradores(dados);
      // Mantem a seleccao se o colaborador continuar a existir
      if (selecionadoId) {
        var aindaExiste = dados.some(function (c) { return c.colaborador_id === selecionadoId; });
        if (!aindaExiste) setSelecionadoId(null);
      }
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setLoading(false);
    }
  };

  var carregarFeriados = async function () {
    try {
      setLoadingFeriados(true);
      var resp = await api.get("/api/feriados");
      setFeriados(resp.dados || []);
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setLoadingFeriados(false);
    }
  };

  useEffect(function () {
    Promise.resolve().then(function () { carregarEscalas(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(function () {
    if (aba === "feriados") {
      Promise.resolve().then(function () { carregarFeriados(); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aba]);

  var selecionarColaborador = function (c) {
    setSelecionadoId(c.colaborador_id);
    var form = diaVazio();
    for (var i = 0; i < 7; i++) {
      var dia = (c.dias || []).find(function (d) { return d.dia_semana === i; });
      var temAlmoco = dia ? dia.tem_almoco !== false : true;
      var horas = !!(dia && (dia.hora_entrada || dia.hora_saida));
      form[i] = {
        hora_entrada: dia && dia.hora_entrada ? dia.hora_entrada : "",
        hora_saida: dia && dia.hora_saida ? dia.hora_saida : "",
        duracao_dias: dia && dia.duracao_dias ? dia.duracao_dias : 0,
        tem_almoco: horas ? temAlmoco : true,
        hora_saida_almoco: dia && dia.hora_saida_almoco ? dia.hora_saida_almoco : (horas ? "12:00" : ""),
        hora_entrada_almoco: dia && dia.hora_entrada_almoco ? dia.hora_entrada_almoco : (horas ? "13:00" : ""),
      };
    }
    setEscalaForm(aplicarCobertura(form));
    setMsg(null);
  };

  var selecionado = colaboradores.find(function (c) { return c.colaborador_id === selecionadoId; }) || null;

  var mudarDia = function (diaSemana, campo, valor) {
    var novo = {};
    for (var k in escalaForm) novo[k] = { ...escalaForm[k] };
    novo[diaSemana] = { ...novo[diaSemana], [campo]: valor };
    // Mudar a duracao "liberta" ou "ocupa" os dias seguintes.
    setEscalaForm(aplicarCobertura(novo));
  };

  var alternarDescanso = function (diaSemana) {
    var novo = {};
    for (var k in escalaForm) novo[k] = { ...escalaForm[k] };
    if (temHoras(novo[diaSemana])) {
      novo[diaSemana] = linhaVazia();
    } else {
      novo[diaSemana] = {
        hora_entrada: "08:00",
        hora_saida: "16:00",
        duracao_dias: 0,
        tem_almoco: true,
        hora_saida_almoco: "12:00",
        hora_entrada_almoco: "13:00",
      };
    }
    setEscalaForm(aplicarCobertura(novo));
  };

  var alternarAlmoco = function (diaSemana) {
    var novo = {};
    for (var k in escalaForm) novo[k] = { ...escalaForm[k] };
    var linha = novo[diaSemana];
    var ligar = !linha.tem_almoco;
    novo[diaSemana] = {
      ...linha,
      tem_almoco: ligar,
      hora_saida_almoco: ligar ? (linha.hora_saida_almoco || "12:00") : "",
      hora_entrada_almoco: ligar ? (linha.hora_entrada_almoco || "13:00") : "",
    };
    setEscalaForm(novo);
  };

  var guardarEscala = async function () {
    if (!selecionado) return;
    var cobertoGuardar = calcularCobertura(escalaForm);
    var dias = [];
    for (var i = 0; i < 7; i++) {
      if (cobertoGuardar[i]) {
        dias.push({ dia_semana: i, hora_entrada: null, hora_saida: null, duracao_dias: 0, tem_almoco: false });
        continue;
      }
      var e = (escalaForm[i].hora_entrada || "").trim();
      var s = (escalaForm[i].hora_saida || "").trim();
      if ((e === "") !== (s === "")) {
        setMsg({ tipo: "erro", texto: "Preencha as duas horas ou nenhuma em " + NOME_DIA[i] + " (nenhuma = dia de descanso)." });
        return;
      }
      var descanso = e === "" && s === "";
      var linha = {
        dia_semana: i,
        hora_entrada: e || null,
        hora_saida: s || null,
        duracao_dias: descanso ? 0 : diasDoTurno(escalaForm[i]),
        tem_almoco: descanso ? false : !!escalaForm[i].tem_almoco,
        hora_saida_almoco: null,
        hora_entrada_almoco: null,
      };
      if (!descanso && linha.tem_almoco) {
        var sa = (escalaForm[i].hora_saida_almoco || "").trim();
        var va = (escalaForm[i].hora_entrada_almoco || "").trim();
        if ((sa === "") !== (va === "")) {
          setMsg({ tipo: "erro", texto: "Preencha as duas horas de almoço ou nenhuma em " + NOME_DIA[i] + "." });
          return;
        }
        linha.hora_saida_almoco = sa || null;
        linha.hora_entrada_almoco = va || null;
      }
      dias.push(linha);
    }

    try {
      setAGuardar(true);
      setMsg(null);
      var resp = await api.put("/api/escalas/" + selecionadoId, { dias: dias });
      var texto = resp.mensagem || "Escala guardada com sucesso";
      if (resp.ausentes_removidos > 0) {
        texto += " — " + resp.ausentes_removidos + " ausente(s) automático(s) removido(s) de dias que passaram a descanso.";
      }
      setMsg({ tipo: "sucesso", texto: texto });
      await carregarEscalas();
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setAGuardar(false);
    }
  };

  var adicionarFeriado = async function (e) {
    e.preventDefault();
    if (!formFeriado.data) {
      setMsg({ tipo: "erro", texto: "Escolhe a data do feriado." });
      return;
    }
    try {
      setASalvarFeriado(true);
      setMsg(null);
      var resp = await api.post("/api/feriados", {
        data: formFeriado.data,
        data_fim: formFeriado.data_fim || undefined,
        descricao: formFeriado.descricao || undefined,
      });
      var texto = resp.mensagem || "Feriado criado com sucesso";
      if (resp.ausentes_removidos > 0) {
        texto += " — " + resp.ausentes_removidos + " ausente(s) automático(s) removido(s).";
      }
      setMsg({ tipo: "sucesso", texto: texto });
      setFormFeriado({ data: "", data_fim: "", descricao: "" });
      await carregarFeriados();
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    } finally {
      setASalvarFeriado(false);
    }
  };

  var eliminarFeriado = async function () {
    if (!confirmDeleteFeriado) return;
    try {
      setMsg(null);
      var resp = await api.delete("/api/feriados/" + confirmDeleteFeriado.id);
      setMsg({ tipo: "sucesso", texto: resp.mensagem || "Feriado eliminado com sucesso" });
      setConfirmDeleteFeriado(null);
      await carregarFeriados();
    } catch (e) {
      setMsg({ tipo: "erro", texto: e.message });
    }
  };

  var busca = search.trim().toLowerCase();
  var listaFiltrada = colaboradores.filter(function (c) {
    if (!busca) return true;
    return (
      (c.nome_completo || "").toLowerCase().indexOf(busca) !== -1 ||
      (c.numero_colaborador || "").toLowerCase().indexOf(busca) !== -1 ||
      (c.id_biometrico || "").toLowerCase().indexOf(busca) !== -1
    );
  });

  var cobertura = calcularCobertura(escalaForm);
  var turnos = [];
  for (var td = 0; td < 7; td++) {
    if (temHoras(escalaForm[td]) && !cobertura[td]) {
      turnos.push({ inicio: td, duracao: diasDoTurno(escalaForm[td]) });
    }
  }

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={!!confirmDeleteFeriado}
        titulo="Eliminar Feriado"
        mensagem={"Tem certeza que deseja eliminar o feriado" + (confirmDeleteFeriado ? " de " + helpers.formatDate(confirmDeleteFeriado.data) : "") + "? A partir desse dia o biómetro volta a marcar ausentes normalmente."}
        textoConfirmar="Sim, Eliminar"
        textoCancelar="Cancelar"
        variante="perigo"
        onConfirm={eliminarFeriado}
        onCancel={function () { setConfirmDeleteFeriado(null); }}
      />

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <nav className="flex items-center gap-2 text-[12px] text-on-surface-variant/60 font-medium uppercase tracking-wide">
            <span>SGHR</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary/70">Tempo e Presença</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary/70">Escalas e Turnos</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight">Escalas e Turnos</h1>
        </div>
      </section>

      <div className="flex gap-1 border-b border-outline-variant/20 overflow-x-auto">
        <button onClick={function () { setAba("escalas"); }} className={"flex items-center gap-1.5 px-4 py-3 text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap " + (aba === "escalas" ? "text-primary border-primary bg-primary/5" : "text-on-surface-variant hover:text-on-surface border-transparent")}>
          <span className="material-symbols-outlined text-[18px]">work_history</span>
          Horários / Escalas
        </button>
        <button onClick={function () { setAba("feriados"); }} className={"flex items-center gap-1.5 px-4 py-3 text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap " + (aba === "feriados" ? "text-primary border-primary bg-primary/5" : "text-on-surface-variant hover:text-on-surface border-transparent")}>
          <span className="material-symbols-outlined text-[18px]">event_busy</span>
          Feriados
        </button>
      </div>

      {msg && (
        <div className={"p-3 rounded-lg text-[13px] font-medium flex items-center gap-2 " + (msg.tipo === "sucesso" ? "badge-success border border-success/10" : "badge-danger border border-error/10")}>
          <span className="material-symbols-outlined text-[18px]">{msg.tipo === "sucesso" ? "check_circle" : "error"}</span>
          {msg.texto}
          <button onClick={function () { setMsg(null); }} className="ml-auto hover:opacity-60">
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {aba === "escalas" && (
        <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-5 items-start">
          {/* Lista de colaboradores */}
          <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm p-4">
            <div className="space-y-2 mb-3">
              <label className="text-[11px] font-bold text-on-surface-variant/70 uppercase px-1">Buscar Colaborador</label>
              <LiveSearchInput
                value={search}
                onChange={setSearch}
                placeholder="Nome, número ou ID biométrico..."
              />
            </div>

            {loading ? (
              <p className="text-[13px] text-on-surface-variant/70 py-6 text-center">A carregar...</p>
            ) : listaFiltrada.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant/70 py-6 text-center">Nenhum colaborador encontrado.</p>
            ) : (
              <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
                {listaFiltrada.map(function (c) {
                  var activo = c.colaborador_id === selecionadoId;
                  return (
                    <button
                      key={c.colaborador_id}
                      onClick={function () { selecionarColaborador(c); }}
                      className={"w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-all " + (activo ? "bg-primary/10 border border-primary/30" : "hover:bg-background/60 border border-transparent")}
                    >
                      <div className="w-9 h-9 shrink-0 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[12px] font-bold">
                        {helpers.getInitials(c.nome_completo)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-on-surface truncate">{c.nome_completo}</p>
                        <p className="text-[11px] text-on-surface-variant/70 truncate">
                          {c.numero_colaborador ? "Nº " + c.numero_colaborador : "—"}
                          {c.id_biometrico ? " · Bio " + c.id_biometrico : ""}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={"text-[10px] font-bold px-2 py-0.5 rounded-full " + helpers.getEstadoBadgeClass(c.estado)}>
                          {c.estado || "—"}
                        </span>
                        {c.tem_escala ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full badge-info">Escala própria</span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full badge-secondary">Padrão</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Editor da escala */}
          {selecionado ? (
            <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm p-5">
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[13px] font-bold">
                  {helpers.getInitials(selecionado.nome_completo)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold text-on-surface truncate">{selecionado.nome_completo}</h2>
                  <p className="text-[12px] text-on-surface-variant/70">
                    {selecionado.tem_escala ? "Escala semanal própria" : "Sem escala gravada — a mostrar o horário padrão (08:00-16:00) e os dias de descanso da ficha"}
                  </p>
                </div>
              </div>

              {/* Resumo dos turnos da semana */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant/60">Turnos da semana</span>
                {turnos.length === 0 ? (
                  <span className="text-[12px] text-on-surface-variant/50">Sem turnos — todos os dias são descanso</span>
                ) : (
                  turnos.map(function (t) {
                    return (
                      <span key={t.inicio} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary bg-primary/10 border border-primary/15 px-2.5 py-1 rounded-full">
                        <span className="material-symbols-outlined text-[13px]">schedule</span>
                        {resumoTurno(t.inicio, escalaForm[t.inicio])}
                        {t.duracao > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/20">+{t.duracao}d</span>
                        )}
                      </span>
                    );
                  })
                )}
              </div>

              <p className="text-[12px] text-on-surface-variant/60 mb-4">
                Segunda 08:00 com <strong>2 dias depois</strong> = sai Quarta 08:00. Os dias do meio ficam
                automaticamente como parte do turno (não têm registo próprio nem contam como falta).
              </p>

              <div className="space-y-2 mb-4">
                {NOME_DIA.map(function (nome, d) {
                  var linha = escalaForm[d] || linhaVazia();
                  var coberta = cobertura[d];
                  var descanso = !temHoras(linha);
                  var duracao = diasDoTurno(linha);
                  var nocturno = eTurnoNocturno(linha) && duracao === 0;

                  // Dia dentro de um turno começado antes: não é editável e não
                  // tem registo próprio no biómetro.
                  if (coberta) {
                    var offset = (d - coberta.inicio + 7) % 7;
                    var ultimo = offset === coberta.duracao;
                    var linhaInicio = escalaForm[coberta.inicio] || linhaVazia();
                    return (
                      <div key={d} className={"flex items-center gap-3 p-3 rounded-lg border border-dashed " + (ultimo ? "border-primary/35 bg-primary/[0.06]" : "border-primary/20 bg-primary/[0.03]")}>
                        <span className="text-[13px] font-semibold text-on-surface-variant/60 w-24 shrink-0">{nome}</span>
                        <span className={"material-symbols-outlined text-[18px] " + (ultimo ? "text-primary/70" : "text-primary/40")}>
                          {ultimo ? "logout" : "link"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold text-on-surface-variant">
                            {ultimo ? "Saída do turno" : "Dentro do turno"} de {NOME_DIA[coberta.inicio]}
                            <span className="font-normal text-on-surface-variant/60"> · Dia {offset + 1} de {coberta.duracao + 1}</span>
                          </p>
                          <p className="text-[11px] text-on-surface-variant/60 truncate">
                            {ultimo
                              ? "Sai às " + (linhaInicio.hora_saida || "—") + " (registo único no dia de entrada)"
                              : "Sem entrada/saída — colaborador permanece no posto"}
                          </p>
                        </div>
                        <span className={"text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 hidden sm:inline " + (ultimo ? "badge-info" : "bg-primary/10 text-primary")}>
                          {ultimo ? "Saída " + (linhaInicio.hora_saida || "") : "Sem registo próprio"}
                        </span>
                      </div>
                    );
                  }

                  // Dia de descanso: linha compacta, sem inputs.
                  if (descanso) {
                    return (
                      <div key={d} className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant/20 bg-background/40">
                        <span className="text-[13px] font-semibold text-on-surface-variant/50 w-24 shrink-0">{nome}</span>
                        <span className="material-symbols-outlined text-[18px] text-on-surface-variant/30">bedtime</span>
                        <span className="text-[12px] text-on-surface-variant/50">Descanso</span>
                        <button
                          type="button"
                          onClick={function () { alternarDescanso(d); }}
                          className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                        >
                          <span className="material-symbols-outlined text-[15px]">add</span>
                          Adicionar turno
                        </button>
                      </div>
                    );
                  }

                  // Dia de início de turno (normal, nocturno ou de vários dias).
                  return (
                    <div key={d} className="p-3 rounded-lg border border-outline-variant/40 border-l-4 border-l-primary/50 bg-background/60">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-semibold text-on-surface w-24 shrink-0">{nome}</span>
                        {duracao > 0 ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full badge-info">Sai {duracao} dia{duracao > 1 ? "s" : ""} depois</span>
                        ) : nocturno ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full badge-warning">Nocturno</span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full badge-secondary">Turno normal</span>
                        )}
                        <button
                          type="button"
                          onClick={function () { alternarDescanso(d); }}
                          className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant/60 hover:text-on-surface"
                          title="Marcar este dia como descanso"
                        >
                          <span className="material-symbols-outlined text-[15px]">bedtime</span>
                          Marcar descanso
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-end gap-2 sm:gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant/60">Entrada</span>
                          <input
                            type="time"
                            value={linha.hora_entrada}
                            onChange={function (e) { mudarDia(d, "hora_entrada", e.target.value); }}
                            className="px-2.5 py-2 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant/60">Sai</span>
                          <select
                            value={duracao}
                            onChange={function (e) { mudarDia(d, "duracao_dias", parseInt(e.target.value, 10)); }}
                            title="Quantos dias depois o colaborador sai"
                            className="px-2 py-2 bg-background border border-outline-variant/50 rounded-lg text-[12px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                          >
                            <option value={0}>no mesmo dia</option>
                            <option value={1}>1 dia depois</option>
                            <option value={2}>2 dias depois</option>
                            <option value={3}>3 dias depois</option>
                            <option value={4}>4 dias depois</option>
                            <option value={5}>5 dias depois</option>
                            <option value={6}>6 dias depois</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant/60">Hora de saída</span>
                          <input
                            type="time"
                            value={linha.hora_saida}
                            onChange={function (e) { mudarDia(d, "hora_saida", e.target.value); }}
                            className="px-2.5 py-2 bg-background border border-outline-variant/50 rounded-lg text-[13px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                          />
                        </label>
                      </div>

                      <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                        <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-1 rounded-full inline-flex items-center gap-1 w-fit">
                          <span className="material-symbols-outlined text-[13px]">schedule</span>
                          {resumoTurno(d, linha)}
                        </span>
                        <div className="flex items-center gap-2 flex-wrap sm:ml-auto">
                          <label className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={!!linha.tem_almoco}
                              onChange={function () { alternarAlmoco(d); }}
                              className="w-4 h-4 accent-primary"
                            />
                            <span className="text-[12px] font-medium text-on-surface-variant/70">Almoço</span>
                          </label>
                          {linha.tem_almoco && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] text-on-surface-variant/60">saída</span>
                              <input
                                type="time"
                                value={linha.hora_saida_almoco || ""}
                                onChange={function (e) { mudarDia(d, "hora_saida_almoco", e.target.value); }}
                                title="Hora de saída para o almoço"
                                className="px-2 py-1.5 bg-background border border-outline-variant/50 rounded-lg text-[12px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              />
                              <span className="text-[11px] text-on-surface-variant/60">volta</span>
                              <input
                                type="time"
                                value={linha.hora_entrada_almoco || ""}
                                onChange={function (e) { mudarDia(d, "hora_entrada_almoco", e.target.value); }}
                                title="Hora de volta do almoço"
                                className="px-2 py-1.5 bg-background border border-outline-variant/50 rounded-lg text-[12px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={function () { setEscalaForm(escalaPadraoSemana()); }}
                >
                  <span className="material-symbols-outlined text-[16px]">routine</span>
                  Padrão (Seg-Sex 08:00-16:00)
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={function () { setEscalaForm(diaVazio()); }}
                >
                  <span className="material-symbols-outlined text-[16px]">clear_all</span>
                  Limpar tudo
                </Button>
                <div className="flex-1" />
                <Button onClick={guardarEscala} disabled={aGuardar}>
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  {aGuardar ? "A guardar..." : "Guardar Escala"}
                </Button>
              </div>
            </section>
          ) : (
            <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm p-10 text-center">
              <span className="material-symbols-outlined text-[40px] text-on-surface-variant/30">work_history</span>
              <p className="text-[14px] text-on-surface-variant/70 mt-3">Selecciona um colaborador à esquerda para ver e editar a escala semanal.</p>
              <p className="text-[12px] text-on-surface-variant/50 mt-1">Quem não tem escala gravada usa o horário padrão e os dias de descanso da ficha.</p>
            </section>
          )}
        </div>
      )}

      {aba === "feriados" && (
        <section className="bg-surface rounded-xl border border-outline-variant/30 shadow-sm p-5">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[20px] text-primary">event_busy</span>
            <h2 className="text-[15px] font-bold text-on-surface">Feriados</h2>
            <span className="text-[12px] text-on-surface-variant/70">— nestes dias o biómetro não marca ninguém como ausente (mesmo quem trabalha ao sábado); para pontes/prolongamentos escolhe também a data final</span>
          </div>
          <form onSubmit={adicionarFeriado} className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={formFeriado.data}
                onChange={function (e) { setFormFeriado({ ...formFeriado, data: e.target.value }); }}
                title="Data do feriado"
                className="px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              <span className="text-[12px] text-on-surface-variant/70">até</span>
              <input
                type="date"
                value={formFeriado.data_fim}
                min={formFeriado.data || undefined}
                onChange={function (e) { setFormFeriado({ ...formFeriado, data_fim: e.target.value }); }}
                title="Até (opcional) — para feriados prolongados"
                className="px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>
            <input
              type="text"
              value={formFeriado.descricao}
              onChange={function (e) { setFormFeriado({ ...formFeriado, descricao: e.target.value }); }}
              placeholder="Descrição (ex.: Dia da Independência Nacional)"
              className="flex-1 min-w-[200px] px-3 py-2.5 bg-background border border-outline-variant/50 rounded-lg text-[14px] focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            <Button type="submit" disabled={aSalvarFeriado}>
              <span className="material-symbols-outlined text-[16px]">add</span>
              {aSalvarFeriado ? "A adicionar..." : "Adicionar Feriado"}
            </Button>
          </form>
          {loadingFeriados ? (
            <p className="text-[13px] text-on-surface-variant/70 py-4">A carregar feriados...</p>
          ) : feriados.length === 0 ? (
            <p className="text-[13px] text-on-surface-variant/70">Nenhum feriado registado.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {feriados.map(function (f) {
                return (
                  <div key={f.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-background/50 border border-outline-variant/20">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-on-surface">{helpers.formatDate(f.data)}</p>
                      <p className="text-[11px] text-on-surface-variant/70 truncate">{f.descricao || "Feriado"}</p>
                    </div>
                    <button onClick={function () { setConfirmDeleteFeriado(f); }} title="Remover feriado" className="p-1.5 shrink-0 text-on-surface-variant hover:text-error hover:bg-error/10 rounded transition-all">
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
