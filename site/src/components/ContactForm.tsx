'use client';

import { useState } from 'react';
import { SITE } from '@/lib/site';

const KINDS = {
  duvida: { label: 'Dúvida', tag: 'question' },
  problema: { label: 'Problema / erro', tag: 'bug' },
  sugestao: { label: 'Sugestão', tag: 'enhancement' },
} as const;

/** Abre uma issue no GitHub já preenchida. Não guarda nada no site. */
export function ContactForm() {
  const [kind, setKind] = useState<keyof typeof KINDS>('duvida');
  const [title, setTitle] = useState('');
  const [msg, setMsg] = useState('');
  const [sys, setSys] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = `${msg.trim()}\n\n---\nTipo: ${KINDS[kind].label}${sys ? `\nSistema: ${sys}` : ''}\nEnviado pelo site do NexoDesk.`;
    const url = new URL(`${SITE.repoUrl}/issues/new`);
    url.searchParams.set('title', `[${KINDS[kind].label}] ${title.trim()}`);
    url.searchParams.set('body', body);
    url.searchParams.set('labels', KINDS[kind].tag);
    window.open(url.toString(), '_blank', 'noopener,noreferrer');
  };

  return (
    <form className="contact-form" onSubmit={submit}>
      <label>
        Assunto
        <select value={kind} onChange={(e) => setKind(e.target.value as keyof typeof KINDS)}>
          {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </label>
      <label>
        Título
        <input required minLength={5} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Não consigo controlar o mouse no Mac" />
      </label>
      <label>
        Sistema operacional (opcional)
        <input maxLength={80} value={sys} onChange={(e) => setSys(e.target.value)} placeholder="Ex.: Windows 11 para macOS 15" />
      </label>
      <label>
        Sua mensagem
        <textarea required minLength={10} maxLength={4000} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Conte o que aconteceu e o que você esperava." />
      </label>
      <div className="form-foot">
        <small>Abre uma issue pública no GitHub com o texto preenchido. Não escreva senhas nem dados pessoais.</small>
        <button className="btn-primary" type="submit">Enviar no GitHub</button>
      </div>
    </form>
  );
}
