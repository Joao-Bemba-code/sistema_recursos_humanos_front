'use client'

import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

const links = [
  { label: 'Módulos', href: '#modulos' },
  { label: 'Benefícios', href: '#beneficios' },
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'Planos', href: '#planos' },
  { label: 'Contacto', href: '#contacto' },
]

export function SiteHeader({ tema, onAlternarTema }) {
  const [open, setOpen] = useState(false)
  const darkMode = tema === 'dark'

  function toggleTheme() {
    onAlternarTema()
  }

  return (
    <header className="site-header">
      <div className="section-wrap header-inner">
        <a className="brand" href="#inicio" aria-label="SGHR — início">
          <span className="brand-mark">s</span><span>SGHR</span>
        </a>
        <nav className={`primary-nav ${open ? 'nav-open' : ''}`} aria-label="Navegação principal">
          {links.map((link) => <a href={link.href} key={link.href} onClick={() => setOpen(false)}>{link.label}</a>)}
        </nav>
        <Link className="header-login" href="/login">Entrar</Link>
        <a className="header-cta" href="#contacto">Pedir demonstração <ArrowRight size={15}/></a>
        <button className="theme-toggle" type="button" aria-label={darkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'} aria-pressed={darkMode} onClick={toggleTheme}>{darkMode ? <Sun size={17}/> : <Moon size={17}/>}</button>
        <button className="menu-toggle" type="button" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={21}/> : <Menu size={21}/>}</button>
      </div>
    </header>
  )
}
