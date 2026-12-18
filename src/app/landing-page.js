'use client'

import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Bell,
  Check,
  CheckCircle2,
  FileText,
  Fingerprint,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  MapPin,
  Network,
  Phone,
  Clock,
  Users,
} from 'lucide-react'
import { API_URL } from '@/lib/constants'
import { ContactForm } from '@/components/landing-contact-form'
import { ModuleExplorer, modules } from '@/components/landing-module-explorer'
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

// Os planos sao carregados do painel de suporte (base de dados) pela API
// publica. A moeda e o desconto anual ficam no codigo.
const moeda = 'Kz'
const descontoAnual = 0.1

// Formata um numero com pontos: 30000 -> "30.000".
function formatKz(valor) {
  return String(valor).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ' + moeda
}

// Personas: para quem a plataforma foi pensada.
const personas = [
  { titulo: 'Direção e RH', texto: 'Visão global da equipa, indicadores atualizados e processos que não dependem de folhas de cálculo.' },
  { titulo: 'Gestores de equipa', texto: 'Pedidos, férias e assiduidade num só lugar, com decisões registadas e histórico.' },
  { titulo: 'Colaboradores', texto: 'Portal próprio para pedir, consultar documentos e acompanhar cada pedido.' },
]

// Pré-visualização reproduzida a partir do painel real (dashboard/page.js e
// TopNavBar.js): sem sidebar — o painel atual não usa o antigo Sidebar.js —
// com os rótulos, ordem e ícones Material Symbols do sistema.
const moduleSections = [
  ['person', 'Meu espaço'],
  ['groups', 'Pessoas'],
  ['schedule', 'Tempo e assiduidade'],
  ['workspace_premium', 'Desempenho e disciplina'],
  ['payments', 'Financeiro e relatórios'],
  ['settings', 'Administração'],
]

function DashboardPreview() {
  return (
    <div className="dashboard-shell" aria-label="Pré-visualização do painel de gestão SGHR">
      <div className="dashboard-topbar">
        <div className="dashboard-brand"><span>SGHR</span></div>
        <nav className="dashboard-topnav">
          <span className="top-active">Painel</span>
          <span>Portal</span>
          <span>Colaboradores</span>
          <span>Contratos</span>
          <span>Departamentos</span>
        </nav>
        <div className="dashboard-top-actions">
          <span className="material-symbols-outlined">settings</span>
          <span className="material-symbols-outlined">forum</span>
          <span className="dash-notif"><span className="material-symbols-outlined">notifications</span><i>11</i></span>
          <span className="avatar avatar-blue">G</span>
          <span className="material-symbols-outlined chevron">expand_more</span>
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-main">
          <div className="dash-hero">
            <span className="overline">PAINEL DE GESTÃO</span>
            <h3>Bom dia, Gestor.</h3>
            <p>9 colaboradores registados no sistema.</p>
          </div>
          <div className="dash-shortcuts">
            <span><span className="material-symbols-outlined">assignment</span> Os Meus Pedidos</span>
            <span className="shortcut-primary"><span className="material-symbols-outlined">add_circle</span> Admitir Colaborador</span>
            <span><span className="material-symbols-outlined">description</span> Relatórios</span>
            <span><span className="material-symbols-outlined">calendar_today</span> Planeamento de Férias</span>
          </div>
          <div className="dash-section-head"><strong>Indicadores</strong><small>Atualizado agora</small></div>
          <div className="dash-stats">
            <div className="dash-stat"><span className="dash-stat-icon blue"><span className="material-symbols-outlined">groups_3</span></span><small>Total de Colaboradores</small><strong>9</strong><em className="stat-up">ATIVO</em></div>
            <div className="dash-stat"><span className="dash-stat-icon green"><span className="material-symbols-outlined">rule</span></span><small>Contratos Ativos</small><strong>9</strong><em>ATIVOS</em></div>
            <div className="dash-stat"><span className="dash-stat-icon purple"><span className="material-symbols-outlined">corporate_fare</span></span><small>Departamentos</small><strong>4</strong><em>ATIVOS</em></div>
            <div className="dash-stat"><span className="dash-stat-icon orange"><span className="material-symbols-outlined">beach_access</span></span><small>Férias Pendentes</small><strong>0</strong><em className="stat-warn">PENDENTES</em></div>
          </div>
          <div className="dash-lower">
            <div className="dash-panel"><div className="panel-title"><strong>Distribuição por Departamento</strong><small>Composição atual da equipa</small></div>
              <div className="dept-row"><span>Financeiro</span><b>25%</b></div><div className="dept-bar"><i style={{ width: '25%' }}/></div>
              <div className="dept-row"><span>Recursos Humanos</span><b>25%</b></div><div className="dept-bar dept-bar-2"><i style={{ width: '25%' }}/></div>
              <div className="dept-row"><span>Segurança</span><b>25%</b></div><div className="dept-bar dept-bar-3"><i style={{ width: '25%' }}/></div>
              <div className="dept-row"><span>Tecnologia de Informação</span><b>25%</b></div><div className="dept-bar dept-bar-4"><i style={{ width: '25%' }}/></div>
            </div>
            <div className="dash-panel"><div className="panel-title"><strong>Tipos de Contrato</strong><small>Distribuição por vínculo</small></div>
              <div className="contract-row"><i className="cdot blue"/><span>Efetivo</span><b>100%</b></div>
            </div>
          </div>
          <div className="dash-module-head"><div><strong>Módulos</strong><small>Acesso rápido organizado por área.</small></div><span>{modules.length} Módulos</span></div>
          <div className="dash-module-grid">
            {moduleSections.map(([icon, titulo]) => (
              <div className="dash-module-card" key={titulo}>
                <span className="material-symbols-outlined">{icon}</span>
                <span>{titulo}</span>
                <span className="material-symbols-outlined chevron">chevron_right</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  const [anual, setAnual] = useState(false)
  const [planosLanding, setPlanosLanding] = useState(null)

  // Os planos vem do painel de suporte (base de dados), sem lista fixa no
  // codigo. Se a API falhar, a pagina mostra uma mensagem de erro.
  useEffect(() => {
    var ativo = true
    function pedir(url) {
      return fetch(url, { cache: 'no-store' }).then(function (r) {
        return r.ok ? r.json() : null
      })
    }
    // 1.o tenta a API direta; se falhar, usa o proxy do proprio site (/api/publico).
    pedir(API_URL + '/api/publico/planos')
      .then(function (data) {
        if (data && Array.isArray(data.dados) && data.dados.length > 0) return data
        return pedir('/api/publico/planos')
      })
      .catch(function () { return pedir('/api/publico/planos') })
      .then(function (data) {
        if (!ativo) return
        var dados = data && Array.isArray(data.dados) ? data.dados : []
        var lista = dados.map(function (p) {
          return {
            name: p.nome,
            preco: Number(p.preco_mensal) || 0,
            eyebrow: p.subtitulo || '',
            text: p.descricao || '',
            features: Array.isArray(p.funcionalidades) ? p.funcionalidades : [],
            popular: !!p.destaque,
          }
        })
        setPlanosLanding(lista)
      })
      .catch(function () { if (ativo) setPlanosLanding([]) })
    return function () { ativo = false }
  }, [])

  return (
    <div className="landing-page">
      <a className="skip-link" href="#inicio">Saltar para o conteúdo</a>
      <main>
        <SiteHeader />

        <section className="hero section-wrap" id="inicio">
          <div className="hero-copy" data-reveal="left">
            <h1>A gestão de pessoas da sua organização, <span>com mais clareza.</span></h1>
            <p className="hero-lede">Pedidos, férias, assiduidade e documentos num só lugar — sem folhas de cálculo, sem perdas de tempo, sem confusão.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#contacto">Pedir demonstração <ArrowRight size={17}/></a>
              <a className="button button-secondary" href="#modulos">Explorar módulos</a>
            </div>
            <div className="hero-proof">
              <span><CheckCircle2 size={15}/> Informação centralizada</span>
              <span><CheckCircle2 size={15}/> Acesso por perfil</span>
              <span><CheckCircle2 size={15}/> Sem folhas de cálculo</span>
            </div>
          </div>
          <div className="hero-visual" data-reveal="right" data-reveal-delay="1">
            <div className="visual-caption">
              <span className="section-kicker">VISÃO GERAL DO SISTEMA</span>
              <strong>O seu RH, numa só vista</strong>
            </div>
            <DashboardPreview/>
          </div>
        </section>

        <section className="problem-section section-wrap" id="beneficios">
          <div className="problem-intro" data-reveal="left">
            <span className="section-kicker">A REALIDADE DE MUITAS EQUIPAS</span>
            <h2>Ainda gere o RH entre folhas de cálculo, e-mails e mensagens?</h2>
            <p>Quando a informação está espalhada, até as tarefas simples ocupam demasiado tempo.</p>
            <a href="#contacto" className="text-link">Há uma forma mais simples <ArrowRight size={15}/></a>
          </div>
          <div className="pain-list" data-reveal="right" data-reveal-delay="1">
            <div><span className="pain-symbol">✕</span><p><strong>Pedidos que se perdem</strong><small>Sem saber quem pediu o quê — ou em que ponto está.</small></p></div>
            <div><span className="pain-symbol">✕</span><p><strong>Férias difíceis de coordenar</strong><small>Conflitos de datas e saldos espalhados por vários ficheiros.</small></p></div>
            <div><span className="pain-symbol">✕</span><p><strong>Assiduidade sem visibilidade</strong><small>Registos manuais sujeitos a atrasos e enganos.</small></p></div>
            <div><span className="pain-symbol">✕</span><p><strong>Documentos em todo o lado</strong><small>Contratos e declarações difíceis de encontrar quando fazem falta.</small></p></div>
            <div><span className="pain-symbol">✕</span><p><strong>Tempo gasto em tarefas repetidas</strong><small>O RH ocupado a responder ao que podia estar sempre acessível.</small></p></div>
          </div>
        </section>

        <section className="solution-section">
          <div className="section-wrap solution-inner">
            <div className="solution-mark"><LayoutDashboard size={26}/><span>SGHR</span></div>
            <div className="solution-copy" data-reveal="left">
              <span className="section-kicker">UMA PLATAFORMA, TODA A EQUIPA</span>
              <h2>Um só sistema.<br/><span>Toda a equipa alinhada.</span></h2>
              <p>O SGHR reúne as rotinas de recursos humanos num espaço organizado. Os gestores ganham visibilidade para decidir; os colaboradores sabem onde consultar informação e acompanhar cada pedido.</p>
              <a href="#como-funciona" className="button button-light">Perceber como funciona <ArrowRight size={16}/></a>
            </div>
            <div className="solution-benefits" data-reveal="right" data-reveal-delay="1">
              <div><span>01</span><p><strong>Informação centralizada</strong><small>Menos procura, mais contexto.</small></p></div>
              <div><span>02</span><p><strong>Processos acompanhados</strong><small>Cada pedido tem estado e histórico.</small></p></div>
              <div><span>03</span><p><strong>Autonomia no dia a dia</strong><small>Mais clareza para toda a equipa.</small></p></div>
            </div>
          </div>
        </section>

        <section className="modules-section section-wrap" id="modulos">
          <div className="section-heading" data-reveal="up">
            <div><span className="section-kicker">MÓDULOS</span><h2>O essencial do RH.<br/><span>Num só lugar.</span></h2></div>
            <p>Ferramentas simples para as rotinas que mais importam.</p>
          </div>
          <ModuleExplorer/>
        </section>

        <section className="benefits-section">
          <div className="section-wrap">
            <div className="benefits-heading" data-reveal="up">
              <span className="section-kicker">POR QUE ESCOLHER O SGHR?</span>
              <h2>Menos fricção para o RH.<br/><span>Mais clareza para todos.</span></h2>
              <p>Uma experiência prática para quem gere pessoas e para quem faz parte da equipa.</p>
            </div>
            <div className="benefit-grid">{benefits.map(({ icon: Icon, title, text }) => (
              <article className="benefit-item" data-reveal="up" key={title}>
                <div className="benefit-icon"><Icon size={20}/></div>
                <div><h3>{title}</h3><p>{text}</p></div>
              </article>
            ))}</div>
            <div className="metrics-strip" data-reveal="up">
              <div><strong>{modules.length}</strong><span>módulos para a sua equipa</span></div>
              <div><strong>1 só</strong><span>sistema para as rotinas de RH</span></div>
              <div><strong>24/7</strong><span>acesso à informação da equipa</span></div>
              <p>Informação consistente para apoiar decisões em toda a organização.</p>
            </div>
          </div>
        </section>

        <section className="personas-section section-wrap" id="para-quem">
          <div className="personas-heading" data-reveal="up">
            <span className="section-kicker">PARA QUEM É</span>
            <h2>Pensado para quem gere pessoas.<br/><span>E para quem faz parte da equipa.</span></h2>
          </div>
          <div className="persona-grid">
            {personas.map((persona, i) => (
              <article className="persona-card" data-reveal="up" data-reveal-delay={i === 0 ? undefined : String(i)} key={persona.titulo}>
                <span className="persona-number">{'0' + (i + 1)}</span>
                <h3>{persona.titulo}</h3>
                <p>{persona.texto}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="steps-section section-wrap" id="como-funciona">
          <div className="steps-heading" data-reveal="up">
            <span className="section-kicker">COMO FUNCIONA</span>
            <h2>Comece em três passos.</h2>
            <p>Uma implementação acompanhada, ao ritmo da sua organização.</p>
          </div>
          <div className="steps-list">
            <article data-reveal="up"><div className="step-number">01</div><div className="step-line"/><div className="step-copy"><h3>Configure a organização</h3><p>Defina a empresa e escolha os módulos essenciais.</p></div></article>
            <article data-reveal="up" data-reveal-delay="1"><div className="step-number">02</div><div className="step-line"/><div className="step-copy"><h3>Adicione a equipa</h3><p>Convide colaboradores e atribua os acessos certos.</p></div></article>
            <article data-reveal="up" data-reveal-delay="2"><div className="step-number">03</div><div className="step-copy"><h3>Gira o dia a dia</h3><p>Acompanhe pedidos, assiduidade e documentos.</p></div></article>
          </div>
        </section>

        <section className="plans-section" id="planos">
          <div className="section-wrap">
            <div className="plans-heading" data-reveal="up">
              <span className="section-kicker">PLANOS PARA CADA FASE</span>
              <h2>Uma solução para<br/>cada fase da sua equipa.</h2>
              <p>Escolha o plano que se ajusta à sua organização. Pague ao ano e beneficie de {Math.round(descontoAnual * 100)}% de desconto.</p>
            </div>
            <div className="plan-toggle" role="group" aria-label="Periodicidade de pagamento">
              <button type="button" className={anual ? '' : 'active'} aria-pressed={!anual} onClick={() => setAnual(false)}>Mês</button>
              <button type="button" className={anual ? 'active' : ''} aria-pressed={anual} onClick={() => setAnual(true)}>Ano <span>-{Math.round(descontoAnual * 100)}%</span></button>
            </div>
            {planosLanding === null ? (
              <p className="plans-status">A carregar planos...</p>
            ) : planosLanding.length === 0 ? (
              <p className="plans-status">Não foi possível carregar os planos agora. Fale com a equipa para conhecer os planos disponíveis.</p>
            ) : (
              <div className="plan-grid">{planosLanding.map((plan) => (
                <article className={`plan-card ${plan.popular ? 'plan-featured' : ''}`} key={plan.name}>
                  {plan.popular && <span className="plan-ribbon">MAIS ABRANGENTE</span>}
                  <span className="plan-eyebrow">{plan.eyebrow}</span>
                  <h3>{plan.name}</h3>
                  <p className="plan-description">{plan.text}</p>
                  <div className="plan-price">
                    {plan.preco ? (
                      <>
                        <strong>{formatKz(anual ? Math.round(plan.preco * 12 * (1 - descontoAnual)) : plan.preco)}<small>/{anual ? 'ano' : 'mês'}</small></strong>
                        <span className="plan-annual">
                          {anual
                            ? `Poupa ${formatKz(Math.round(plan.preco * 12 * descontoAnual))} por ano`
                            : `Pague ao ano e poupe ${Math.round(descontoAnual * 100)}%`}
                        </span>
                      </>
                    ) : (
                      <strong>Proposta à medida</strong>
                    )}
                  </div>
                  <div className="plan-divider"/>
                  <span className="plan-includes">O que inclui</span>
                  <ul>{(plan.features || []).map((feature) => <li key={feature}><Check size={15}/>{feature}</li>)}</ul>
                  <a className={`button ${plan.popular ? 'button-primary' : 'button-secondary'} plan-button`} href="#contacto">Falar com a equipa <ArrowRight size={15}/></a>
                </article>
              ))}</div>
            )}
          </div>
        </section>

        <section className="faq-section section-wrap">
          <div className="faq-intro" data-reveal="left">
            <span className="section-kicker">PERGUNTAS FREQUENTES</span>
            <h2>Antes de avançar, esclareça as suas dúvidas.</h2>
            <p>Não encontrou a resposta? A nossa equipa está disponível para ajudar.</p>
            <a href="#contacto" className="text-link">Fale connosco <ArrowRight size={15}/></a>
          </div>
          <div className="faq-list">{faqs.map((faq, i) => (
            <details className="faq-item" data-reveal="up" key={faq.q} open={i === 0}>
              <summary>{faq.q}<span className="faq-toggle"/></summary>
              <p>{faq.a}</p>
            </details>
          ))}</div>
        </section>

        <section className="contact-section" id="contacto">
          <div className="section-wrap contact-inner">
            <div className="contact-copy" data-reveal="left">
              <span className="section-kicker">CONTACTE A NOSSA EQUIPA</span>
              <h2>Vamos falar sobre a sua organização?</h2>
              <p>Conte-nos um pouco sobre a sua empresa. A nossa equipa entrará em contacto para perceber o que precisa e apresentar uma demonstração relevante.</p>
              <div className="contact-points"><span><CheckCircle2 size={16}/> Sem compromisso</span><span><CheckCircle2 size={16}/> Uma conversa à medida</span></div>
              <ul className="contact-details">
                <li><Mail size={17}/><div><small>E-mail</small><a href="mailto:comercial@kamatambu.com">comercial@kamatambu.com</a></div></li>
                <li><Phone size={17}/><div><small>Telefone</small><a href="tel:+244936192668">+244 936 192 668</a></div></li>
                <li><MapPin size={17}/><div><small>Escritório</small><span>Luanda, Angola</span></div></li>
                <li><Clock size={17}/><div><small>Horário</small><span>Segunda a sexta, 8h às 17h</span></div></li>
              </ul>
              <div className="contact-note"><div className="note-avatar">SG</div><p><strong>Equipa SGHR</strong><small>Respondemos com atenção e contexto.</small></p></div>
            </div>
            <div className="contact-form-wrap" data-reveal="right" data-reveal-delay="1"><ContactForm/></div>
          </div>
        </section>

        <footer className="site-footer">
          <div className="section-wrap footer-main">
            <a className="brand footer-brand" href="#inicio"><span className="brand-mark">s</span><span className="brand-text"><strong>SGHR</strong><small>Sistema de Gestão de Recursos Humanos</small></span></a>
            <div className="footer-info">
              <p>Sistema de Gestão de Recursos Humanos.<br/>Uma plataforma para toda a organização.</p>
              <div className="footer-contact">
                <a href="mailto:comercial@kamatambu.com"><Mail size={13}/>comercial@kamatambu.com</a>
                <a href="tel:+244936192668"><Phone size={13}/>+244 936 192 668</a>
                <span><MapPin size={13}/>Luanda, Angola</span>
              </div>
            </div>
            <div className="footer-links">
              <a href="#modulos">Módulos</a><a href="#beneficios">Benefícios</a><a href="#como-funciona">Como funciona</a><a href="#planos">Planos</a><a href="#contacto">Contacto</a>
            </div>
            <a href="#contacto" className="footer-cta">Pedir demonstração <ArrowRight size={15}/></a>
          </div>
          <div className="section-wrap footer-bottom">
            <span>© 2026 SGHR. Todos os direitos reservados.</span>
            <span className="footer-legal"><a href="/privacidade">Privacidade</a><a href="/termos">Termos de uso</a></span>
            <a href="#inicio">Voltar ao início <ArrowUp size={13}/></a>
          </div>
        </footer>
      </main>
      <a
        className="whatsapp-float"
        href="https://wa.me/244936192668?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20SGHR."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar com a equipa SGHR no WhatsApp"
      >
        <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16.04 3C8.87 3 3.04 8.82 3.04 16c0 2.3.6 4.45 1.65 6.32L3 29l6.87-1.8A12.9 12.9 0 0 0 16.04 29C23.2 29 29 23.18 29 16S23.2 3 16.04 3Zm0 23.65c-2.05 0-3.96-.6-5.57-1.63l-.4-.24-4.08 1.07 1.09-3.98-.26-.41A10.58 10.58 0 0 1 5.4 16c0-5.87 4.77-10.64 10.64-10.64 5.86 0 10.62 4.77 10.62 10.64 0 5.87-4.76 10.65-10.62 10.65Zm5.84-7.97c-.32-.16-1.9-.94-2.2-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.18-.32-.02-.49.14-.65.14-.15.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.66s1.14 3.08 1.3 3.3c.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.9-.78 2.17-1.53.27-.75.27-1.39.19-1.53-.08-.13-.29-.21-.61-.37Z"/></svg>
      </a>
    </div>
  )
}
