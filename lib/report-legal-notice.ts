const legalNoticeHtml = '<div class="avisos"><h3>Avisos legais</h3>' +
  '<p>As informações contidas nesta consulta são confidenciais e destinadas a fins legítimos de análise, prevenção à fraude, verificação de procedência veicular e apoio em negociações particulares ou comerciais, sendo vedada sua utilização em desacordo com a legislação vigente, inclusive a Lei Geral de Proteção de Dados Pessoais (LGPD).</p>' +
  '<p>A Consulta Gleego disponibiliza informações provenientes de bases públicas, privadas e fornecedores especializados, sujeitas à disponibilidade, abrangência e atualização das fontes consultadas na data e horário da pesquisa, podendo ocorrer alterações, exclusões, correções ou inclusões posteriores, inclusive de registros retroativos.</p>' +
  '<p>A ausência de apontamentos não garante a inexistência de restrições, débitos, bloqueios, sinistros, gravames, passagens por leilão ou outras ocorrências relacionadas ao veículo, independentemente da unidade federativa de registro.</p>' +
  '<p>Esta consulta possui caráter informativo e auxiliar, não devendo ser utilizada como único fator decisivo em negociações, nem substituir vistoria física, laudo cautelar, análise documental ou verificações junto aos órgãos competentes.</p>' +
  '<p>A Consulta Gleego é uma empresa privada e independente, sem vínculo institucional com órgãos públicos ou entidades governamentais. Consulte os Termos de Uso em consulta.gleego.com.br.</p></div>';

export function addReportLegalNotice(html: string) {
  const script = `<script>(function(){var root=document.getElementById('relatorio');if(!root)return;var markup=${JSON.stringify(legalNoticeHtml)};var current=root.querySelector('.avisos');if(current)current.outerHTML=markup;else root.insertAdjacentHTML('beforeend',markup);})();</script>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${script}</body>`) : `${html}${script}`;
}
