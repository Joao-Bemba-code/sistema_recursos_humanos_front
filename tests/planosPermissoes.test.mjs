import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  planoPermiteModulo,
  moduloVisivelPara,
  MODULOS_ABERTOS_TODOS,
  MODULOS_SO_COLABORADOR,
  MODULOS_PADRAO_PLANO,
  NAV_ITEMS,
} from "../src/lib/constants.js";

var __dirname = path.dirname(fileURLToPath(import.meta.url));

function authCom(over) {
  var opcoes = over || {};
  var permissoes = opcoes.permissoes || {};
  return {
    utilizador: {
      modulos_plano: opcoes.modulos_plano === undefined ? null : opcoes.modulos_plano,
    },
    hasPermission: function (modulo, op) {
      if (opcoes.admin) return true;
      return !!(permissoes[modulo] && permissoes[modulo].indexOf(op) !== -1);
    },
    isAdmin: function () { return !!opcoes.admin; },
  };
}

test("sem modulos_plano (null, undefined ou nao-lista) todos os modulos sao permitidos", function () {
  [null, undefined, "colaboradores", {}].forEach(function (valor) {
    var auth = authCom({ modulos_plano: valor, permissoes: { colaboradores: ["read"] } });
    MODULOS_PADRAO_PLANO.forEach(function (m) {
      assert.equal(planoPermiteModulo(m.chave, auth), true, "modulo " + m.chave + " com " + String(valor));
    });
    assert.equal(planoPermiteModulo(null, auth), true);
  });
});

test("plano restrito permite apenas os modulos incluidos (mesmo que o perfil tenha permissao)", function () {
  var auth = authCom({
    modulos_plano: ["colaboradores", "ferias"],
    permissoes: { colaboradores: ["read"], ferias: ["read"], contratos: ["read"] },
  });
  assert.equal(planoPermiteModulo("colaboradores", auth), true);
  assert.equal(planoPermiteModulo("ferias", auth), true);
  assert.equal(planoPermiteModulo("contratos", auth), false);
  assert.equal(moduloVisivelPara("colaboradores", auth), true);
  assert.equal(moduloVisivelPara("ferias", auth), true);
  assert.equal(moduloVisivelPara("contratos", auth), false);
  assert.equal(planoPermiteModulo(null, auth), true);
});

test("modulos do plano atuais sao exatamente os configurados na lista", function () {
  var auth = authCom({ modulos_plano: ["colaboradores", "assiduidade"] });
  ["colaboradores", "assiduidade"].forEach(function (chave) {
    assert.equal(planoPermiteModulo(chave, auth), true, chave);
  });
  MODULOS_PADRAO_PLANO
    .map(function (m) { return m.chave; })
    .filter(function (chave) { return chave !== "colaboradores" && chave !== "assiduidade"; })
    .forEach(function (chave) {
      assert.equal(planoPermiteModulo(chave, auth), false, chave);
    });
});

test("alias minhas_formacoes depende do modulo formacao do plano", function () {
  var comFormacao = authCom({ modulos_plano: ["formacao"], permissoes: { formacao: ["read"] } });
  assert.equal(moduloVisivelPara("minhas_formacoes", comFormacao), true);
  assert.equal(moduloVisivelPara("formacao", comFormacao), true);

  var semFormacao = authCom({ modulos_plano: ["colaboradores"], permissoes: { formacao: ["read"] } });
  assert.equal(moduloVisivelPara("minhas_formacoes", semFormacao), false);
  assert.equal(moduloVisivelPara("formacao", semFormacao), false);

  // "As Minhas Formacoes" e atalho pessoal: nao aparece para administradores.
  var admin = authCom({ modulos_plano: ["formacao"], admin: true });
  assert.equal(moduloVisivelPara("formacao", admin), true);
  assert.equal(moduloVisivelPara("minhas_formacoes", admin), false);
});

test("alias banco_horas depende do modulo assiduidade do plano", function () {
  var comAssiduidade = authCom({ modulos_plano: ["assiduidade"], permissoes: { assiduidade: ["read"] } });
  assert.equal(moduloVisivelPara("banco_horas", comAssiduidade), true);
  assert.equal(moduloVisivelPara("assiduidade", comAssiduidade), true);

  var semAssiduidade = authCom({ modulos_plano: ["colaboradores"], permissoes: { assiduidade: ["read"] } });
  assert.equal(moduloVisivelPara("banco_horas", semAssiduidade), false);
  assert.equal(moduloVisivelPara("assiduidade", semAssiduidade), false);
});

test("modulos abertos a todos respeitam o plano da organizacao", function () {
  var restrito = authCom({ modulos_plano: ["colaboradores"] });
  MODULOS_ABERTOS_TODOS.forEach(function (modulo) {
    assert.equal(planoPermiteModulo(modulo, restrito), false, modulo);
    assert.equal(moduloVisivelPara(modulo, restrito), false, modulo);
  });

  var aberto = authCom({
    modulos_plano: ["tarefas", "mensagens", "formacao", "assiduidade", "atividades", "comunicados"],
  });
  MODULOS_ABERTOS_TODOS.forEach(function (modulo) {
    assert.equal(moduloVisivelPara(modulo, aberto), true, modulo);
  });
});

test("MODULOS_SO_COLABORADOR so aparece para quem nao e administrador", function () {
  MODULOS_SO_COLABORADOR.forEach(function (modulo) {
    var aberto = authCom({ modulos_plano: ["formacao"] });
    assert.equal(moduloVisivelPara(modulo, aberto), true, modulo);
    var admin = authCom({ modulos_plano: ["formacao"], admin: true });
    assert.equal(moduloVisivelPara(modulo, admin), false, modulo);
  });
});

test("itens de navegacao usam apenas modulos conhecidos pelo plano", function () {
  var chavesPlano = MODULOS_PADRAO_PLANO.map(function (m) { return m.chave; });
  var aliases = ["minhas_formacoes", "banco_horas", "mensagens", "atividades", "creditos"];
  var modulos = [];
  NAV_ITEMS.forEach(function (grupo) {
    grupo.items.forEach(function (item) {
      if (item.modulo) modulos.push(item.modulo);
    });
  });
  assert.ok(modulos.length > 10);
  modulos.forEach(function (modulo) {
    assert.ok(
      chavesPlano.indexOf(modulo) !== -1 || aliases.indexOf(modulo) !== -1,
      "item de menu com modulo desconhecido: " + modulo
    );
  });
});

test("modulos do plano no frontend coincidem com os MODULOS_SISTEMA do backend", function (t) {
  var caminhoBackend = path.resolve(__dirname, "../../sistema_recursos_humanos_back/protect/rbac.js");
  if (!fs.existsSync(caminhoBackend)) {
    t.skip("repositorio do backend nao encontrado ao lado do frontend");
    return;
  }
  var fonte = fs.readFileSync(caminhoBackend, "utf8");
  var bloco = fonte.match(/var MODULOS_SISTEMA = \[([\s\S]*?)\];/);
  assert.ok(bloco, "MODULOS_SISTEMA nao encontrado em protect/rbac.js");
  var chavesBackend = [];
  var re = /chave:\s*"([^"]+)"/g;
  var m;
  while ((m = re.exec(bloco[1])) !== null) chavesBackend.push(m[1]);

  var chavesFrontend = MODULOS_PADRAO_PLANO.map(function (x) { return x.chave; });
  chavesFrontend.slice().sort().forEach(function (chave) {
    assert.ok(chavesBackend.indexOf(chave) !== -1, "frontend tem modulo que o backend nao conhece: " + chave);
  });
  chavesBackend.slice().sort().forEach(function (chave) {
    assert.ok(chavesFrontend.indexOf(chave) !== -1, "backend tem modulo que o frontend nao mostra: " + chave);
  });
});
