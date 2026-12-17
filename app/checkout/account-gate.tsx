'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import AuthModal from '@/components/auth-modal';

/** Etapa da conta para quem chega ao checkout sem ter entrado. */
export default function AccountGate({ plate, isAdmin }: { plate: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!isAdmin) setOpen(true); }, [isAdmin]);

  return <section className="checkout-page">
    <div className="checkout-choose">
      <span className="eyebrow">PLACA {plate}</span>
      <h1>Entre ou crie sua conta</h1>
      <p>{isAdmin ? 'Você está no acesso administrativo. Para comprar, entre com uma conta de cliente.' : 'Depois disso você escolhe a consulta e vai para o pagamento.'}</p>
      <button type="button" className="button" onClick={() => setOpen(true)}>Entrar ou criar conta <ArrowRight size={15}/></button>
    </div>
    <AuthModal open={open} initialMode="register" plate={plate} onClose={() => setOpen(false)} onSuccess={() => window.location.reload()}/>
  </section>;
}
