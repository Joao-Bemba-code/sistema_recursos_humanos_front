'use client'

import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
export function ContactForm() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="form-success" role="status" aria-live="polite">
        <div className="success-icon"><CheckCircle2 size={28}/></div>
        <span className="section-kicker">PEDIDO REGISTADO</span>
        <h3>Obrigado pelo seu interesse.</h3>
        <p>A sua demonstração ficou preparada. A equipa SGHR entrará em contacto consigo.</p>
        <button className="form-reset" type="button" onClick={() => setSubmitted(false)}>Enviar outro pedido</button>
      </div>
    )
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <div className="form-heading"><span className="section-kicker">DEMONSTRAÇÃO PERSONALIZADA</span><h3>Vamos falar sobre a sua equipa.</h3><p>Preencha os seus dados e entraremos em contacto.</p></div>
      <label htmlFor="contact-name">Nome completo<input id="contact-name" name="name" type="text" placeholder="Ex.: Ana Martins" autoComplete="name" required minLength={2}/></label>
      <label htmlFor="contact-company">Empresa<input id="contact-company" name="company" type="text" placeholder="Nome da sua organização" autoComplete="organization" required minLength={2}/></label>
      <label htmlFor="contact-email">E-mail profissional<input id="contact-email" name="email" type="email" placeholder="nome@empresa.pt" autoComplete="email" required/></label>
      <label htmlFor="contact-message">O que gostaria de simplificar?<textarea id="contact-message" name="message" placeholder="Conte-nos brevemente sobre a sua equipa e as suas necessidades." rows={3} required minLength={8}/></label>
      <button className="button button-primary form-submit" type="submit">Pedir demonstração <ArrowRight size={16}/></button>
      <p className="form-disclaimer">Ao enviar, autoriza a equipa SGHR a entrar em contacto sobre o seu pedido.</p>
    </form>
  )
}
