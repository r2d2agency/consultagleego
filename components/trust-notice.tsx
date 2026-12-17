import { companyInfo } from '@/lib/company-info';

/** Aviso obrigatório junto ao campo de placa: serviço privado, sem vínculo público. */
export function PrivateServiceNotice() {
  return <p className="private-service-notice">Serviço privado, operado pela {companyInfo.legalName.replace(/\.$/, '')}. (CNPJ {companyInfo.cnpj}). Sem vínculo com DETRAN, Senatran ou órgãos públicos.</p>;
}
