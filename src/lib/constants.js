export const API_URL = process.env.NODE_ENV === "production"
  ? "https://apikamgest.store"
  : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

// Modulos visiveis a qualquer utilizador autenticado, sem depender da matriz
// de permissoes (o backend restringe os dados ao proprio utilizador).
export const MODULOS_ABERTOS_TODOS = ["tarefas", "mensagens", "minhas_formacoes", "banco_horas", "atividades", "comunicados"];

// Atalhos pessoais: só aparecem para quem não tem perfil administrativo.
// Um gestor trata as formações no módulo "Formação", não em "As Minhas Formações".
export const MODULOS_SO_COLABORADOR = ["minhas_formacoes"];

// Mapeia itens do menu para a chave do modulo no plano da organizacao.
// Itens sem modulo proprio (mensagens, creditos, atividades) usam o proprio
// nome: so aparecem quando o plano nao tem restricao de modulos.
var MODULO_PLANO = {
  minhas_formacoes: "formacao",
  banco_horas: "assiduidade",
  mensagens: "mensagens",
  atividades: "atividades",
  creditos: "creditos",
};

// Modulos que um plano pode incluir, pela ordem em que aparecem no painel.
// Quando o plano restringe modulos, o painel mostra apenas estes (os que
// estao no plano do utilizador).
export const MODULOS_PADRAO_PLANO = [
  { chave: "portal", label: "Portal", href: "/dashboard/portal", icon: "person" },
  { chave: "colaboradores", label: "Colaboradores", href: "/dashboard/colaboradores", icon: "badge" },
  { chave: "documentos_colaborador", label: "Gestão Documental", href: "/dashboard/documentos", icon: "folder_open" },
  { chave: "contratos", label: "Contratos", href: "/dashboard/contratos", icon: "description" },
  { chave: "departamentos", label: "Departamentos", href: "/dashboard/departamentos", icon: "corporate_fare" },
  { chave: "assiduidade", label: "Assiduidade", href: "/dashboard/assiduidade", icon: "timer" },
  { chave: "faltas", label: "Faltas e Atrasos", href: "/dashboard/faltas", icon: "event_busy" },
  { chave: "ferias", label: "Férias", href: "/dashboard/ferias", icon: "beach_access" },
  { chave: "pedidos", label: "Pedidos", href: "/dashboard/pedidos", icon: "assignment" },
  { chave: "avaliacao", label: "Avaliação", href: "/dashboard/avaliacao", icon: "query_stats" },
  { chave: "formacao", label: "Formação", href: "/dashboard/formacao", icon: "school" },
  { chave: "tarefas", label: "Tarefas", href: "/dashboard/tarefas", icon: "task_alt" },
  { chave: "advertencias", label: "Advertências", href: "/dashboard/advertencias", icon: "warning" },
  { chave: "processos_disciplinares", label: "Processos Disciplinares", href: "/dashboard/disciplinar", icon: "gavel" },
  { chave: "folha_salarial", label: "Folha Salarial", href: "/dashboard/folha-salarial", icon: "payments" },
  { chave: "relatorios", label: "Relatórios", href: "/dashboard/relatorios", icon: "analytics" },
  { chave: "comunicados", label: "Comunicados", href: "/dashboard/comunicados", icon: "campaign" },
  { chave: "utilizadores", label: "Utilizadores", href: "/dashboard/utilizadores", icon: "manage_accounts" },
  { chave: "configuracoes", label: "Configurações", href: "/dashboard/configuracoes", icon: "settings" },
];

// O plano da organizacao pode limitar os modulos disponiveis. A lista chega
// no utilizador.modulos_plano (null = sem restricao, todos os modulos).
export function planoPermiteModulo(modulo, auth) {
  if (!modulo) return true;
  var restritos = auth && auth.utilizador ? auth.utilizador.modulos_plano : null;
  if (!Array.isArray(restritos)) return true;
  var chave = Object.prototype.hasOwnProperty.call(MODULO_PLANO, modulo) ? MODULO_PLANO[modulo] : modulo;
  if (!chave) return true;
  return restritos.indexOf(chave) !== -1;
}

export function moduloVisivelPara(modulo, auth) {
  if (!modulo) return true;
  if (!planoPermiteModulo(modulo, auth)) return false;
  if (MODULOS_SO_COLABORADOR.indexOf(modulo) !== -1) {
    return !!(auth && typeof auth.isAdmin === "function" && !auth.isAdmin());
  }
  if (MODULOS_ABERTOS_TODOS.indexOf(modulo) !== -1) return true;
  return !!(auth && typeof auth.hasPermission === "function" && auth.hasPermission(modulo, "read"));
}

export const NAV_ITEMS = [
  {
    titulo: "Principal",
    items: [
      { label: "Painel", href: "/dashboard", icon: "dashboard", modulo: null },
      { label: "Portal", href: "/dashboard/portal", icon: "person", modulo: "portal" },
      { label: "Comunicados", href: "/dashboard/comunicados", icon: "campaign", modulo: "comunicados" },
      { label: "Mensagens", href: "/dashboard/mensagens", icon: "forum", modulo: "mensagens" },
      { label: "As Minhas Formações", href: "/dashboard/minhas-formacoes", icon: "school", modulo: "minhas_formacoes" },
    ],
  },
  {
    titulo: "Gestão de Pessoas",
    items: [
      { label: "Colaboradores", href: "/dashboard/colaboradores", icon: "group", modulo: "colaboradores" },
      { label: "Gestão Documental", href: "/dashboard/documentos", icon: "folder_open", modulo: "documentos_colaborador" },
      { label: "Atividades", href: "/dashboard/atividades", icon: "history", modulo: "atividades" },
      { label: "Contratos", href: "/dashboard/contratos", icon: "description", modulo: "contratos" },
      { label: "Departamentos", href: "/dashboard/departamentos", icon: "apartment", modulo: "departamentos" },
      { label: "Advertências", href: "/dashboard/advertencias", icon: "warning", modulo: "advertencias" },
      { label: "Processos Disciplinares", href: "/dashboard/disciplinar", icon: "gavel", modulo: "processos_disciplinares" },
    ],
  },
  {
    titulo: "Tempo e Presença",
    items: [
      { label: "Assiduidade", href: "/dashboard/assiduidade", icon: "schedule", modulo: "assiduidade" },
      { label: "Escalas e Turnos", href: "/dashboard/escalas", icon: "work_history", modulo: "assiduidade" },
      { label: "Faltas e Atrasos", href: "/dashboard/faltas", icon: "event_busy", modulo: "faltas" },
      { label: "Banco de Horas", href: "/dashboard/banco-horas", icon: "schedule", modulo: "banco_horas" },
      { label: "Férias", href: "/dashboard/ferias", icon: "calendar_month", modulo: "ferias" },
      { label: "Pedidos", href: "/dashboard/pedidos", icon: "assignment", modulo: "pedidos" },
    ],
  },
  {
    titulo: "Desenvolvimento",
    items: [
      { label: "Avaliação", href: "/dashboard/avaliacao", icon: "star", modulo: "avaliacao" },
      { label: "Tarefas", href: "/dashboard/tarefas", icon: "task_alt", modulo: "tarefas" },
    ],
  },
  {
    // Ordem sequencial: programa -> plano -> curso -> inscricao -> avaliacao
    // -> ocorrencia. Os tres ultimos usam as abas da pagina de formacao.
    titulo: "Formação e Desenvolvimento",
    items: [
      { label: "Programa de Formação", href: "/dashboard/formacao/programas", icon: "school", modulo: "formacao" },
      { label: "Plano de Execução", href: "/dashboard/formacao/planos", icon: "assignment", modulo: "formacao" },
      { label: "Curso", href: "/dashboard/formacao", icon: "description", modulo: "formacao" },
      { label: "Inscrição", href: "/dashboard/formacao?aba=inscricoes", icon: "group", modulo: "formacao" },
      { label: "Avaliação", href: "/dashboard/formacao?aba=avaliacoes", icon: "star", modulo: "formacao" },
      { label: "Ocorrência", href: "/dashboard/formacao/ocorrencias", icon: "warning", modulo: "formacao" },
    ],
  },
  {
    titulo: "Financeiro",
    items: [
      { label: "Folha Salarial", href: "/dashboard/folha-salarial", icon: "paid", modulo: "folha_salarial" },
      { label: "Créditos", href: "/dashboard/creditos", icon: "savings", modulo: "creditos" },
    ],
  },
  {
    titulo: "Sistema",
    items: [
      { label: "Utilizadores", href: "/dashboard/utilizadores", icon: "manage_accounts", modulo: "utilizadores" },
      { label: "Relatórios", href: "/dashboard/relatorios", icon: "bar_chart", modulo: "relatorios" },
      { label: "Configurações", href: "/dashboard/configuracoes", icon: "settings", modulo: "configuracoes" },
    ],
  },
];

export const PERFIS = [
  "Administrador Geral",
  "Director Geral",
  "Director de Recursos Humanos",
  "Técnico de RH",
  "Director Pedagógico",
  "Coordenador de Formação",
  "Coordenador de Curso",
  "Formador",
  "Funcionário Administrativo",
  "Financeiro",
  "Contabilidade",
  "Auditor",
  "Colaborador",
];

export const TIPOS_CONTRATO = [
  { value: "Determinado", label: "Prazo Determinado" },
  { value: "Indeterminado", label: "Prazo Indeterminado" },
  { value: "Prestacao_Servicos", label: "Prestação de Serviços" },
  { value: "Estagio", label: "Estágio" },
  { value: "Temporario", label: "Temporário" },
];

export const ESTADOS_COLABORADOR = [
  { value: "Activo", label: "Activo" },
  { value: "Inactivo", label: "Inactivo" },
  { value: "Suspenso", label: "Suspenso" },
  { value: "Aposentado", label: "Aposentado" },
  { value: "Desligado", label: "Desligado" },
];

export const TIPOS_COLABORADOR = [
  { value: "Interno", label: "Colaborador Interno" },
  { value: "Externo", label: "Colaborador Externo" },
  { value: "Formador_Interno", label: "Formador Interno" },
  { value: "Formador_Externo", label: "Formador Externo" },
  { value: "Estagiario", label: "Estagiário" },
];

export const UNIDADES_NEGOCIO = [
  { value: "Artes Gráficas", label: "Artes Gráficas" },
  { value: "Formação Profissional", label: "Formação Profissional" },
  { value: "Soluções Digitais", label: "Soluções Digitais" },
];

export const TIPOS_LICENCA = [
  { value: "Medica", label: "Licença Médica" },
  { value: "Maternidade", label: "Licença de Maternidade" },
  { value: "Paternidade", label: "Licença de Paternidade" },
  { value: "Casamento", label: "Licença de Casamento" },
  { value: "Falecimento", label: "Licença por Falecimento" },
  { value: "Formacao", label: "Licença de Formação" },
  { value: "Sem_Vencimento", label: "Licença sem Vencimento" },
  { value: "Outra", label: "Outra" },
];

export const GENEROS = [
  { value: "M", label: "Masculino" },
  { value: "F", label: "Feminino" },
];

export const ESTADOS_CIVIS = [
  "Solteiro(a)",
  "Casado(a)",
  "Divorciado(a)",
  "Viúvo(a)",
  "União de Facto",
];
