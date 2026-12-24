'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { IconClose, IconGithub, IconMenu } from './Icons';
import { NAV, SITE } from '@/lib/site';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}`} id="sticky-header">
      <div className="container">
        <Logo />
        <nav className="nav-desktop" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>{n.label}</Link>
          ))}
          <a href={SITE.repoUrl} className="nav-gh" target="_blank" rel="noopener noreferrer"><IconGithub />GitHub</a>
          <Link href="/download" className="nav-cta">Baixar</Link>
        </nav>
        <button className="menu-btn" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} aria-controls="nav-mobile" onClick={() => setOpen((v) => !v)}>
          {open ? <IconClose /> : <IconMenu />}
        </button>
      </div>
      <nav className="nav-mobile" id="nav-mobile" data-open={open} aria-label="Menu">
        {NAV.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
        <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">Código-fonte no GitHub</a>
        <Link href="/download" className="btn-primary">Baixar grátis</Link>
      </nav>
    </header>
  );
}
