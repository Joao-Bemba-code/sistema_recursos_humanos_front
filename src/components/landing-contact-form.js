'use client'

import { ArrowRight, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import api from '@/lib/api'

export function ContactForm() {
  const router = useRouter()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return

    const dados = new FormData(form)
    setErro('')
    setEnviando(true)
    try {
      await api.post('/api/publico/demonstracao', {
        nome: dados.get('name'),
        empresa: dados.get('company'),
        email: dados.get('email'),
        telefone: dados.get('phone') || '',
        mensagem: dados.get('message'),
        consentimento: dados.get('consent') === 'on',
        origem: 'landing',
      })
      // Evento simples para medicao de conversoes (GTM/GA, se existirem).
      if (typeof window !== 'undefined') {
        window.dataLayer = window.dataLayer || []
        window.dataLayer.push({ event: 'pedido_demonstracao' })
      }
      router.push('/obrigado')
    } catch (e) {
      setErro(mensagemErro(e))
      setEnviando(false)
    }
  }

  // Traduz erros tecnicos em mensagens uteis para quem preenche o formulario.
  // Nunca mostrar "Rota nao encontrada" ou "Failed to fetch" ao utilizador.
  function mensagemErro(e) {
    const texto = String((e && e.message) || '').toLowerCase()
    if (texto.includes('rota não encontrada') || texto.includes('rota nao encontrada') || texto.includes('404')) {
      return 'O serviço de pedidos está temporariamente indisponível. Tente novamente dentro de minutos ou envie-nos um e-mail para comercial@kamatambu.com.'
    }
    if (texto.includes('conexão') || texto.includes('conexao') || texto.includes('fetch')) {
      return 'Não foi possível ligar ao servidor. Verifique a sua ligação à internet e tente novamente.'
    }
    if (texto.includes('demasiados pedidos') || texto.includes('429')) {
      return 'Enviou vários pedidos recentemente. Aguarde alguns minutos antes de tentar de novo.'
    }
    return (e && e.message) || 'Não foi possível enviar o pedido. Tente novamente.'
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate={false}>
      <div className="form-heading">
        <span className="section-kicker">DEMONSTRAÇÃO PERSONALIZADA</span>
        <h3>Vamos falar sobre a sua equipa.</h3>
        <p>Preencha os seus dados e entraremos em contacto.</p>
      </div>

      {erro && (
        <div className="form-error" role="alert" aria-live="assertive">
          {erro}
        </div>
      )}

      <label htmlFor="contact-name">
        Nome completo
        <input id="contact-name" name="name" type="text" placeholder="Ex.: Ana Martins" autoComplete="name" required minLength={2} maxLength={200} />
      </label>
      <label htmlFor="contact-company">
        Empresa
        <input id="contact-company" name="company" type="text" placeholder="Nome da sua organização" autoComplete="organization" required minLength={2} maxLength={200} />
      </label>
      <div className="form-row">
        <label htmlFor="contact-email">
          E-mail profissional
          <input id="contact-email" name="email" type="email" placeholder="nome@empresa.co.ao" autoComplete="email" required maxLength={200} />
        </label>
        <label htmlFor="contact-phone">
          Telefone <span className="form-optional">(opcional)</span>
          <input id="contact-phone" name="phone" type="tel" placeholder="+244 9xx xxx xxx" autoComplete="tel" maxLength={50} />
        </label>
      </div>
      <label htmlFor="contact-message">
        O que gostaria de simplificar?
        <textarea id="contact-message" name="message" placeholder="Conte-nos brevemente sobre a sua equipa e as suas necessidades." rows={3} required minLength={8} maxLength={4000} />
      </label>
      <label className="form-consent" htmlFor="contact-consent">
        <input id="contact-consent" name="consent" type="checkbox" required />
        <span>
          Autorizo o contacto da equipa SGHR sobre este pedido, nos termos da{' '}
          <Link href="/privacidade">política de dados</Link>.
        </span>
      </label>
      <button className="button button-primary form-submit" type="submit" disabled={enviando}>
        {enviando ? (<><Loader2 size={16} className="spin"/> A enviar...</>) : (<>Pedir demonstração <ArrowRight size={16}/></>)}
      </button>
      <p className="form-disclaimer">Sem compromisso. Respondemos normalmente em 1 dia útil.</p>
    </form>
  )
}
