'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import { gtagScriptId, hasTrackingConsent, initGtag, loadTrackingConfig, type TrackingConfig } from '@/lib/tracking';

/**
 * Injeta HTML com <script> de verdade no documento. O component Script do Next
 * trata o conteúdo como um único script inline e não executa tags aninhadas,
 * então um snippet do GTM (script externo + script inline) nunca rodava.
 * Aqui cada <script> é recriado como elemento executável.
 */
function useInjectedScripts(html: string, id: string) {
  const done = useRef('');
  useEffect(() => {
    if (!html || done.current === html) return;
    done.current = html;
    const template = document.createElement('template');
    template.innerHTML = html;
    const nodes: HTMLElement[] = [];
    template.content.querySelectorAll<HTMLElement>('*').forEach(node => {
      if (node.tagName === 'SCRIPT') {
        const script = document.createElement('script');
        for (const attr of Array.from(node.attributes)) script.setAttribute(attr.name, attr.value);
        script.text = node.textContent || '';
        script.dataset.source = id;
        document.head.appendChild(script);
        nodes.push(script);
      } else {
        const clone = node.cloneNode(true) as HTMLElement;
        clone.dataset.source = id;
        document.body.appendChild(clone);
        nodes.push(clone);
      }
    });
    return () => { for (const node of nodes) node.remove(); };
  }, [html, id]);
}

export default function TrackingScripts() {
  const [config, setConfig] = useState<TrackingConfig | null>(null);
  const [consent, setConsent] = useState(false);
  useEffect(() => {
    void loadTrackingConfig().then(setConfig);
    const read = () => setConsent(hasTrackingConsent());
    read();
    window.addEventListener('consultagleego-consent', read);
    return () => window.removeEventListener('consultagleego-consent', read);
  }, []);

  const blocked = Boolean(config?.consentRequired && !consent);
  const customHead = config && !blocked ? config.customHead : '';
  const customBody = config && !blocked ? config.customBody : '';
  useInjectedScripts(customHead, 'consultagleego-custom-head');
  useInjectedScripts(customBody, 'consultagleego-custom-body');

  useEffect(() => { if (config && !blocked) initGtag(config); }, [config, blocked]);

  if (!config || blocked) return null;
  const gtagId = gtagScriptId(config);

  return <>
    {gtagId && <Script id="consultagleego-gtag" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagId)}`} strategy="afterInteractive"/>}
    {config.metaPixel && <Script id="consultagleego-meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${config.metaPixel}');fbq('track','PageView');`}</Script>}
  </>;
}
