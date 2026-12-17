'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CarFront, ShieldCheck, X } from 'lucide-react';
import type { CatalogProduct } from '@/lib/catalog';
import FeaturesAccordion from '@/components/features-accordion';
import CheckoutForm from '@/app/checkout/form';
import { trackEvent } from '@/lib/tracking';

type Props = {
  open: boolean;
  plate: string;
  products: CatalogProduct[];
  aggregate?: Record<string, unknown> | null;
  initialProductSlug?: string;
  onClose: () => void;
};

export default function ConsultationSelectModal({ open, plate, products, aggregate, initialProductSlug, onClose }: Props) {
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);

  const closeModal = useCallback(() => {
    setSelectedProduct(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) { setSelectedProduct(null); return; }
    if (initialProductSlug) {
      const initialProduct = products.find((product) => product.slug === initialProductSlug);
      if (initialProduct) setSelectedProduct(initialProduct);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, closeModal, initialProductSlug, products]);

  if (!open || typeof document === 'undefined') return null;

  const normalized = plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7);
  const vehicleLabel = [aggregate?.marca, aggregate?.modelo].filter(Boolean).map(String).join(' ');

  function select(product: CatalogProduct) {
    trackEvent('view_item', { item_id: product.slug, item_name: product.name, value: product.priceCents / 100, currency: 'BRL' });
    setSelectedProduct(product);
  }

  return createPortal(
    <div className="auth-modal-backdrop consulta-modal-backdrop" role="dialog" aria-modal="true" aria-label={selectedProduct ? 'Finalizar consulta' : 'Selecionar consulta'} onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
      <div className="auth-modal consulta-modal">
        <button type="button" className="auth-modal-close" onClick={closeModal} aria-label="Fechar"><X size={18} /></button>
        <span className="eyebrow">{selectedProduct ? 'FINALIZE SUA CONSULTA' : 'ESCOLHA SUA CONSULTA'}</span>
        <h2>{selectedProduct ? 'Resumo do pedido' : 'Qual consulta vamos fazer?'}</h2>
        <p>{selectedProduct ? <>Você escolheu <strong>{selectedProduct.name}</strong> para a placa <strong>{normalized}</strong>. O pagamento é feito na página do provedor.</> : <>Selecione a consulta para a placa <strong>{normalized}</strong>{vehicleLabel ? ` · ${vehicleLabel}` : ''} e siga para o pagamento.</>}</p>

        {!selectedProduct && <div className="consulta-modal-vehicle">
          <span className="consulta-modal-vehicle-icon"><CarFront size={20} /></span>
          <div>
            <small>PLACA INFORMADA</small>
            <strong>{normalized}</strong>
          </div>
          {vehicleLabel && <span className="consulta-modal-vehicle-name">{vehicleLabel}</span>}
        </div>}

        {selectedProduct
          ? <CheckoutForm key={selectedProduct.slug} product={selectedProduct} plate={normalized} embedded onBack={() => setSelectedProduct(null)} />
          : products.length > 0
          ? <div className="consulta-modal-grid">
            {products.map((product) => (
            <article key={product.slug} className={`consulta-modal-card ${product.featured ? 'featured' : ''}`}>
              {product.featured && <span className="consulta-modal-featured"><ShieldCheck size={13} /> Mais completa <span className="consulta-modal-recommended">Recomendado</span></span>}
              <h3>{product.shortName || product.name}</h3>
              <p>{product.description}</p>
              <FeaturesAccordion features={product.features || []} compact />
              <div className="consulta-modal-card-bottom">
                <div className="consulta-modal-price">
                  {product.oldPrice && <s>{product.oldPrice}</s>}
                  <strong>{product.price}</strong>
                </div>
                <button type="button" className="button" onClick={() => select(product)}>
                  Selecionar <ArrowRight size={15} />
                </button>
              </div>
            </article>
            ))}
          </div>
          : <p className="auth-message auth-error">Não há consultas disponíveis no momento.</p>}
      </div>
    </div>,
    document.body
  );
}
