const glossary = [
  {
    keywords: ['veiculo com acionamento de seguro sem indenizacao integral', 'acionamento de seguro sem indenizacao integral', 'acionamento de seguro'],
    title: 'VEÍCULO COM ACIONAMENTO DE SEGURO SEM INDENIZAÇÃO INTEGRAL',
    description: 'A expressão indica que houve um acionamento do seguro, mas sem a necessidade de indenização total. Isso significa que o veículo utilizou a franquia para a troca de peças ou reparos, evitando a necessidade de receber uma indenização integral.',
  },
  {
    keywords: ['sinistro de indenizacao integral', 'informacoes de sinistro', 'sinistro cortesia'],
    title: 'SINISTRO DE INDENIZAÇÃO INTEGRAL',
    description: 'Ocorre quando o veículo sofre danos tão graves que o custo de reparo ultrapassa entre 75% e 80% do seu valor de mercado. Nesse caso, a seguradora paga o valor total do veículo ao segurado, em vez de arcar com o conserto. Também se aplica a casos de roubo ou furto quando o veículo não é recuperado ou está irreparável.',
  },
  {
    keywords: ['historico de venda direta por maior oferta', 'venda direta por maior oferta'],
    title: 'HISTÓRICO DE VENDA DIRETA POR MAIOR OFERTA',
    description: 'Refere-se a um processo de venda em que o veículo foi oferecido diretamente ao mercado, sem passar por intermediários tradicionais, como concessionárias, e foi vendido para o maior lance ou oferta recebida.',
  },
  {
    keywords: ['comercializacao por banco ou seguradora', 'historico de comercializacao', 'informacoes para comercializacao'],
    title: 'COMERCIALIZAÇÃO POR BANCO OU SEGURADORA',
    description: 'Indica que um veículo foi comercializado por um banco ou seguradora, em leilão ou diretamente. Quando comercializado por banco, pode ter sido retomado por falta de pagamento de financiamento; quando por seguradora, pode ter feito parte de uma frota ou ter sido indenizado integralmente.',
  },
  {
    keywords: ['queixa e historico de roubo e furto', 'historico de roubo e furto', 'queixa de roubo e furto'],
    title: 'QUEIXA E HISTÓRICO DE ROUBO E FURTO',
    description: 'Uma queixa ativa indica que o veículo foi oficialmente registrado como roubado ou furtado e ainda não foi recuperado ou o caso não foi resolvido. Um histórico ativo indica que o veículo foi registrado como roubado ou furtado, mas posteriormente recuperado e devolvido ao proprietário ou à seguradora.',
  },
  {
    keywords: ['comparativo de componentes veiculares', 'comparativo de componentes'],
    title: 'COMPARATIVO DE COMPONENTES VEICULARES',
    description: 'Análise entre componentes do veículo, como chassi, motor, cor e combustível. Compara os dados de emplacamento com os da Base Estadual para identificar divergências, alterações, substituições ou remarcações que possam indicar modificações irregulares.',
  },
  {
    keywords: ['dados de emplacamento do veiculo', 'dados de fabricacao do veiculo', 'informacoes do veiculo base nacional'],
    title: 'DADOS DE EMPLACAMENTO DO VEÍCULO',
    description: 'Reúnem informações de identificação e produção do veículo, como local de fabricação, especificações técnicas e número do chassi (VIN). Esses dados ajudam a verificar rastreabilidade, autenticidade, compatibilidade de peças, recalls e questões legais ou de garantia.',
  },
  {
    keywords: ['base estadual'],
    title: 'BASE ESTADUAL',
    description: 'Sistema de registro e controle de veículos automotores de um estado, gerido pelo DETRAN. Pode reunir dados do veículo, como marca, modelo, ano, cor, chassi, motor e combustível, além de proprietário, licenciamento e restrições administrativas ou judiciais.',
  },
  {
    keywords: ['base bin', 'bin nacional veicular'],
    title: 'BASE BIN',
    description: 'A BIN (Base de Índice Nacional) é um banco de dados utilizado no Brasil para identificar veículos registrados no país. Órgãos de trânsito, seguradoras, financeiras e plataformas de pesquisa consultam dados de registro e situação do veículo, como chassi, placa e registros de roubo ou furto.',
  },
  {
    keywords: ['gravame', 'intencao gravame', 'restricao financeira'],
    title: 'GRAVAME',
    description: 'Restrição registrada em um veículo por financiamento ou empréstimo. Ela funciona como garantia para a instituição financeira e impede a venda ou transferência do veículo enquanto a dívida não for quitada.',
  },
  {
    keywords: ['precificador', 'fipe'],
    title: 'PRECIFICADOR - FIPE',
    description: 'Ferramenta utilizada para estimar o valor de mercado de veículos com base em fatores como marca, modelo e ano de fabricação. A Tabela FIPE é a referência mais comum e utilizada atualmente.',
  },
  {
    keywords: ['recall'],
    title: 'RECALL',
    description: 'Recall é o processo em que o fabricante ou uma autoridade reguladora identifica um defeito ou problema de segurança e notifica os proprietários para corrigir o problema, normalmente por meio de reparo ou substituição de peças.',
  },
  {
    keywords: ['renainf'],
    title: 'RENAINF',
    description: 'O Registro Nacional de Infrações de Trânsito é um sistema administrado pela Senatran que registra e centraliza infrações de trânsito cometidas por veículos em qualquer parte do país.',
  },
  {
    keywords: ['csv', 'certificado de seguranca veicular'],
    title: 'CSV - CERTIFICADO DE SEGURANÇA VEICULAR',
    description: 'Documento oficial emitido por entidades credenciadas pelo Inmetro. Atesta que modificações ou reparos estruturais feitos em um veículo atendem às normas de segurança.',
  },
  {
    keywords: ['indicio de sinistro'],
    title: 'INDÍCIO DE SINISTRO',
    description: 'Registros de fornecedores que apontam a ocorrência de eventos como acidentes ou danos envolvendo o veículo. Recomenda-se uma inspeção detalhada para avaliar sua integridade estrutural e condições de uso.',
  },
  {
    keywords: ['historico de acidente', 'historico de avaria', 'acidente / avaria', 'acidente ou avarias'],
    title: 'HISTÓRICO DE ACIDENTE OU AVARIAS',
    description: 'Indica que, em algum momento da vida útil, o veículo pode ter sofrido algum tipo de avaria ou se envolvido em um acidente.',
  },
  {
    keywords: ['evento corporativo'],
    title: 'EVENTO CORPORATIVO',
    description: 'Ação comercial focada na revenda de veículos usados, seminovos ou desativados por empresas, concessionárias ou locadoras. Pode envolver veículos de frota ou devoluções de leasing.',
  },
  {
    keywords: ['leilao'],
    title: 'LEILÃO',
    description: 'Evento organizado geralmente por instituições públicas ou privadas, no qual veículos são colocados à venda e o comprador é quem oferece o maior lance.',
  },
];

const tooltipStyle = `
.glossary-info{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:0 0 22px;width:22px;height:22px;margin-left:auto;border:1px solid currentColor;border-radius:50%;background:transparent;color:inherit;font:700 13px/1 Arial,sans-serif;cursor:help;opacity:.9}
.glossary-info:hover,.glossary-info:focus-visible{background:rgba(255,255,255,.18);outline:2px solid currentColor;outline-offset:2px}
.glossary-tooltip{position:fixed;z-index:2147483647;display:none;width:min(360px,calc(100vw - 24px));padding:12px 14px;border:1px solid #d5e0e7;border-radius:8px;background:#fff;color:#243746;box-shadow:0 8px 28px rgba(0,0,0,.2);font:400 13px/1.5 Arial,sans-serif;text-align:left;text-transform:none;white-space:normal;pointer-events:auto}
.glossary-info:hover .glossary-tooltip,.glossary-info:focus .glossary-tooltip,.glossary-info:focus-within .glossary-tooltip{display:block}
.glossary-tooltip strong{display:block;margin-bottom:5px;color:#3e3e40;font-size:12px}
@media print{.glossary-info{display:none!important}}
`;

const tooltipScript = `
(function(){
  var entries=${JSON.stringify(glossary).replace(/</g, '\\u003c')};
  function normalize(value){return String(value||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
  function position(button,tooltip){
    var rect=button.getBoundingClientRect(),width=tooltip.offsetWidth,height=tooltip.offsetHeight;
    var left=Math.max(12,Math.min(rect.left+rect.width/2-width/2,window.innerWidth-width-12));
    var top=rect.bottom+8;
    if(top+height>window.innerHeight-12)top=Math.max(12,rect.top-height-8);
    tooltip.style.left=left+'px';tooltip.style.top=top+'px';
  }
  document.querySelectorAll('.secao>.titulo,.secao .titulo').forEach(function(heading){
    if(heading.querySelector('.glossary-info'))return;
    var title=normalize(heading.textContent),entry=null;
    for(var i=0;i<entries.length&&!entry;i++){
      if(entries[i].keywords.some(function(keyword){return title.indexOf(normalize(keyword))!==-1;}))entry=entries[i];
    }
    var button=document.createElement('button');
    button.type='button';button.className='glossary-info';button.setAttribute('aria-label','Informações sobre '+(entry?entry.title:heading.textContent.trim()));
    button.appendChild(document.createTextNode('i'));
    var tooltip=document.createElement('span');tooltip.className='glossary-tooltip';tooltip.setAttribute('role','tooltip');
    var label=document.createElement('strong');label.textContent=entry?entry.title:heading.textContent.trim();tooltip.appendChild(label);
    var description=document.createElement('span');
    description.textContent=entry?entry.description:'Esta seção reúne informações e registros relacionados ao tema apresentado, conforme os dados disponíveis nas bases consultadas.';
    tooltip.appendChild(description);button.appendChild(tooltip);heading.appendChild(button);
    button.addEventListener('mouseenter',function(){position(button,tooltip)});
    button.addEventListener('focus',function(){position(button,tooltip)});
    button.addEventListener('click',function(){position(button,tooltip)});
    window.addEventListener('resize',function(){if(document.activeElement===button||button.matches(':hover'))position(button,tooltip)});
  });
})();
`;

export function addReportGlossary(html: string) {
  const style = `<style>${tooltipStyle}</style>`;
  const script = `<script>${tooltipScript}</script>`;
  return html.replace('</head>', `${style}</head>`).replace('</body>', `${script}</body>`);
}
