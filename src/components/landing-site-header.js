'use client'

import { ArrowRight, Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

const links = [
  { label: 'Módulos', href: '#modulos' },
  { label: 'Benefícios', href: '#beneficios' },
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'Planos', href: '#planos' },
  { label: 'Contacto', href: '#contacto' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const headerRef = useRef(null)

  // Fecha o menu movel com Esc ou com um clique fora do cabecalho.
  useEffect(() => {
    if (!open) return
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    function onPointerDown(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return (
    <header className="site-header" ref={headerRef}>
      <div className="section-wrap header-inner">
        <a className="brand" href="#inicio" aria-label="SGHR — Sistema de Gestão de Recursos Humanos — início">
          <span className="brand-mark">s</span>
          <span className="brand-text"><strong>SGHR</strong><small>Sistema de Gestão de Recursos Humanos</small></span>
        </a>

        <nav id="primary-nav" className={`primary-nav ${open ? 'nav-open' : ''}`} aria-label="Navegação principal">
          {links.map((link) => (
            <a href={link.href} key={link.href} onClick={() => setOpen(false)}>{link.label}</a>
          ))}
          <Link className="nav-login" href="/login" onClick={() => setOpen(false)}>Entrar</Link>
        </nav>

        <a className="header-cta" href="#contacto">Pedir demonstração <ArrowRight size={15}/></a>

        <button
          className="menu-toggle"
          type="button"
          aria-controls="primary-nav"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={21}/> : <Menu size={21}/>}
        </button>
      </div>
    </header>
  )
}
