'use client';

import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowRight, CarFront, ChevronDown, ChevronUp, Eye, FileText, Search } from 'lucide-react';
import type { AccountQuery } from './portal';

type Vehicle = {
  plate: string;
  brand: string;
  model: string;
  year: string;
  color: string;
  fuel: string;
  uf: string;
  city: string;
  chassis: string;
  consultas: AccountQuery[];
  lastAt: string;
};

function aggValue(report: Record<string, any> | null | undefined, key: string) {
  if (!report) return '';
  const agg = report.agregados || report.bin || report.estadual || {};
  return String(agg[key] ?? agg[key.charAt(0).toUpperCase() + key.slice(1)] ?? '');
}

export default function VehiclesTab({ queries, onNewQuery }: { queries: AccountQuery[]; onNewQuery: () => void }) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [viewingPlate, setViewingPlate] = useState('');
  const [viewingId, setViewingId] = useState('');

  const vehicles = useMemo<Vehicle[]>(() => {
    const map = new Map<string, Vehicle>();
    for (const q of queries) {
      const plate = (q.plate || q.query?.normalizedPlate || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (!plate) continue;
      const existing = map.get(plate);
      const ag = q.query?.report;
      const item = {
        plate,
        brand: aggValue(ag, 'marca'),
        model: aggValue(ag, 'modelo'),
        year: aggValue(ag, 'anoModelo') || aggValue(ag, 'anoFabricacao'),
        color: aggValue(ag, 'cor'),
        fuel: aggValue(ag, 'combustivel'),
        uf: aggValue(ag, 'Uf') || aggValue(ag, 'uf'),
        city: aggValue(ag, 'municipio'),
        chassis: aggValue(ag, 'chassi'),
      };
      if (existing) {
        existing.consultas.push(q);
        if (new Date(q.createdAt) > new Date(existing.lastAt)) {
          existing.lastAt = q.createdAt;
          Object.assign(existing, item, { consultas: existing.consultas });
        }
      } else {
        map.set(plate, { ...item, consultas: [q], lastAt: q.createdAt });
      }
    }
    return [...map.values()].sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
  }, [queries]);

  const filtered = vehicles.filter(v => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [v.plate, v.brand, v.model, v.year, v.uf, v.city].some(s => s.toLowerCase().includes(term));
  });
  const viewingVehicle = vehicles.find(vehicle => vehicle.plate === viewingPlate);

  if (vehicles.length === 0) return <section className="customer-tab-content">
    <span className="customer-eyebrow">GARAGEM</span><h1>Meus veículos</h1>
    <div className="customer-empty-card"><CarFront size={24} /><div><h3>Sua garagem está vazia</h3><p>Informe uma placa e faça uma consulta para ver o veículo aqui.</p></div><button onClick={onNewQuery}>Consultar placa <ArrowRight size={16} /></button></div>
  </section>;

  return <section className="customer-tab-content">
    <span className="customer-eyebrow">GARAGEM</span>
    <h1>Meus veículos</h1>
    <p>Veículos das suas consultas realizadas, com os dados básicos retornados pela base.</p>
    <div className="customer-vehicle-search"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por placa, marca, modelo, cidade ou UF" aria-label="Buscar veículo" /></div>
    <p style={{ margin: '12px 0', color: '#87878d', fontSize: '.78rem' }}>{filtered.length} veículo(s) encontrado(s)</p>
    <div className="customer-vehicle-grid">
      {filtered.map(v => <article key={v.plate} className="customer-vehicle-card-item">
        <div className="customer-vehicle-card-top">
          <span className="customer-vehicle-icon"><CarFront size={22} /></span>
          <div><span className="customer-eyebrow">PLACA</span><h3>{v.plate}</h3><small>{[v.uf, v.city].filter(Boolean).join(' · ')}</small></div>
          <button type="button" className="customer-vehicle-toggle" onClick={() => setOpen(open === v.plate ? null : v.plate)} aria-label="Ver detalhes">
            {open === v.plate ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
        <div className="customer-vehicle-info">
          <div><small>MARCA/MODELO</small><strong>{[v.brand, v.model].filter(Boolean).join(' / ') || 'Não informado'}</strong></div>
          <div><small>ANO</small><strong>{v.year || '—'}</strong></div>
          <div><small>COR</small><strong>{v.color || '—'}</strong></div>
          <div><small>COMBUSTÍVEL</small><strong>{v.fuel || '—'}</strong></div>
        </div>
        {open === v.plate && <div className="customer-vehicle-details">
          <p><small>CHASSI</small><strong style={{ overflowWrap: 'anywhere' }}>{v.chassis || '—'}</strong></p>
          <p><small>CONSULTAS DESTA PLACA</small><strong>{v.consultas.length}</strong></p>
        </div>}
        <div className="customer-vehicle-card-actions">
          <button type="button" className="customer-secondary-button" onClick={() => setViewingPlate(v.plate)}>
            <FileText size={16} /> Ver consultas ({v.consultas.length})
          </button>
        </div>
      </article>)}
    </div>
    {viewingVehicle && <div className="customer-report-modal" role="dialog" aria-modal="true" aria-labelledby="customer-vehicle-queries-title" onClick={() => setViewingPlate('')}>
      <div className="customer-vehicle-queries-modal" onClick={event => event.stopPropagation()}>
        <div className="customer-report-modal-head">
          <strong id="customer-vehicle-queries-title"><FileText size={17} /> Consultas da placa {viewingVehicle.plate}</strong>
          <button type="button" onClick={() => setViewingPlate('')}>Fechar</button>
        </div>
        <div className="customer-vehicle-modal-list">
          {viewingVehicle.consultas.map(q => {
            const available = q.query?.companyStatus === 'COMPLETED' && Boolean(q.query.reportPdfGeneratedAt);
            const queryCode = q.query?.codigoConsulta || q.id;
            return <article className="customer-vehicle-modal-query" key={q.id}>
              <div className="customer-vehicle-modal-query-info">
                <strong>{q.product.name}</strong>
                <small>{new Date(q.createdAt).toLocaleString('pt-BR')}</small>
                <span className={`customer-query-status ${available ? 'completed' : (q.query?.companyStatus || q.status).toLowerCase()}`}>
                  {available ? 'Disponível' : q.query?.companyStatus || q.status}
                </span>
              </div>
              {available && <div className="customer-query-report-actions">
                <button className="customer-query-icon-action" type="button" aria-label={`Visualizar relatório da consulta ${queryCode}`} title="Visualizar consulta" onClick={() => setViewingId(q.id)}>
                  <Eye size={16} />
                </button>
                <a className="customer-query-icon-action" aria-label={`Baixar PDF da consulta ${queryCode}`} title="Baixar PDF" href={`/api/account/queries/${encodeURIComponent(q.id)}/pdf`}>
                  <ArrowDownToLine size={16} />
                </a>
              </div>}
            </article>;
          })}
        </div>
      </div>
    </div>}
    {viewingId && <div className="customer-report-modal" role="dialog" aria-modal="true" aria-label="Relatório da consulta" onClick={() => setViewingId('')}>
      <div className="customer-report-modal-card" onClick={event => event.stopPropagation()}>
        <div className="customer-report-modal-head">
          <strong><FileText size={17} /> Relatório da consulta</strong>
          <div className="customer-report-modal-actions">
            <button type="button" onClick={() => {
              const frame = document.getElementById('customer-vehicle-report-frame') as HTMLIFrameElement | null;
              if (frame?.contentWindow) { frame.contentWindow.focus(); frame.contentWindow.print(); }
            }}>Imprimir</button>
            <a className="customer-secondary-button" href={`/api/account/queries/${encodeURIComponent(viewingId)}/pdf`}>Baixar PDF</a>
            <button type="button" onClick={() => setViewingId('')}>Fechar</button>
          </div>
        </div>
        <iframe id="customer-vehicle-report-frame" src={`/api/account/queries/${encodeURIComponent(viewingId)}/report`} className="customer-report-modal-frame" title="Relatório da consulta" />
      </div>
    </div>}
  </section>;
}
