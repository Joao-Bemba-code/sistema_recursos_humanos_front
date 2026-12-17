'use client'

import {
  AlarmClock,
  ArrowDownRight,
  Bell,
  Building2,
  Paperclip,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  MessageSquareText,
  Network,
  ShieldCheck,
  Sparkles,
  Users,
  WalletCards,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
const iconMap = {
  Users,
  CheckCircle2,
  Clock3,
  ArrowDownRight,
  CalendarDays,
  WalletCards,
  FileText,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Check,
  Bell,
  MessageSquareText,
  Network,
  LockKeyhole,
  BriefcaseBusiness,
  LayoutDashboard,
  AlarmClock,
  Building2,
  Paperclip,
}

const modules = [
  { icon: 'Users', title: 'Área do colaborador', category: 'Pessoas', text: 'Pedidos e documentos sempre à mão.' },
  { icon: 'CheckCircle2', title: 'Pedidos e aprovações', category: 'Pessoas', text: 'Acompanhe cada pedido até à decisão.' },
  { icon: 'Clock3', title: 'Assiduidade e pontualidade', category: 'Tempo', text: 'Horários e presenças mais simples.' },
  { icon: 'CalendarDays', title: 'Férias e licenças', category: 'Tempo', text: 'Saldos e calendário sem sobreposições.' },
  { icon: 'ArrowDownRight', title: 'Banco de horas', category: 'Tempo', text: 'Horas extra e compensações organizadas.' },
  { icon: 'WalletCards', title: 'Folha de salário e créditos', category: 'Documentos', text: 'Créditos, descontos e fichas salariais.' },
  { icon: 'FileText', title: 'Documentos e contratos', category: 'Documentos', text: 'Documentos e declarações num só lugar.' },
  { icon: 'Building2', title: 'Departamentos e seções', category: 'Organização', text: 'A estrutura da empresa num só sítio.' },
  { icon: 'BriefcaseBusiness', title: 'Contratos e vínculos', category: 'Pessoas', text: 'Contratos ativos e prazos sob controlo.' },
  { icon: 'GraduationCap', title: 'Formação e Desenvolvimento', category: 'Desenvolvimento', text: 'Programas, cursos e avaliação acompanhados.' },
  { icon: 'Sparkles', title: 'Avaliações de desempenho', category: 'Desenvolvimento', text: 'Acompanhe o crescimento da equipa.' },
  { icon: 'ShieldCheck', title: 'Processos disciplinares', category: 'Documentos', text: 'Ocorrências e processos bem organizados.' },
  { icon: 'Check', title: 'Tarefas e atividades', category: 'Desenvolvimento', text: 'Responsáveis, prazos e progresso claros.' },
  { icon: 'AlarmClock', title: 'Faltas e atrasos', category: 'Tempo', text: 'Ausências e justificações registadas.' },
  { icon: 'Paperclip', title: 'Ficheiros e anexos', category: 'Documentos', text: 'Anexos guardados junto de cada registo.' },
  { icon: 'Bell', title: 'Comunicações e avisos', category: 'Pessoas', text: 'Avisos para toda a equipa ou por grupos.' },
  { icon: 'MessageSquareText', title: 'Chat interno', category: 'Pessoas', text: 'Conversas de equipa num só espaço.' },
  { icon: 'CalendarDays', title: 'Escalas e feriados', category: 'Tempo', text: 'Turnos e feriados no calendário comum.' },
  { icon: 'Network', title: 'Estrutura organizacional', category: 'Organização', text: 'Departamentos, equipas e responsáveis.' },
  { icon: 'LockKeyhole', title: 'Utilizadores e perfis', category: 'Pessoas', text: 'Cada pessoa acede ao que lhe compete.' },
  { icon: 'BriefcaseBusiness', title: 'Multi-organização', category: 'Organização', text: 'Várias empresas, informação separada.' },
  { icon: 'LayoutDashboard', title: 'Relatórios e exportações', category: 'Organização', text: 'Indicadores exportáveis em Excel ou PDF.' },
]

export { modules }

const categories = ['Todos', 'Pessoas', 'Tempo', 'Documentos', 'Desenvolvimento', 'Organização']
const featuredModules = modules.slice(0, 4)

export function ModuleExplorer() {
  const [expanded, setExpanded] = useState(false)
  const [activeCategory, setActiveCategory] = useState('Todos')
  const gridRef = useRef(null)
  const matchingModules = activeCategory === 'Todos'
    ? modules
    : modules.filter((module) => module.category === activeCategory)
  const visibleModules = expanded ? matchingModules : featuredModules

  useEffect(() => {
    const grid = gridRef.current
    if (!grid || !('IntersectionObserver' in window)) return

    document.querySelector('.landing-page')?.classList.add('has-reveal-motion')
    const revealTargets = document.querySelectorAll('[data-reveal], .module-card')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.12 })

    revealTargets.forEach((target) => observer.observe(target))
    return () => observer.disconnect()
  }, [visibleModules])

  function toggleExpanded() {
    setExpanded((current) => !current)
    if (expanded) setActiveCategory('Todos')
  }

  return (
    <div className="module-explorer">
      {expanded && (
        <div className="module-filters" role="group" aria-label="Filtrar módulos por área">
          {categories.map((category) => (
            <button
              aria-pressed={activeCategory === category}
              className={`module-filter ${activeCategory === category ? 'module-filter-active' : ''}`}
              key={category}
              onClick={() => setActiveCategory(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>
      )}
      <div className="module-grid" aria-live="polite" id="module-catalog" ref={gridRef}>
        {visibleModules.map(({ icon, title, text }, index) => {
          const Icon = iconMap[icon]
          return (
            <article className="module-card" key={title} style={{ '--card-delay': `${(index % 4) * 70}ms` }}>
              <div className="module-icon"><Icon size={19}/></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          )
        })}
      </div>
      <button
        aria-controls="module-catalog"
        aria-expanded={expanded}
        className="module-expand"
        onClick={toggleExpanded}
        type="button"
      >
        {expanded ? 'Ver menos módulos' : `Explorar os ${modules.length} módulos`}
        {expanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
      </button>
    </div>
  )
}
