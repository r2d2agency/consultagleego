'use client';

import { FormEvent, useState } from 'react';
import { CheckCircle2, LoaderCircle } from 'lucide-react';
import { readJson } from '@/lib/client-response';

export default function ContactForm() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true); setError('');
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const body = await readJson(response);
      if (!response.ok || !body.data?.sent) throw new Error(body.error || 'Não foi possível enviar sua mensagem. Tente novamente.');
      setSent(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível enviar sua mensagem. Tente novamente.'); }
    finally { setSending(false); }
  }

  if (sent) return <div className="contact-sent" role="status"><CheckCircle2 size={34}/><h2>Mensagem enviada</h2><p>Recebemos seu contato e responderemos no e-mail que você informou.</p><button type="button" className="button button-outline" onClick={() => setSent(false)}>Enviar outra mensagem</button></div>;

  return <form className="contact-form" onSubmit={submit}>
    <label>Nome<input name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Seu nome"/></label>
    <label>E-mail<input name="email" required type="email" maxLength={160} autoComplete="email" placeholder="voce@email.com"/></label>
    <label>Telefone (opcional)<input name="phone" type="tel" maxLength={40} autoComplete="tel" placeholder="(00) 00000-0000"/></label>
    <label>Assunto<select name="subject" required defaultValue=""><option value="" disabled>Selecione um assunto</option><option>Sobre uma consulta</option><option>Suporte</option><option>Reembolso</option><option>Privacidade e dados pessoais</option><option>Parcerias</option></select></label>
    <label className="wide">Mensagem<textarea name="message" required minLength={10} maxLength={4000} rows={6} placeholder="Como podemos ajudar? Se for sobre um pedido, informe o número."/></label>
    <div className="contact-trap" aria-hidden="true"><label>Site<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    {error && <p className="form-error wide" role="alert">{error}</p>}
    <button className="button" type="submit" disabled={sending}>{sending && <LoaderCircle className="spin" size={16}/>} {sending ? 'Enviando…' : 'Enviar mensagem'}</button>
  </form>;
}
