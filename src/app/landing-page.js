'use client'

import { useState } from 'react'

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  Fingerprint,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  MessageSquareText,
  Network,
  ShieldCheck,
  Sparkles,
  Users,
  WalletCards,
  X,
} from 'lucide-react'
import { ContactForm } from '@/components/landing-contact-form'
import { ModuleExplorer } from '@/components/landing-module-explorer'
import { SiteHeader } from '@/components/landing-site-header'
import './landing.css'

const benefits = [
  { icon: LayoutDashboard, title: 'Tudo no mesmo lugar', text: 'Menos folhas de cálculo, e-mails perdidos e informação duplicada.' },
  { icon: Users, title: 'Mais autonomia para a equipa', text: 'Cada colaborador acompanha os seus pedidos e documentos no portal.' },
  { icon: CheckCircle2, title: 'Decisões com contexto', text: 'Aprovações com parecer e motivo registado, visíveis para quem pediu.' },
  { icon: Fingerprint, title: 'Menos trabalho manual', text: 'Registos biométricos podem alimentar a assiduidade e reduzir erros de introdução.' },
  { icon: LockKeyhole, title: 'Informação bem protegida', text: 'Acessos definidos por perfil e organização, adequados à função de cada pessoa.' },
  { icon: FileText, title: 'Documentos prontos', text: 'Gere cartas, fichas e declarações em PDF, sem começar do zero.' },
  { icon: Bell, title: 'Toda a gente informada', text: 'Avisos e notificações ajudam a equipa a não perder novidades ou prazos.' },
  { icon: Network, title: 'Acompanha o crescimento', text: 'Uma estrutura preparada para várias equipas, departamentos e organizações.' },
]

const faqs = [
  { q: 'Preciso de instalar algum programa?', a: 'Não. O SGHR é acedido através do navegador, para que gestores e colaboradores possam consultar a informação onde estiverem.' },
  { q: 'Posso gerir várias empresas?', a: 'Sim. A opção multi-organização permite gerir várias empresas na mesma plataforma, com a informação de cada uma separada.' },
  { q: 'Os colaboradores conseguem ver os dados uns dos outros?', a: 'Os acessos são definidos por perfil. Cada pessoa vê a informação necessária à sua função, respeitando as permissões atribuídas.' },
  { q: 'Funciona com relógio biométrico?', a: 'O SGHR pode integrar dados de relógios biométricos compatíveis. A equipa ajuda a confirmar a compatibilidade do equipamento.' },
  { q: 'Os documentos são gerados automaticamente?', a: 'Pode gerar cartas, declarações e outros documentos a partir de modelos, prontos para rever e exportar em PDF.' },
  { q: 'Como começo?', a: 'Peça uma demonstração. A nossa equipa conhece a sua realidade, apresenta os módulos relevantes e ajuda a definir os próximos passos.' },
]

const plans = [
  { name: 'Essencial', eyebrow: 'Para equipas pequenas', text: 'Organize o essencial e dê à equipa uma forma mais simples de tratar dos pedidos.', features: ['Área do colaborador', 'Pedidos e aprovações', 'Férias e documentos', 'Relatórios essenciais'] },
  { name: 'Profissional', eyebrow: 'Para equipas em crescimento', text: 'Mais controlo sobre as rotinas de RH, com os módulos reunidos numa experiência completa.', features: ['Todos os módulos', 'Assiduidade e banco de horas', 'Formação e desempenho', 'Acompanhamento e suporte'], popular: true },
  { name: 'Empresa', eyebrow: 'Para operações complexas', text: 'Uma solução ajustada a várias organizações, equipas e necessidades de integração.', features: ['Várias organizações', 'Integração biométrica', 'Configuração acompanhada', 'Acompanhamento dedicado'] },
]

function DashboardPreview() {
  return (
    <div className="dashboard-shell" aria-label="Pré-visualização do painel de gestão SGHR">
      <div className="dashboard-topbar">
        <div className="dashboard-brand"><span className="brand-mark small">s</span><span>SGHR</span></div>
        <div className="dashboard-search">Pesquisar colaboradores, pedidos...</div>
        <div className="dashboard-top-actions"><Bell size={17} /><span className="avatar avatar-blue">AM</span></div>
      </div>
      <div className="dashboard-content">
        <aside className="dashboard-sidebar">
          <span className="side-active"><LayoutDashboard size={15} /> Visão geral</span>
          <span><Users size={15} /> Colaboradores</span><span><CalendarDays size={15} /> Férias</span><span><CheckCircle2 size={15} /> Pedidos</span><span><Clock3 size={15} /> Assiduidade</span><span><FileText size={15} /> Documentos</span>
          <div className="sidebar-org"><span className="org-dot" /> Organização activa</div>
        </aside>
        <div className="dashboard-main">
          <div className="dashboard-heading"><div><span className="overline">QUARTA-FEIRA, 16 DE DEZEMBRO</span><h3>Bom dia, Ana</h3><p>Veja o que precisa da sua atenção.</p></div><button className="mini-action" type="button">+ Novo pedido</button></div>
          <div className="dash-stats">
            <div className="dash-stat"><span>Colaboradores</span><strong>148</strong><small><span className="stat-up">↗ 6 este mês</span></small><div className="sparkline spark-blue"><i/><i/><i/><i/><i/><i/><i/></div></div>
            <div className="dash-stat"><span>Pedidos pendentes</span><strong>12</strong><small><span className="stat-warn">● Requer atenção</span></small><div className="sparkline spark-green"><i/><i/><i/><i/><i/><i/><i/></div></div>
            <div className="dash-stat"><span>Hoje na equipa</span><strong>96<span className="stat-total"> / 148</span></strong><small>Presentes hoje</small><div className="progress-line"><span /></div></div>
          </div>
          <div className="dash-lower">
            <div className="dash-panel requests-panel"><div className="panel-title"><strong>Pedidos recentes</strong><a href="#modulos">Ver todos <ArrowUpRight size={13}/></a></div>
              <div className="request-row"><span className="avatar avatar-peach">JM</span><div className="request-person"><strong>João Martins</strong><small>Férias · 22–26 Dez</small></div><span className="status-pill status-pending">Pendente</span></div>
              <div className="request-row"><span className="avatar avatar-lilac">SC</span><div className="request-person"><strong>Sofia Costa</strong><small>Declaração · Hoje</small></div><span className="status-pill status-review">Em análise</span></div>
              <div className="request-row"><span className="avatar avatar-mint">RF</span><div className="request-person"><strong>Rui Ferreira</strong><small>Dispensa · 18 Dez</small></div><span className="status-pill status-approved">Aprovado</span></div>
            </div>
            <div className="dash-panel calendar-panel"><div className="panel-title"><strong>Ausências esta semana</strong><CalendarDays size={15}/></div><div className="calendar-month">Dezembro <span>2026</span></div><div className="calendar-grid"><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span><span>D</span>{['14','15','16','17','18','19','20'].map((d, i) => <b key={d} className={i === 2 || i === 4 ? 'calendar-mark' : ''}>{d}</b>)}</div><div className="calendar-note"><i /> 3 colaboradores de férias</div></div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  const [tema, setTema] = useState('dark')

  return (
    <div className="landing-page" data-theme={tema}>
    <main>
      <SiteHeader tema={tema} onAlternarTema={() => setTema(tema === 'dark' ? 'light' : 'dark')} />
      <section className="hero section-wrap" id="inicio">
        <div className="hero-copy" data-reveal="left"><h1>A gestão de pessoas da sua empresa, <span>finalmente simples.</span></h1><p className="hero-lede">Pedidos, férias, assiduidade e documentos num só lugar — sem folhas de cálculo, sem perdas de tempo, sem confusão.</p><div className="hero-actions"><a className="button button-primary" href="#contacto">Pedir demonstração <ArrowRight size={17}/></a><a className="button button-secondary" href="#modulos">Explorar módulos</a></div><div className="hero-proof"><div className="proof-avatars"><span>JM</span><span>AC</span><span>RF</span><span>+</span></div><p><strong>Mais clareza para todos.</strong><br/>Do primeiro pedido ao relatório final.</p></div></div>
        <div className="hero-visual" data-reveal="right" data-reveal-delay="1"><div className="visual-orbit orbit-one"/><div className="visual-orbit orbit-two"/><div className="visual-label"><span className="pulse-dot"/> O seu RH, numa só vista</div><DashboardPreview/><div className="floating-note"><span className="note-check"><Check size={14}/></span><div><strong>Pedido aprovado</strong><small>Férias · João Martins</small></div><span className="note-time">agora</span></div><div className="floating-count"><div className="count-icon"><Users size={17}/></div><div><strong>148</strong><small>colaboradores</small></div><span className="count-trend">↗</span></div></div>
        <div className="hero-bottom" data-reveal="up" data-reveal-delay="2"><span>MENOS TAREFAS REPETITIVAS</span><i/><span>MAIS VISIBILIDADE</span><i/><span>UMA EQUIPA ALINHADA</span></div>
      </section>

      <section className="problem-section section-wrap" id="beneficios"><div className="problem-intro" data-reveal="left"><span className="section-kicker">A REALIDADE DE MUITAS EQUIPAS</span><h2>Ainda gere o RH entre folhas de cálculo, e-mails e mensagens?</h2><p>Quando a informação está espalhada, até as tarefas simples ocupam demasiado tempo.</p><a href="#contacto" className="text-link">Há uma forma mais simples <ArrowRight size={15}/></a></div><div className="pain-list" data-reveal="right" data-reveal-delay="1"><div><span className="pain-symbol"><X size={15}/></span><p><strong>Pedidos que se perdem</strong><small>Sem saber quem pediu o quê — ou em que ponto está.</small></p></div><div><span className="pain-symbol"><X size={15}/></span><p><strong>Férias difíceis de coordenar</strong><small>Conflitos de datas e saldos espalhados por vários ficheiros.</small></p></div><div><span className="pain-symbol"><X size={15}/></span><p><strong>Assiduidade sem visibilidade</strong><small>Registos manuais sujeitos a atrasos e enganos.</small></p></div><div><span className="pain-symbol"><X size={15}/></span><p><strong>Documentos em todo o lado</strong><small>Contratos e declarações difíceis de encontrar quando fazem falta.</small></p></div><div><span className="pain-symbol"><X size={15}/></span><p><strong>Tempo gasto em tarefas repetidas</strong><small>O RH ocupado a responder ao que podia estar sempre acessível.</small></p></div></div></section>

      <section className="solution-section"><div className="section-wrap solution-inner"><div className="solution-mark"><LayoutDashboard size={26}/><span>SGHR</span></div><div className="solution-copy" data-reveal="left"><span className="section-kicker">UMA NOVA FORMA DE TRABALHAR</span><h2>Um só sistema.<br/><span>Toda a equipa alinhada.</span></h2><p>O SGHR reúne as rotinas de recursos humanos num espaço organizado. Os gestores ganham visibilidade para decidir; os colaboradores sabem onde consultar informação e acompanhar cada pedido.</p><a href="#como-funciona" className="button button-light">Perceber como funciona <ArrowRight size={16}/></a></div><div className="solution-benefits" data-reveal="right" data-reveal-delay="1"><div><span>01</span><p><strong>Informação centralizada</strong><small>Menos procura, mais contexto.</small></p></div><div><span>02</span><p><strong>Processos acompanhados</strong><small>Cada pedido tem estado e histórico.</small></p></div><div><span>03</span><p><strong>Autonomia no dia a dia</strong><small>Mais clareza para toda a equipa.</small></p></div></div></div></section>

      <section className="modules-section section-wrap" id="modulos"><div className="section-heading" data-reveal="up"><div><span className="section-kicker">MÓDULOS</span><h2>O essencial do RH.<br/><span>Num só lugar.</span></h2></div><p>Ferramentas simples para as rotinas que mais importam.</p></div><ModuleExplorer/></section>

      <section className="benefits-section"><div className="section-wrap"><div className="benefits-heading" data-reveal="up"><span className="section-kicker">POR QUE ESCOLHER O SGHR?</span><h2>Menos fricção para o RH.<br/><span>Mais clareza para todos.</span></h2><p>Uma experiência prática para quem gere pessoas e para quem faz parte da equipa.</p></div><div className="benefit-grid">{benefits.map(({ icon: Icon, title, text }) => <article className="benefit-item" data-reveal="up" key={title}><div className="benefit-icon"><Icon size={20}/></div><div><h3>{title}</h3><p>{text}</p></div></article>)}</div><div className="metrics-strip" data-reveal="up"><div><strong>+ de 15</strong><span>módulos para a sua equipa</span></div><div><strong>1 só</strong><span>sistema para as rotinas de RH</span></div><div><strong>24/7</strong><span>acesso à informação da equipa</span></div><p>Feito para apoiar decisões mais claras — sem promessas fora da realidade.</p></div></div></section>

      <section className="steps-section section-wrap" id="como-funciona"><div className="steps-heading" data-reveal="up"><span className="section-kicker">COMO FUNCIONA</span><h2>Comece em três passos.</h2><p>Uma implementação acompanhada, ao ritmo da sua empresa.</p></div><div className="steps-list"><article data-reveal="up"><div className="step-number">01</div><div className="step-line"/><div className="step-copy"><h3>Configure a organização</h3><p>Defina a empresa e escolha os módulos essenciais.</p></div></article><article data-reveal="up" data-reveal-delay="1"><div className="step-number">02</div><div className="step-line"/><div className="step-copy"><h3>Adicione a equipa</h3><p>Convide colaboradores e atribua os acessos certos.</p></div></article><article data-reveal="up" data-reveal-delay="2"><div className="step-number">03</div><div className="step-copy"><h3>Gira o dia a dia</h3><p>Acompanhe pedidos, assiduidade e documentos.</p></div></article></div></section>

      <section className="plans-section" id="planos"><div className="section-wrap"><div className="plans-heading" data-reveal="up"><span className="section-kicker">PLANOS PARA CADA FASE</span><h2>Uma solução à medida<br/>da sua organização.</h2><p>Sem preços escondidos. Vamos perceber o que a sua equipa precisa antes de apresentar uma proposta.</p></div><div className="plan-grid">{plans.map((plan) => <article className={`plan-card ${plan.popular ? 'plan-featured' : ''}`} data-reveal="up" key={plan.name}>{plan.popular && <span className="plan-ribbon">MAIS ESCOLHIDO</span>}<span className="plan-eyebrow">{plan.eyebrow}</span><h3>{plan.name}</h3><p className="plan-description">{plan.text}</p><div className="plan-price">Preço <strong>sob consulta</strong></div><div className="plan-divider"/><span className="plan-includes">O que pode incluir</span><ul>{plan.features.map((feature) => <li key={feature}><Check size={15}/>{feature}</li>)}</ul><a className={`button ${plan.popular ? 'button-primary' : 'button-secondary'} plan-button`} href="#contacto">Falar com a equipa <ArrowRight size={15}/></a></article>)}</div></div></section>

      <section className="faq-section section-wrap"><div className="faq-intro" data-reveal="left"><span className="section-kicker">PERGUNTAS FREQUENTES</span><h2>Antes de avançar, esclareça as suas dúvidas.</h2><p>Não encontrou a resposta? A nossa equipa está disponível para ajudar.</p><a href="#contacto" className="text-link">Fale connosco <ArrowRight size={15}/></a></div><div className="faq-list">{faqs.map((faq, i) => <details className="faq-item" data-reveal="up" key={faq.q} open={i === 0}><summary>{faq.q}<span className="faq-toggle"/></summary><p>{faq.a}</p></details>)}</div></section>

      <section className="contact-section" id="contacto"><div className="section-wrap contact-inner"><div className="contact-copy" data-reveal="left"><span className="section-kicker">VAMOS CONVERSAR?</span><h2>Pronto para simplificar a gestão de pessoas?</h2><p>Conte-nos um pouco sobre a sua empresa. A nossa equipa entrará em contacto para perceber o que precisa e apresentar uma demonstração relevante.</p><div className="contact-points"><span><CheckCircle2 size={16}/> Sem compromisso</span><span><CheckCircle2 size={16}/> Uma conversa à medida</span></div><div className="contact-note"><div className="note-avatar">SG</div><p><strong>Uma equipa disponível para si</strong><small>Respondemos com atenção, sem respostas automáticas.</small></p></div></div><div className="contact-form-wrap" data-reveal="right" data-reveal-delay="1"><ContactForm/></div></div></section>

      <footer className="site-footer"><div className="section-wrap footer-main"><a className="brand footer-brand" href="#inicio"><span className="brand-mark">s</span><span>SGHR</span></a><p>Gestão de pessoas, com mais clareza.<br/>Uma equipa mais informada começa aqui.</p><div className="footer-links"><a href="#modulos">Módulos</a><a href="#beneficios">Benefícios</a><a href="#como-funciona">Como funciona</a><a href="#planos">Planos</a><a href="#contacto">Contacto</a></div><a href="#contacto" className="footer-cta">Pedir demonstração <ArrowRight size={15}/></a></div><div className="section-wrap footer-bottom"><span>© 2026 SGHR. Todos os direitos reservados.</span><span>Feito para simplificar o trabalho das pessoas.</span><a href="#inicio">Voltar ao início ↑</a></div></footer>
    </main>
    </div>
  )
}
