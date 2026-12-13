export const MODEL_HTML_TEMPLATE = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Consulta Veicular Gold</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{
    --azul:#3e3e40; --azul-claro:#ff6200; --teal:#c24a00;
    --texto:#111827; --texto-2:#374151; --muted:#6b7280; --borda:#d1d5db; --borda-2:#e5e7eb;
    --fundo-card:#f8fafc;
    --vermelho:#dc2626; --vermelho-bg:#fef2f2; --vermelho-borda:#fca5a5; --vermelho-escuro:#991b1b;
    --verde:#16a34a; --verde-bg:#f0fdf4; --verde-borda:#86efac; --verde-escuro:#166534;
    --amarelo-bg:#fef08a; --amarelo-borda:#eab308;
    --laranja:#f97316;
  }
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',Arial,sans-serif;color:var(--texto);background:#fff;font-size:12px;line-height:1.45}
  .pagina{max-width:980px;margin:0 auto;padding:24px 16px 40px}

  .toolbar{display:flex;justify-content:flex-end;gap:10px;margin-bottom:12px}
  .btn-print{display:inline-flex;align-items:center;gap:8px;background:#3e3e40;color:#fff;border:0;border-radius:8px;padding:10px 16px;font:700 12px Inter,sans-serif;cursor:pointer}
  .btn-print:hover{background:#2a2a2c}
  .btn-print svg{width:16px;height:16px;fill:#fff}

  .banner-indisponivel{border:1px solid #f59e0b;background:#fffbeb;color:#92400e;border-radius:8px;padding:12px 14px;margin-bottom:12px;font-weight:600}

  /* Cabeçalho */
  .cabecalho{display:flex;align-items:center;gap:20px;padding-bottom:12px;border-bottom:3px solid var(--azul-claro);margin-bottom:12px;flex-wrap:wrap}
  .cabecalho .logo{flex:1 1 100%;display:flex;justify-content:center;align-items:center;margin-bottom:4px}
  .cabecalho .logo img{height:88px;max-width:320px;width:auto;object-fit:contain;display:block}
  .cabecalho .info{flex:1;min-width:240px;font-size:12px;line-height:1.9}
  .cabecalho .info b{font-weight:700}
  .placa-mercosul{width:150px;border:2px solid #111;border-radius:8px;overflow:hidden;background:#eef2f5;flex:0 0 auto}
  .placa-mercosul .topo{background:#003399;color:#fff;font-size:7px;font-weight:700;display:flex;justify-content:space-between;align-items:center;padding:2px 6px;height:16px}
  .placa-mercosul .topo .bandeira{width:12px;height:8px;background:#16a34a;position:relative}
  .placa-mercosul .topo .bandeira::after{content:"";position:absolute;inset:2px 3px;background:#facc15;border-radius:50%}
  .placa-mercosul .num{font-size:22px;font-weight:700;letter-spacing:4px;text-align:center;padding:2px 0 3px;font-family:'Courier New',monospace}
  .modelo-carro{text-align:center;font-weight:800;font-size:11px;min-width:110px}
  .modelo-carro svg{width:40px;height:40px;fill:var(--vermelho)}

  /* Alertas topo */
  .alertas{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:14px}
  .alerta{border:1px solid var(--vermelho-borda);background:var(--vermelho-bg);border-radius:8px;min-height:58px;display:flex;align-items:center;justify-content:flex-start;text-align:left;padding:10px;color:var(--vermelho-escuro);font-weight:800;font-size:10.5px;line-height:1.4;text-transform:uppercase;gap:8px}
  .alerta svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .report-icon{width:18px;height:18px;object-fit:contain;flex:none}
  .alerta span{overflow-wrap:anywhere}
  .alerta.atencao{background:#fffbeb;border:1px solid #fcd34d;color:#92400e}
  .alerta.csv-selo{width:118px;min-width:118px;max-width:118px;min-height:118px;flex:0 0 118px;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:10px;font-size:9px;line-height:1.3}
  .alerta.ok{background:var(--verde-bg);border-color:var(--verde-borda);color:var(--verde-escuro)}

  /* Seções */
  .secao{border:1px solid var(--borda);border-radius:10px;overflow:hidden;margin-bottom:10px;break-inside:avoid-page}
  .secao>.titulo{background:var(--azul);border-left:5px solid var(--azul-claro);color:#fff;font-weight:700;font-size:12.5px;text-transform:uppercase;padding:14px 16px;display:flex;align-items:center;gap:10px}
  .secao>.titulo svg{width:16px;height:16px;fill:#fff;flex:none}
  .secao>.titulo.teal{background:var(--teal)}
  .secao>.corpo{padding:18px 16px 14px}
  .secao.status{border-color:var(--verde-borda);background:var(--verde-bg)}
  .secao.status .titulo{border-left:0;background:transparent;color:var(--verde-escuro);padding:14px 14px;border-radius:9px 9px 0 0}
  .secao.status .titulo svg{fill:var(--verde)}
  .secao.status.alerta-st{border-color:var(--vermelho-borda);background:var(--vermelho-bg)}
  .secao.status.alerta-st .titulo{color:var(--vermelho-escuro)}
  .secao.status.alerta-st .titulo svg{fill:var(--vermelho)}

  /* Campos - responsivo e sem corte: cai para 2 colunas antes de espremer */
  .campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));column-gap:16px;row-gap:10px}
  .campo{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;border-bottom:1px dotted var(--borda);padding-bottom:4px;min-width:0;overflow:hidden}
  .campo .l{font-weight:700;white-space:normal;flex:0 0 46%;min-width:0;overflow-wrap:anywhere}
  .campo .v{color:var(--texto-2);text-align:right;flex:1 1 54%;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}

  .bloco .l{font-weight:700;margin-bottom:4px}
  .bloco .v{color:var(--texto-2);border-bottom:1px dotted var(--borda);padding-bottom:4px;white-space:pre-wrap;overflow-wrap:anywhere}
  .bloco.curto .v{max-width:100%}

  .btn-laranja{display:inline-flex;align-items:center;gap:8px;background:var(--laranja);color:#fff;font-weight:800;font-size:10.5px;text-transform:uppercase;padding:10px 20px;border-radius:6px;text-decoration:none;margin-top:16px;border:0;cursor:pointer}
  .btn-laranja svg{width:14px;height:14px;fill:#fff}
  .nota{font-size:9px;color:var(--muted);margin-top:10px}
  .divisor{border:0;border-top:1px solid var(--borda-2);margin:14px 0 0}

  .subtitulo{font-weight:600;font-size:12px;padding-left:12px;border-left:3px solid var(--azul-claro);margin:0 0 10px}
  .registro{background:var(--fundo-card);border:1px solid var(--borda-2);border-radius:8px;padding:14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px;row-gap:10px;margin-bottom:12px;break-inside:avoid}
  .registro .item .l{font-size:8.5px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.4px}
  .registro .item .v{font-size:10.5px;font-weight:700;text-transform:uppercase;min-height:14px;white-space:pre-wrap;overflow-wrap:anywhere}

  .status-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:14px;row-gap:10px}
  .status-grid .full{grid-column:1/-1}
  .st-item .l{font-weight:700;margin-bottom:6px}
  .st-item{border-bottom:1px dotted var(--borda);padding-bottom:6px;min-width:0}
  .st-box{display:flex;align-items:flex-start;gap:10px;border:1px solid;border-radius:5px;padding:10px 14px}
  .st-box svg{width:14px;height:14px;flex:none;margin-top:2px}
  .st-box b{display:block;font-size:10.5px}
  .st-box span{font-size:9.5px;white-space:pre-wrap}
  .st-box.st-ok{background:var(--verde-bg);border-color:var(--verde-borda);color:var(--verde-escuro)}
  .st-box.st-ok svg{fill:var(--verde)}
  .st-box.st-alerta{background:var(--vermelho-bg);border-color:var(--vermelho-borda);color:var(--vermelho-escuro)}
  .st-box.st-alerta svg{fill:var(--vermelho)}
  .spec-status-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
  .status-card{display:flex;align-items:flex-start;gap:8px;min-width:0;border:1px solid;border-radius:7px;padding:10px 12px;break-inside:avoid}
  .status-card svg{width:14px;height:14px;flex:none;margin-top:2px}
  .status-card-content{min-width:0}
  .status-card b{display:block;font-size:10.5px;line-height:1.4;overflow-wrap:anywhere}
  .status-card span{display:block;margin-top:2px;font-size:9.5px;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}
  .status-card.st-ok{background:var(--verde-bg);border-color:var(--verde-borda);color:var(--verde-escuro)}
  .status-card.st-ok svg{fill:var(--verde)}
  .status-card.st-alerta{background:var(--vermelho-bg);border-color:var(--vermelho-borda);color:var(--vermelho-escuro)}
  .status-card.st-alerta svg{fill:var(--vermelho)}
  .status-card.st-atencao{background:#fffbeb;border-color:#fcd34d;color:#92400e}
  .status-card.st-atencao svg{fill:#d97706}
  .caixa-destaque{border:1px solid var(--borda-2);border-radius:10px;padding:14px;margin-bottom:14px}

  .destaque-positivo{border:1px solid var(--vermelho-borda);background:var(--vermelho-bg);color:var(--vermelho-escuro);border-radius:8px;padding:12px 14px;font-weight:700}
  .texto-formatado{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;color:var(--texto-2)}

  table.comp{width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed}
  table.comp th{background:var(--fundo-card);text-align:left;font-weight:700;padding:10px 12px;border-bottom:1px solid var(--borda);border-right:1px solid var(--borda)}
  table.comp td{padding:12px;border-bottom:1px solid var(--borda);border-right:1px solid var(--borda);vertical-align:top;overflow-wrap:anywhere}
  table.comp th:last-child,table.comp td:last-child{text-align:center;border-right:0;width:110px}
  table.comp tr:last-child td{border-bottom:0}
  table.comp td:first-child{font-weight:600}
  /* Débitos e multas — tabela Descrição/Situação/Valor */
  table.debitos{width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed}
  table.debitos th{background:var(--fundo-card);text-align:left;font-weight:700;padding:10px 12px;border-bottom:1px solid var(--borda)}
  table.debitos td{padding:10px 12px;border-bottom:1px solid var(--borda-2);vertical-align:top;overflow-wrap:anywhere}
  table.debitos tr:last-child td{border-bottom:0}
  table.debitos td.sit-pendente{color:var(--vermelho-escuro);font-weight:800}
  table.debitos tr.linha-pendente{background:var(--vermelho-bg)}
  table.debitos td.valor{font-weight:700;text-align:right;white-space:nowrap}
  /* Histórico FIPE — indicadores + gráfico combinado SVG */
  .fipe-head{margin-bottom:12px}
  .fipe-head b{font-size:12.5px;display:block}
  .fipe-head span{color:var(--muted);font-size:10.5px}
  .fipe-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}
  .fipe-card{background:var(--fundo-card);border:1px solid var(--borda-2);border-radius:8px;padding:10px 12px}
  .fipe-card .fl{font-size:8.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.4px}
  .fipe-card .fv{font-size:13px;font-weight:800;color:var(--texto)}
  .fipe-card .fv.pos{color:var(--verde-escuro)}
  .fipe-card .fv.neg{color:var(--vermelho)}
  .fipe-legenda{display:flex;gap:16px;align-items:center;margin:8px 0 4px;font-size:10px;color:var(--texto-2)}
  .fipe-legenda i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:baseline}
  table.fipe-tabela{width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed;margin-top:4px}
  table.fipe-tabela th{background:var(--fundo-card);text-align:left;font-weight:700;padding:8px 10px;border:1px solid var(--borda)}
  table.fipe-tabela td{padding:8px 10px;border:1px solid var(--borda);vertical-align:top;overflow-wrap:anywhere}
  table.fipe-tabela td.num,table.fipe-tabela th.num{text-align:right;white-space:nowrap}
  table.fipe-tabela td.pos{color:var(--verde-escuro);font-weight:600}
  table.fipe-tabela td.neg{color:var(--vermelho);font-weight:600}
  .ck,.x{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;vertical-align:middle}
  .ck svg,.x svg{width:18px;height:18px;display:block}
  .ck svg{fill:var(--verde)}
  .x svg{fill:var(--vermelho)}
  .na{color:var(--muted);font-weight:800}
  /* Layout especificação */
  .spec-2col .campos{grid-template-columns:repeat(2,minmax(0,1fr)) !important}
  .spec-titulo{font-weight:800;font-size:11.5px;text-transform:uppercase;margin:10px 0 6px;color:var(--texto)}
  .spec-mini-bloco{border:1px solid var(--borda-2);border-left:4px solid var(--verde);border-radius:6px;padding:9px 12px;margin:6px 0 10px;background:var(--fundo-card);break-inside:avoid}.spec-mini-bloco.atencao{border-left-color:var(--amarelo-borda);background:#fffbeb}.spec-mini-bloco .linha{display:flex;gap:8px;padding:3px 0;border-bottom:1px dotted var(--borda);font-size:10.5px}.spec-mini-bloco .linha:last-child{border-bottom:0}.spec-mini-bloco .linha b{flex:0 0 42%;color:var(--muted);font-weight:700}.spec-mini-bloco .linha span{flex:1;min-width:0;overflow-wrap:anywhere}
  .spec-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
  .dup-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 16px;padding:10px 0;font-size:10.5px;line-height:1.5}
  .dup-grid b{color:#3e3e40}
  .spec-card{background:var(--fundo-card);border:1px solid var(--borda-2);border-radius:6px;padding:10px;font-size:10.5px;line-height:1.6;break-inside:avoid}
  .spec-card b{color:var(--muted);font-weight:600}
  .spec-pares{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;font-size:11px}
  .spec-pares b{color:var(--muted);font-weight:600}
  .spec-debitos>div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dotted var(--borda);padding:6px 0}
  .spec-debitos>div b{white-space:nowrap}
  .spec-2col>.st-item{display:inline-block;width:calc(50% - 8px);vertical-align:top}
  .spec-3col .campos{grid-template-columns:repeat(3,minmax(0,1fr)) !important}
  .spec-titulo-principal{flex:1 1 100%;text-align:center;font-weight:800;font-size:18px;letter-spacing:1px;margin-bottom:6px}.spec-titulo-principal small{display:block;margin-top:2px;font-size:12px;letter-spacing:.28em;color:var(--azul-claro)}
  .spec-placa-wrapper{flex:1 1 auto;text-align:center}
  .spec-placa-wrapper small{font-weight:800;font-size:12px}
  .spec-leiloes{display:grid;gap:12px}
  .spec-leilao-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .spec-leilao-item{min-width:0;break-inside:avoid}
  .spec-leilao-item>b{display:block;font-weight:700;font-size:10px;margin-bottom:5px;overflow-wrap:anywhere}
  .spec-leilao-value{min-height:38px;border:1px solid var(--borda-2);border-radius:6px;background:var(--fundo-card);padding:8px 10px;font-size:10.5px;font-weight:600;color:var(--texto-2);overflow-wrap:anywhere;white-space:pre-wrap}
  .recall-card{width:100%;background:#f4f5f7;border-radius:10px 10px 0 0;overflow:hidden;margin-bottom:16px;font-family:Inter,Arial,sans-serif}
  .recall-header{background:var(--azul);border-left:5px solid var(--azul-claro);height:42px;display:flex;align-items:center;gap:10px;padding:0 14px;color:#fff;font-weight:700;font-size:15px}
  .recall-icon-tag{display:inline-block;width:14px;height:14px;background:#fff;border-radius:2px;position:relative}
  .recall-icon-tag::after{content:'';position:absolute;inset:3px;background:var(--azul)}
  .recall-body{padding:14px}
  .recall-cols{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin-bottom:10px}
  .recall-col{font-size:12px;line-height:1.6}
  .recall-row{border-bottom:1px dotted #d1d5db;padding:4px 0}
  .recall-row b{margin-right:4px}
  .recall-table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
  .recall-table th,.recall-table td{padding:6px 4px;text-align:left;vertical-align:top}
  .recall-table th{font-weight:700;border-bottom:1px solid #d1d5db}
  .recall-table tr td{border-bottom:0}
  .recall-table th:nth-child(1){width:51%}
  .recall-table th:nth-child(2){width:37%}
  .recall-table th:nth-child(3){width:12%}
  .spec-validacao{display:flex;align-items:center;justify-content:center;gap:14px;margin:18px 0;padding:14px;border:1px solid var(--verde-borda);border-radius:8px;background:var(--verde-bg)}
  .spec-validacao img{width:90px;height:90px;flex:none}
  .spec-validacao b{color:var(--verde-escuro);font-size:11px}
  .spec-validacao small{color:var(--texto-2);font-size:9px;overflow-wrap:anywhere}
  .spec-selos{display:flex;gap:12px;justify-content:center;margin:18px 0 8px;flex-wrap:wrap}
  .selo{border:2px solid var(--verde);color:var(--verde-escuro);font-weight:800;font-size:11px;padding:6px 14px;border-radius:20px;display:inline-flex;align-items:center;gap:7px}.selo svg{width:13px;height:13px;fill:currentColor}
  .spec-fim{text-align:center;font-weight:800;font-size:13px;margin:10px 0 16px;letter-spacing:1px}

  .gauge-box{background:var(--fundo-card);border:1px solid var(--borda-2);border-radius:12px;padding:24px 10px 16px;text-align:center;margin-bottom:16px}
  .gauge-box svg{width:190px;height:110px}
  .gauge-box .nivel{font-weight:800;font-size:16px;margin-top:6px}
  .parecer-resumo{background:#fff;border:1px solid var(--borda-2);border-radius:10px;padding:14px 16px;margin-bottom:18px;color:var(--texto-2);line-height:1.6;white-space:pre-wrap}
  .legenda{background:#fff8f3;border:1px solid #f3dfd1;border-radius:12px;padding:18px}
  .legenda>p{color:var(--texto-2);margin-bottom:14px;line-height:1.6}
  .nivel-card{background:#fff;border:1px solid var(--borda-2);border-radius:10px;padding:12px 14px 12px 44px;position:relative;margin-bottom:12px}
  .nivel-card::before{content:"";position:absolute;left:16px;top:16px;width:14px;height:14px;border-radius:50%;background:var(--cor)}
  .nivel-card h4{font-size:13px;margin-bottom:3px}
  .nivel-card p{color:var(--texto-2);line-height:1.55}
  .obs{background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 14px 12px 44px;position:relative;color:#92400e}
  .obs::before{content:"!";position:absolute;left:16px;top:12px;font-size:14px;font-weight:800;color:#b45309;width:18px;height:18px;border:2px solid #f59e0b;border-radius:50%;display:flex;align-items:center;justify-content:center}
  .obs h4{font-size:13px;color:#92400e;margin-bottom:3px}

  .odometro{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;row-gap:12px}
  .odometro div{border-bottom:1px dotted var(--borda);padding-bottom:3px}
  .odometro b{font-weight:700}
  .odometro span{color:var(--muted)}

  .avisos{border-top:1px solid var(--borda);margin-top:12px;padding-top:24px}
  .avisos h3{font-size:13px;text-transform:uppercase;margin-bottom:14px;font-weight:700}
  .avisos p{color:var(--muted);text-align:justify;margin-bottom:12px;font-size:10.5px;line-height:1.65}

  .vazio{color:var(--muted);font-style:italic}

  @media screen and (max-width:900px){
    .campos{grid-template-columns:repeat(2,minmax(0,1fr))}
  }
  @media screen and (max-width:720px){
    .alertas{grid-template-columns:repeat(2,1fr);gap:10px}
    .campos,.status-grid,.spec-status-grid,.spec-leilao-grid,.registro,.odometro,.fipe-cards,.dup-grid,.spec-cards,.recall-cols{grid-template-columns:1fr !important}
    .spec-2col .campos,.spec-3col .campos{grid-template-columns:1fr !important}
    .pagina{padding:14px 10px 28px}
    .secao>.corpo{padding:12px}
    .campo{flex-direction:column;align-items:flex-start;gap:2px}
    .campo .v{text-align:left}
    .cabecalho .info{min-width:0}
    table.comp{table-layout:auto}
    table.comp th,table.comp td{padding:8px}
  }

  @page{size:A4;margin:12mm 10mm}
  @media print{
    body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .pagina{max-width:none;padding:0;width:100%}
    .toolbar{display:none !important}
    /* Evita apenas quebras dentro de registros/cards pequenos.
       Seções grandes devem fluir entre páginas — break-inside:avoid
       nelas empurra a seção inteira e deixa grandes espaços em branco. */
    .registro,.st-box,.fipe-card{break-inside:avoid}
    .secao{break-inside:auto;margin-bottom:6px !important}
    .secao>.corpo{padding:10px 12px 8px !important}
    .secao>.titulo{padding:8px 12px !important}
    .quebra{break-before:auto}
    .alertas{grid-template-columns:repeat(4,minmax(0,1fr)) !important;margin-bottom:8px !important}
    .campos{grid-template-columns:repeat(2,minmax(0,1fr)) !important;column-gap:18px;row-gap:8px}
    .spec-3col .campos{grid-template-columns:repeat(3,minmax(0,1fr)) !important;column-gap:12px}
    .campo{flex-direction:column !important;gap:2px;align-items:stretch;padding-bottom:4px;overflow:hidden}
    .campo .l{flex:none;font-size:10px;line-height:1.3}
    .campo .v{text-align:left;flex:none;font-size:11px;line-height:1.45;overflow-wrap:anywhere;word-break:break-word}
    .spec-2col .campos{grid-template-columns:repeat(2,minmax(0,1fr)) !important;column-gap:18px}
    .registro{grid-template-columns:repeat(2,minmax(0,1fr)) !important;padding:8px;margin-bottom:6px}
    .status-grid,.spec-status-grid{grid-template-columns:repeat(3,minmax(0,1fr)) !important;row-gap:6px}
    .odometro{grid-template-columns:1fr 1fr !important}
    .fipe-cards{grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:6px;margin-bottom:8px}
    .caixa-destaque{padding:8px;margin-bottom:8px}
    .legenda{padding:10px}
    .gauge-box{padding:12px 10px 8px;margin-bottom:8px}
    table.comp{table-layout:fixed}
  }
</style>
</head>
<body>
<div class="pagina" id="relatorio"></div>
<script id="dados-consulta" type="application/json">__DATA__</script>
<script>
(function () {
  var LOGO_PADRAO = "";
  var I = {
    carro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11v7a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7zm2.2-1h9.6l-1-3H8.2l-1 3zM7.5 16a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm9 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm7.7 11.3 3 3-1.4 1.4-3-3 1.4-1.4z"/></svg>',
    gavel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 13-7.5 7.5a2.1 2.1 0 0 1-3-3L11 10"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/></svg>',
    siren: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 18h14"/><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m17.66 6.34 1.41-1.41"/></svg>',
    shieldCheck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a5 5 0 0 0-6.6 6.6L3 18a2.1 2.1 0 0 0 3 3l5.1-5.1a5 5 0 0 0 6.6-6.6L14 13l-3-3z"/></svg>',
    fileSearch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"/><path d="M14 2v6h6"/><path d="M14 2l6 6"/><circle cx="16" cy="16" r="3"/><path d="m18.2 18.2 2.3 2.3"/></svg>',
    mapa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3l6 2 6-2v16l-6 2-6-2-6 2V5l6-2zm0 2.2L5 6.5v12.3l4-1.3V5.2zm2 0v12.3l4 1.3V6.5l-4-1.3zm6 1.3v12.3l2-.7V5.8l-2 .7z"/></svg>',
    id: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2v10h16V7H4zm2 2h5v2H6V9zm0 4h5v2H6v-2zm8-4h4v6h-4V9z"/></svg>',
    dinheiro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm1 2v8h16V8H4zm8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>',
    cadeado: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h1zm2 0h6V8a3 3 0 0 0-6 0v2zm-3 2v7h12v-7H6z"/></svg>',
    venda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12l9-9h7v7l-9 9-7-7zm11-7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1 3h2v2h-2V7zm0 4h2v6h-2v-6z"/></svg>',
    setas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11l-2.5-2.5L17 3l5 5-5 5-1.5-1.5L18 9H7V7zm10 10H6l2.5 2.5L7 21l-5-5 5-5 1.5 1.5L6 15h11v2z"/></svg>',
    recall: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 5h-2v6l5 3 1-1.7-4-2.3V7z"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 4v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-4zm0 2.2L6 6.8V12c0 3.9 2.6 6.9 6 8 3.4-1.1 6-4.1 6-8V6.8l-6-2.6z"/></svg>',
    martelo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20l6-6 2 2-6 6H2v-2zm9.5-11.5l3-3 7 7-3 3-1-1-2 2-2-2 2-2-4-4z"/></svg>',
    paleta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 1 1 0-4h6a8 8 0 0 0-6-11zm-4 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm4-2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm4 2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg>',
    triangulo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2L12 3zm0 4.5L5.5 19h13L12 7.5zM11 10h2v5h-2v-5zm0 6h2v2h-2v-2z"/></svg>',
    carrinho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 4h2l2.2 10.4A2 2 0 0 0 9.2 16H17a2 2 0 0 0 1.9-1.4L21 7H6.3l-.4-2H3V4z"/></svg>',
    velocimetro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a9 9 0 0 0-7.7 13.6l1.7-1A7 7 0 1 1 19 14a7 7 0 0 1-1 3.6l1.7 1A9 9 0 0 0 12 5zm0 4 3 5-1.4 1.4L11 13l1-4z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2l-3.5-3.5L4 14.2 9 19l11-11-1.5-1.5z"/></svg>',
    erro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm3.5 13.1L13.4 13l2.1-2.1-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4z"/></svg>',
    seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 16.6L13.2 12 8.6 7.4 10 6l6 6-6 6z"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6h1a3 3 0 0 1 3 3v5h-4v4H6v-4H2v-5a3 3 0 0 1 3-3h1zm2-4v4h8V5H8zm8 14v-4H8v4h8zm4-4v-2a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v2h2v-2h12v2h2z"/></svg>'
  };
  var ICONES_ALERTA = { sinistro: I.siren, acidente: I.siren, leilao: I.gavel, info: I.fileSearch, roubo: I.shieldCheck, judicial: I.lock, recall: I.wrench };
  var reportIcons = {};
  function reportIcon(key, fallback) {
    var src = reportIcons && reportIcons[key];
    return src ? '<img class="report-icon" src="' + esc(src) + '" alt="">' : fallback;
  }
  function reportIconKey(texto) {
    var t = String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (/leilao/.test(t)) return "auction";
    if (/roubo|furto/.test(t)) return "vehicleRisk";
    if (/judicial|gravame|restric|renajud/.test(t)) return "judicial";
    if (/sinistro|acidente|avaria|colis/.test(t)) return "collision";
    if (/comercializ|remarketing|venda direta|seguradora|banco/.test(t)) return "commercial";
    if (/recall/.test(t)) return "warning";
    return "siren";
  }
  function iconeSelo(texto, atencao) {
    var key = reportIconKey(texto);
    return reportIcon(atencao && key === "siren" ? "warning" : key, I.fileSearch);
  }

  function esc(v) { return String(v == null ? "" : v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function vazio(x) {
    if (x == null) return true;
    if (Array.isArray(x)) return x.length === 0;
    if (typeof x === "object") return Object.keys(x).length === 0;
    return String(x).trim() === "";
  }
  function textoOuVazio(v) { return vazio(v) ? '<span class="vazio">Não informado</span>' : '<div class="texto-formatado">' + esc(v) + '</div>'; }

  function secao(icone, titulo, corpo, opts) {
    opts = opts || {};
    var t = '<div class="titulo ' + (opts.teal ? "teal" : "") + '">' + (I[icone] || "") + '<span>' + esc(titulo) + '</span></div>';
    var cls = "secao " + (opts.classe || "");
    return '<section class="' + cls + '">' + t + '<div class="corpo" ' + (opts.semPadding ? 'style="padding:0"' : '') + '>' + corpo + '</div></section>';
  }

  function campos(lista) {
    if (!lista || !lista.length) return '<span class="vazio">Nenhuma informação disponível.</span>';
    return '<div class="campos">' + lista.map(function (p) {
      var label = Array.isArray(p) ? p[0] : (p.label || p.chave || "");
      var valor = Array.isArray(p) ? p[1] : (p.valor != null ? p.valor : "");
      return '<div class="campo"><span class="l">' + esc(label) + ':</span><span class="v">' + esc(valor) + '</span></div>';
    }).join("") + '</div>';
  }

  function registros(lista, subtitulo) {
    if (vazio(lista)) return "";
    return (subtitulo ? '<div class="subtitulo">' + esc(subtitulo) + '</div>' : "") +
      lista.map(function (r) {
        return '<div class="registro">' + Object.keys(r).map(function (k) {
          return '<div class="item"><div class="l">' + esc(k) + '</div><div class="v">' + esc(r[k]) + '</div></div>';
        }).join("") + '</div>';
      }).join("");
  }

  function leilaoRegistros(lista) {
    if (vazio(lista)) return "";
    return '<div class="spec-leiloes">' + lista.map(function (registro, index) {
      return '<div class="spec-card"><div class="subtitulo">Registro de leilão ' + (index + 1) + '</div><div class="spec-leilao-grid">' +
        Object.keys(registro).map(function (chave) {
          var valor = registro[chave];
          return '<div class="spec-leilao-item"><b>' + esc(chave) + '</b><div class="spec-leilao-value">' + esc(valor == null || String(valor).trim() === '' ? 'Não informado' : valor) + '</div></div>';
        }).join("") + '</div></div>';
    }).join("") + '</div>';
  }

  function stBox(s) {
    var ok = !s || s.status === "ok";
    var ic = ok ? I.ok : reportIcon(reportIconKey((s.titulo || "") + " " + (s.descricao || s.resposta || "")), I.erro);
    var titulo = ok ? "Nada consta" : esc(s.titulo || "Alerta");
    var descricao = String(s && (s.descricao || s.resposta) || "").trim();
    var desc = descricao ? '<span>' + esc(descricao) + '</span>' : '';
    return '<div class="st-box ' + (ok ? "st-ok" : "st-alerta") + '">' + ic + '<div><b>' + titulo + '</b>' + desc + '</div></div>';
  }

  function stItem(rotulo, s, full) {
    var val = s && (s.valor != null && s.valor !== "" ? s.valor : s.texto != null && s.texto !== "" ? s.texto : s.titulo);
    var alerta = s && s.status === "alerta";
    var texto = String(val || "").trim();
    var textoGenerico = /^aten[cç][aã]o:\s*consta apontamento\b/i.test(texto);
    var titulo = alerta ? (s.titulo || (textoGenerico || texto.length > 64 ? "Consta apontamento" : texto || "Consta registro")) : "Nada consta";
    var detalhe = String(s && (s.descricao || s.resposta) || "").trim();
    if (!detalhe && texto && texto.toLowerCase() !== String(titulo).toLowerCase()) {
      detalhe = texto;
    }
    if (detalhe.toLowerCase() === String(titulo).toLowerCase()) detalhe = "";
    var iconKey = reportIconKey(rotulo + " " + texto);
    var box = '<div class="st-box ' + (alerta ? "st-alerta" : "st-ok") + '">' + (alerta ? reportIcon(iconKey, I.erro) : I.ok) +
      '<div><b>' + esc(titulo) + '</b>' + (detalhe ? '<span>' + esc(detalhe) + '</span>' : '') + '</div></div>';
    return '<div class="st-item' + (full ? " full" : "") + '"><div class="l">' + esc(rotulo) + '</div>' + box + '</div>';
  }

  function compactStatusCard(rotulo, valor, positivo, atencao) {
    var texto = String(valor == null ? "" : valor).trim();
    var generico = /^aten[cç][aã]o:\s*consta apontamento\b/i.test(texto);
    var titulo = positivo ? (generico || texto.length > 64 ? "Consta apontamento" : texto || "Consta registro") : "Nada consta";
    var detalhe = texto && texto.toLowerCase() !== titulo.toLowerCase() ? texto : "";
    var status = positivo ? (atencao ? "st-atencao" : "st-alerta") : "st-ok";
    var iconKey = reportIconKey(rotulo + " " + texto);
    var icone = positivo
      ? reportIcon(atencao && iconKey === "siren" ? "warning" : iconKey, atencao ? I.triangulo : I.erro)
      : I.ok;
    return '<div><div class="l" style="font-weight:700;margin-bottom:6px">' + esc(rotulo) + '</div>' +
      '<div class="status-card ' + status + '">' +
      icone + '<div class="status-card-content"><b>' + esc(titulo) + '</b>' +
      (detalhe ? '<span>' + esc(detalhe) + '</span>' : '') + '</div></div></div>';
  }

  function faixaStatus(s) {
    if (!s) return "";
    var ok = s.status !== "alerta";
    var ic = ok ? I.ok : reportIcon(reportIconKey((s.titulo || "") + " " + (s.descricao || "")), I.triangulo);
    var titulo = s.titulo || (ok ? "Nada consta" : "Alerta identificado");
    return '<section class="secao status ' + (ok ? "" : "alerta-st") + '"><div class="titulo">' + ic + '<span>' + esc(s.tituloDaFaixa || s.texto || s.titulo || "Status") + '</span></div>' +
      '<div class="corpo">' + stBox({ status: ok ? "ok" : "alerta", titulo: titulo, descricao: s.descricao || " " }) + '</div></section>';
  }

  function gauge(nivel) {
    var ang = { vermelho: -60, amarelo: 0, verde: 60 }[nivel];
    if (ang == null) ang = 0;
    var cor = { vermelho: "#dc2626", amarelo: "#f59e0b", verde: "#10b981" }[nivel] || "#6b7280";
    var rotulo = { vermelho: "VERMELHO - ALERTA", amarelo: "AMARELO - ATENÇÃO", verde: "VERDE - TUDO OK" }[nivel] || "EM ANÁLISE";
    function arco(a1, a2, c) {
      var r = 80, cx = 100, cy = 100;
      var p = function (a) { var t = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
      var s = p(a1), e = p(a2);
      return '<path d="M' + s[0] + ' ' + s[1] + ' A' + r + ' ' + r + ' 0 0 1 ' + e[0] + ' ' + e[1] + '" stroke="' + c + '" stroke-width="16" fill="none"/>';
    }
    return '<div class="gauge-box"><svg viewBox="0 0 200 110">' +
      '<path d="M12 100 A88 88 0 0 1 188 100" stroke="#e5e7eb" stroke-width="4" fill="none"/>' +
      arco(-90, -32, "#ef4444") + arco(-30, 18, "#f59e0b") + arco(20, 90, "#10b981") +
      '<g transform="rotate(' + ang + ' 100 100)"><line x1="100" y1="100" x2="100" y2="38" stroke="#111827" stroke-width="5" stroke-linecap="round"/></g>' +
      '<circle cx="100" cy="100" r="9" fill="#111827"/></svg>' +
      '<div class="nivel" style="color:' + cor + '">' + rotulo + '</div></div>';
  }

  function secaoFlexivel(icone, titulo, valor, opts) {
    if (vazio(valor)) return "";
    if (typeof valor === 'string') return secao(icone, titulo, textoOuVazio(valor), opts);
    if (Array.isArray(valor)) {
      // array of records or pairs
      if (valor.length && Array.isArray(valor[0])) return secao(icone, titulo, campos(valor), opts);
      return secao(icone, titulo, registros(valor), opts);
    }
    if (typeof valor === 'object') {
      var regs = registros([valor]);
      return secao(icone, titulo, regs || textoOuVazio(JSON.stringify(valor)), opts);
    }
    return secao(icone, titulo, textoOuVazio(String(valor)), opts);
  }

  function fmtBRL(n, semCentavos) {
    if (n == null || n === "") return "—";
    n = typeof n === "string" ? Number(String(n).replace(/[^\d,-]/g, "").replace(",", ".")) : Number(n);
    if (!isFinite(n)) return "—";
    var neg = n < 0;
    var abs = Math.abs(n);
    var int = Math.floor(abs).toString();
    if (semCentavos) { int = Math.round(abs).toString(); int = int.replace(/\B(?=(\d{3})+(?!\d))/g, "."); return (neg ? "-R$ " : "R$ ") + int; }
    var dec = Math.round((abs - Math.floor(abs)) * 100).toString();
    if (dec.length < 2) dec = "0" + dec;
    int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-R$ " : "R$ ") + int + "," + dec;
  }
  function fmtPct(n, sinal) {
    if (n == null || isNaN(n)) return "—";
    var txt = (sinal && n > 0 ? "+" : "") + String(n).replace(".", ",") + "%";
    return txt;
  }
  function fipeSecao(f) {
    if (vazio(f)) return "";
    if (typeof f === "string" || Array.isArray(f)) return secaoFlexivel("recall", "Histórico FIPE", f);
    // formato estruturado { marca, modelo, codigo, anoModelo, referencia, inicial, final, variacao_pct, variacao_nom, historico }
    var titulo = [f.marca, f.modelo].filter(Boolean).join(" ") || "Histórico FIPE";
    var sub = [f.codigo ? ("Tabela FIPE - Código " + f.codigo) : "", f.anoModelo ? ("Ano modelo " + f.anoModelo) : "", f.referencia ? ("Ref. " + f.referencia) : ""].filter(Boolean).join(" · ");
    var hist = f.historico || [];
    var refIni = (hist.length ? hist[0].referencia : "") || "";
    var refFim = (hist.length ? hist[hist.length - 1].referencia : "") || f.referencia || "";
    var valIni = f.inicial != null ? f.inicial : (hist.length ? hist[0].valor : null);
    var valFim = f.final != null ? f.final : (hist.length ? hist[hist.length - 1].valor : null);
    var pctCls = (f.variacao_pct != null && f.variacao_pct < 0) ? "neg" : "pos";
    var lblIni = refIni ? ("Valor em " + refIni) : "Valor inicial";
    var lblFim = refFim ? ("Valor em " + refFim) : "Valor final";
    var corpo = '<div class="fipe-head"><b>' + esc(titulo) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' +
      '<div class="fipe-cards fipe-2col">' +
      '<div class="fipe-card"><div class="fl">' + esc(lblIni) + '</div><div class="fv">' + esc(fmtBRL(valIni, true)) + '</div></div>' +
      '<div class="fipe-card"><div class="fl">' + esc(lblFim) + '</div><div class="fv">' + esc(fmtBRL(valFim, true)) + '</div></div>' +
      '<div class="fipe-card"><div class="fl">Variação acumulada</div><div class="fv ' + pctCls + '">' + esc(fmtPct(f.variacao_pct, true)) + '</div></div>' +
      '<div class="fipe-card"><div class="fl">Variação em reais</div><div class="fv">' + esc(fmtBRL(f.variacao_nom, true)) + '</div></div>' +
      '</div>';
    if (hist.length) {
      var W = 880, H = 300, PL = 52, PR = 44, PT = 14, PB = 46;
      var vals = hist.map(function (x) { return x.valor || 0; });
      var pcts = hist.map(function (x) { return x.variacao_pct; }).filter(function (x) { return x != null; });
      var maxV = Math.max.apply(null, vals.concat([0])) || 1;
      var minP = pcts.length ? Math.min.apply(null, pcts.concat([0])) : 0;
      var maxP = pcts.length ? Math.max.apply(null, pcts.concat([0])) : 0;
      if (minP === maxP) { minP -= 1; maxP += 1; }
      var n = hist.length;
      var slot = (W - PL - PR) / n;
      var yV = function (v) { return PT + (H - PT - PB) * (1 - v / maxV); };
      var yP = function (p) { return PT + (H - PT - PB) * (1 - (p - minP) / (maxP - minP)); };
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="Histórico FIPE">';
      // grade + eixo esquerdo (R$)
      var steps = 5;
      for (var g = 0; g <= steps; g++) {
        var vv = maxV * g / steps;
        var yy = yV(vv);
        var lbl = vv >= 1000 ? ("R$ " + Math.round(vv / 100) / 10 + "k") : ("R$ " + Math.round(vv));
        s += '<line x1="' + PL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - PR) + '" y2="' + yy.toFixed(1) + '" stroke="#e5e7eb" stroke-width="1"/>' +
             '<text x="' + (PL - 6) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end" font-size="9" fill="#6b7280">' + esc(lbl) + '</text>';
      }
      // linha zero do eixo % quando há negativos
      if (minP < 0) {
        var yz = yP(0);
        s += '<line x1="' + PL + '" y1="' + yz.toFixed(1) + '" x2="' + (W - PR) + '" y2="' + yz.toFixed(1) + '" stroke="#9ca3af" stroke-width="1" stroke-dasharray="3,3"/>';
      }
      // barras azuis para o valor FIPE
      var bw = 26;
      hist.forEach(function (x, i) {
        var cx = PL + slot * i + slot / 2;
        var y0 = yV(0), y = yV(x.valor || 0);
        s += '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, y0 - y).toFixed(1) + '" fill="#3e3e40"/>';
        if (n <= 25 || i % Math.ceil(n / 20) === 0) {
          s += '<text x="' + cx.toFixed(1) + '" y="' + (H - PB + 14) + '" text-anchor="end" font-size="8.5" fill="#6b7280" transform="rotate(-38 ' + cx.toFixed(1) + ' ' + (H - PB + 14) + ')">' + esc(x.referencia) + '</text>';
        }
      });
      // linha de variação %
      if (pcts.length) {
        var pts = [];
        hist.forEach(function (x, i) {
          if (x.variacao_pct == null) return;
          var cx = PL + slot * i + slot / 2;
          pts.push([cx, yP(x.variacao_pct), x]);
        });
        var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
        s += '<path d="' + d + '" fill="none" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="4,3"/>';
        pts.forEach(function (p) {
          s += '<rect x="' + (p[0] - 3.5).toFixed(1) + '" y="' + (p[1] - 3.5).toFixed(1) + '" width="7" height="7" fill="#fff" stroke="#dc2626" stroke-width="1.4" transform="rotate(45 ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"/>';
        });
        // rótulos % máx/mín
        var srt = pts.slice().sort(function (a, b) { return b[2].variacao_pct - a[2].variacao_pct; });
        if (srt.length) {
          var mx = srt[0], mn = srt[srt.length - 1];
          s += '<text x="' + (W - PR + 4) + '" y="' + mx[1].toFixed(1) + '" font-size="9" fill="#dc2626">' + esc(fmtPct(mx[2].variacao_pct, true)) + '</text>';
          if (mn !== mx) s += '<text x="' + (W - PR + 4) + '" y="' + (mn[1] + 3).toFixed(1) + '" font-size="9" fill="#dc2626">' + esc(fmtPct(mn[2].variacao_pct, true)) + '</text>';
        }
      }
      // eixo direito rótulo
      s += '<text x="' + (W - 4) + '" y="' + (PT + 2) + '" text-anchor="end" font-size="9" fill="#6b7280">%</text>';
      s += '</svg>';
      corpo += '<div class="fipe-legenda"><span><i style="background:#3e3e40"></i>Valor FIPE</span><span><i style="background:#dc2626"></i>Variação anual (%)</span></div>' + s;
    }
    return secao("recall", "Histórico FIPE", corpo, { classe: "quebra" });
  }

  function render(d) {
    reportIcons = d.reportIcons || {};
    var h = [];
    var c = d.consulta || {};

    h.push('<div class="toolbar"><button class="btn-print" onclick="window.print()">' + I.print + '<span>Imprimir / Salvar PDF</span></button></div>');

    if (c.indisponivel) {
      h.push('<div class="banner-indisponivel">Consulta com indisponibilidade/retorno parcial: ' + esc(c.indisponivel) + '</div>');
    }

    var realizadaRaw = String(c.realizadaEm || '');
    var realizada = realizadaRaw.length > 14 ? realizadaRaw.slice(0, 10) + ' às ' + realizadaRaw.slice(11, 16) : realizadaRaw;
    h.push('<header class="cabecalho' + (d.spec ? ' spec-header' : '') + '">' +
      '<div class="logo">' + (c.logoUrl ? '<img src="' + esc(c.logoUrl) + '" alt="Logo">' : '') + '</div>' +
      (d.spec && d.spec.titulo ? '<div class="spec-titulo-principal">' + esc(d.spec.titulo) + (d.spec.subtitulo ? '<small>' + esc(d.spec.subtitulo) + '</small>' : '') + '</div>' : '') +
      '<div class="info"><div><b>CONSULTA Nº:</b> ' + esc(c.numero || '-') + '</div>' +
      (d.spec ? '<div><b>CONFIDENCIAL PARA:</b> ' + esc(c.clienteNome || '-') + '</div>' : '') +
      '<div><b>REALIZADA EM:</b> ' + esc(realizada || '-') + '</div>' +
      (!d.spec ? '<div><b>PRODUTO:</b> ' + esc(c.produto || 'Auto Perícia Gold') + '</div>' : '') + '</div>' +
      (d.spec ? '<div class="spec-placa-wrapper"><small>' + esc(c.uf || '') + ' -</small>' +
        '<div class="placa-mercosul"><div class="num">' + esc(c.placa || '-') + '</div></div></div>' :
        '<div class="placa-mercosul"><div class="topo"><span>MERCOSUL</span><span>BRASIL</span><span class="bandeira"></span></div>' +
        '<div class="num">' + esc(c.placa || '-') + '</div></div>') +
      '<div class="modelo-carro">' + I.carro + '<div>' + esc(c.marcaModelo || '') + '</div></div>' +
      '</header>');

    if (d.spec && ((d.spec.selos && d.spec.selos.length) || d.spec.csv)) {
      var selosHtml = (d.spec.selos || []).map(function (texto) {
        var amarelo = typeof texto === 'string' && texto.indexOf('@AMARELO@') === 0;
        var label = amarelo ? texto.slice(9) : texto;
        return '<div class="alerta' + (amarelo ? ' atencao' : '') + '">' + iconeSelo(label, amarelo) + '<span>' + esc(label) + '</span></div>';
      }).join('');
      if (d.spec.acidenteAvaria) selosHtml += '<div class="alerta">' + reportIcon("collision", I.siren) + '<span>ALERTA DE ACIDENTE / AVARIA</span></div>';
      if (d.spec.csv) selosHtml += '<div class="alerta atencao csv-selo">' + reportIcon("commercial", I.fileSearch) + '<span>CONSTA CERTIFICADO DE SEGURANÇA VEICULAR</span></div>';
      h.push('<div class="alertas">' + selosHtml + '</div>');
    } else if (!d.spec && !vazio(d.alertas)) {
      h.push('<div class="alertas">' + d.alertas.map(function (a) {
        var cls = a.tipo === "atencao" ? " atencao" : a.tipo === "ok" ? " ok" : "";
        var iconKey = ({ sinistro: "collision", acidente: "collision", leilao: "auction", info: "commercial", roubo: "vehicleRisk", judicial: "judicial", recall: "warning" })[a.icone] || "siren";
        return '<div class="alerta' + cls + '">' + reportIcon(iconKey, ICONES_ALERTA[a.icone] || ICONES_ALERTA.info) + '<span>' + esc(a.texto) + '</span></div>';
      }).join("") + '</div>');
    }

    // ===================== LAYOUT ESPECIFICAÇÃO (27 itens) =====================
    if (d.spec) {
      var s = d.spec;
      var bandeira = function (rotulo, valor, positivo) {
        return compactStatusCard(rotulo, valor, positivo);
      };
      var blocoTitulo = function (texto, cor) {
        return '<div class="spec-titulo"' + (cor ? ' style="color:' + cor + '"' : '') + '>' + esc(texto) + '</div>';
      };
      var miniBloco = function (linhas, atencao) {
        return '<div class="spec-mini-bloco' + (atencao ? ' atencao' : '') + '">' + linhas.map(function (par) {
          return '<div class="linha"><b>' + esc(par[0]) + '</b><span>' + esc(par[1]) + '</span></div>';
        }).join('') + '</div>';
      };

      // 3. Dados de Fabricação
      if (s.fabricacao && s.fabricacao.length) h.push(secao("carro", "Dados de Fabricação do Veículo", campos(s.fabricacao), { classe: 'spec-3col' }));

      // 4 + 5 — eixos só aparecem quando preenchidos
      var vn = s.veiculoNacional.filter(function (p) { return !/^Eixo (Traseiro Dif|auxiliar)$/.test(p[0]) || (p[1] && p[1] !== '0' && p[1] !== '-'); });
      h.push(secao("carro", "Informações do veículo - Base Nacional", campos(vn), { classe: 'spec-2col' }));
      h.push(secao("info", "Restrições e outras informações",
        '<div class="spec-status-grid">' +
        bandeira('Outras informações', s.restricoesTexto, s.restricoesTexto !== 'NADA CONSTA') +
        bandeira('Queixa ativa', s.queixaAtiva ? 'Existe ocorrência de roubo e furto' : 'Não existe queixa de roubo e furto ativa', s.queixaAtiva) +
        bandeira('Histórico de roubo e furto', s.historicoRfAtivo ? 'Existe histórico de roubo e furto' : 'Não existe histórico de roubo e furto', s.historicoRfAtivo) +
        '</div>'));

      // 6
      if (s.ocorrencias && s.ocorrencias.length) {
        h.push(secao("escudo", "Histórico de ocorrências", '<div class="spec-cards">' + s.ocorrencias.map(function (o) {
          return '<div class="spec-card"><div><b>Ocorrência:</b> ' + esc(o.ocorrencia) + '</div><div><b>Ano:</b> ' + esc(o.ano) + '</div><div><b>Órgão de segurança:</b> ' + esc(o.orgaoSeguranca) + '</div><div><b>Nº do boletim:</b> ' + esc(o.numeroBo) + '</div><div><b>Município/UF:</b> ' + esc(o.municipioUf) + '</div><div><b>Data da ocorrência:</b> ' + esc(o.dataOcorrencia) + '</div></div>';
        }).join('') + '</div>'));
      }

      // 7 — comparativo 4 linhas (somente Gold)
      if (!s.essencial && s.comparativo) {
        h.push(secao("setas", "Comparativo de Componentes Veiculares",
          '<table class="comp"><thead><tr><th>COMPONENTE</th><th>FÁBRICA</th><th>ESTADUAL</th><th>COMPARATIVO</th></tr></thead><tbody>' +
          s.comparativo.map(function (r) {
            var ico = r.status === 'ok' ? '<span class="ck">' + I.ok + '</span>' : r.status === 'diferente' ? '<span class="x">' + I.erro + '</span>' : '<span class="na">—</span>';
            return '<tr><td>' + esc(r.componente) + '</td><td>' + esc(r.fabrica) + '</td><td>' + esc(r.estadual) + '</td><td>' + ico + '</td></tr>';
          }).join('') + '</tbody></table>', { semPadding: true }));
      }

      // 8 (somente Gold)
      if (!s.essencial) h.push(secao("info", "E-Decodificador de chassi", '<div class="spec-pares">' + s.decodificador.map(function (p) {
        return '<div><b>' + esc(p[0]) + ':</b> ' + esc(p[1]) + '</div>';
      }).join('') + '</div>'));

      // 9 + 10
      h.push(secao("mapa", "Dados atuais do veículo", s.estadualIndisponivel ? '<div class="v"><b>' + esc(s.estadualIndisponivel) + '</b></div>' : campos(s.baseEstadual) +
        (s.proprietario ? '<div class="bloco" style="margin-top:12px"><div class="l">Proprietário Atual</div><div class="v">' + esc(s.proprietario) + '</div></div>' : ''), { classe: 'spec-2col' }));

      // 11
      h.push(secao("dinheiro", "Débitos do veículo", '<div class="spec-debitos">' + s.debitos.map(function (d) {
        return '<div><span>' + esc(d.descricao) + ' — ' + esc(d.situacao) + '</span><b>' + esc(d.valor) + '</b></div>';
      }).join('') + '</div>'));

      // 12
      if (s.licenciamentoAno) h.push(secao("info", "Licenciamento", blocoTitulo('Ano de exercício do licenciamento: ' + s.licenciamentoAno)));

      // 13
      h.push(secao("info", "Restrições", '<div class="spec-status-grid">' +
        bandeira('Indício de sinistro', s.indicioSinistro, s.indicioSinistroPositivo) +
        s.restricoes.map(function (r) {
        return bandeira(r.rotulo, r.valor, r.positivo);
      }).join('') + '</div>'));

      // 14
      if (s.outrasRestricoes && s.outrasRestricoes.length) {
        h.push(secao("info", "Outras restrições", '<div class="spec-status-grid">' + s.outrasRestricoes.map(function (v) {
          return bandeira('Outras', v, true);
        }).join('') + '</div>'));
      }

      // 15
      if (s.odometro && s.odometro.length) {
        h.push(secao("velocimetro", "Histórico de Odômetro", '<div class="texto-formatado">' + s.odometro.map(function (linha) { return esc(linha); }).join('<br>') + '</div>'));
      }

      // 16
      h.push(secao("info", "Duplicidade de Motor", (s.duplicidades && s.duplicidades.length)
        ? s.duplicidades.map(function (d) {
            return '<div class="spec-titulo">' + esc(d.veiculo || 'Veículo') + '</div><div class="dup-grid"><div><b>Placa:</b> ' + esc(d.placa) + '</div><div><b>Chassi:</b> ' + esc(d.chassi) + '</div><div><b>UF:</b> ' + esc(d.uf) + '</div><div><b>Situação:</b> ' + esc(d.situacao) + '</div><div><b>UF origem:</b> ' + esc(d.ufOrigem) + '</div><div><b>UF faturado:</b> ' + esc(d.ufFaturado) + '</div><div><b>Cor:</b> ' + esc(d.cor) + '</div><div><b>Motor:</b> ' + esc(d.motor) + '</div><div><b>Marca:</b> ' + esc(d.marca) + '</div><div><b>Modelo:</b> ' + esc(d.modelo) + '</div><div><b>Ano modelo:</b> ' + esc(d.anoModelo) + '</div><div><b>Ano fabricação:</b> ' + esc(d.anoFabricacao) + '</div></div>';
          }).join('')
        : '<div class="v" style="font-weight:700">NÃO CONSTAM OCORRÊNCIAS</div><div class="texto-formatado">Não encontramos nas nossas bases de dados registros de duplicidade com este número de motor.</div>'));

      // 17 — Detran
      if (s.detranSituacao === 'Consultar site' || !s.detranCompleto) {
        h.push(secao("info", "DETRAN - Para informações Multas/IPVA/Licenciamento/Restrições",
          '<div class="spec-2col"><div><b>Consultar site:</b> ' + (s.detranUrl ? '<a href="' + esc(s.detranUrl) + '" target="_blank" rel="noopener">' + esc(s.detranUrl) + '</a>' : '') + '</div>' +
          '<div><b>Dívida Ativa:</b> Consulte a Secretaria da Fazenda do Estado</div></div>'));
      } else if (s.detranCompleto) {
        var dc = s.detranCompleto;
        var tabelaMultas = function (itens, total) {
          if (!itens || !itens.length) return '';
          return '<table class="comp"><thead><tr><th>Discriminação</th><th>Quantidade</th><th>Valor (R$)</th></tr></thead><tbody>' +
            itens.map(function (it) { return '<tr><td>' + esc(it[0]) + '</td><td>' + esc(it[1]) + '</td><td>' + esc(it[2]) + '</td></tr>'; }).join('') +
            '<tr><td><b>Total</b></td><td>-</td><td><b>' + esc(total) + '</b></td></tr></tbody></table>';
        };
        var dcHtml = blocoTitulo('INFORMAÇÕES DO VEÍCULO') + campos(dc.informacoes) +
          blocoTitulo('CRLV') + campos(dc.crlv) +
          blocoTitulo('DÉBITOS DO VEÍCULO') + campos(dc.debitos) +
          blocoTitulo('MULTAS SSP') + tabelaMultas(dc.multas.itens, dc.multas.total) +
          blocoTitulo('RESUMO DAS AUTUAÇÕES DE TRÂNSITO') + tabelaMultas(dc.autuacoes.itens, dc.autuacoes.total) +
          blocoTitulo('ODÔMETRO') + '<div class="texto-formatado">' + esc(dc.odometro) + '</div>';
        if (!s.essencial) h.push(secao("info", "Informações Complementares (Cortesia)", dcHtml));
      }

      // CSV, comunicação de venda, recall, indício
      h.push(secao("info", "SENATRAN / CSV — Para mais informações",
        (s.csv && s.csv.url ? '<div class="v"><b>ENCONTRADO CSV!</b> &nbsp; <a href="' + esc(s.csv.url) + '" target="_blank" rel="noopener">' + esc(s.csv.url) + '</a></div>' : '') +
        '<div class="v"><b>Consultar site</b> <a href="https://portalservicos.senatran.serpro.gov.br/#/" target="_blank" rel="noopener">https://portalservicos.senatran.serpro.gov.br/#/</a></div>'));
      if (s.comunicacaoVenda) h.push(secao("venda", "Comunicação de venda", '<div class="v">' + esc(s.comunicacaoVenda) + '</div>'));
      if (s.recall || (s.recallDetalhes && s.recallDetalhes.length)) {
        var recallCard = '<div class="recall-card">' +
          '<div class="recall-header"><span class="recall-icon-tag"></span><span class="recall-title">Recall</span></div>' +
          '<div class="recall-body">' +
            '<div class="recall-cols">' +
              '<div class="recall-col"><div class="recall-row"><b>Placa:</b> ' + esc(c.placa || '-') + '</div><div class="recall-row"><b>Montadora:</b> ' + esc((c.marcaModelo || '').split('/')[0].trim() || '-') + '</div></div>' +
              '<div class="recall-col"><div class="recall-row"><b>Marca/Modelo:</b> ' + esc(c.marcaModelo || '-') + '</div><div class="recall-row"><b>Total recalls pendentes:</b> ' + esc((s.recallDetalhes && s.recallDetalhes.length) || 0) + '</div></div>' +
            '</div>' +
            (s.recallDetalhes && s.recallDetalhes.length ? '<table class="recall-table"><thead><tr><th>Identificador do Recall</th><th>Descrição</th><th>Data do Registro</th></tr></thead><tbody>' +
              s.recallDetalhes.map(function (item) {
                return '<tr><td>' + esc(item.identificador || '-') + '</td><td>' + esc(item.descricao || item.nome || '-') + '</td><td>' + esc(item.data || '-') + '</td></tr>';
              }).join('') + '</tbody></table>' : '') +
          '</div></div>';
        h.push(recallCard);
      }
      if (!s.essencial) h.push(secao("triangulo", "Informações de indício de sinistro (Cortesia)", '<div class="v">' + esc(s.indicioSinistro) + '</div>'));
      if (s.acidenteAvaria) h.push(secao("triangulo", "Histórico de acidente / avaria", '<div class="v"><b>' + esc(s.acidenteAvaria) + '</b></div>'));

      // 18 — Renajud Detalhado (tabela PROCESSOS)
      if (d.detalhamentoRenajud) {
        var rens = Array.isArray(d.detalhamentoRenajud) ? d.detalhamentoRenajud : [d.detalhamentoRenajud];
        h.push(secao("info", "Renajud Detalhado", '<div class="texto-formatado"><b>Placa:</b> ' + esc(s.placa) + ' &nbsp; <b>Chassi:</b> ' + esc(s.chassiConsulta) + '</div>' +
          blocoTitulo('PROCESSOS') + '<table class="comp"><thead><tr><th>Tribunal</th><th>Órgão</th><th>Nº do processo</th><th>Descrição</th><th>Data</th><th>Hora</th></tr></thead><tbody>' +
          rens.map(function (p) { return '<tr><td>' + esc(p.Tribunal || p['Tribunal'] || '') + '</td><td>' + esc(p.Orgao || p['Órgão'] || '') + '</td><td>' + esc(p.NumeroProcesso || p['Numero Processo'] || '') + '</td><td>' + esc(p.Descricao || '') + '</td><td>' + esc(p.DataInclusao || p['Data Inclusao'] || '') + '</td><td>' + esc(p.HoraInclusao || p['Hora Inclusao'] || '') + '</td></tr>'; }).join('') +
          '</tbody></table>'));
      }

      // 19 — gravame (layout A)
      if (s.intencaoGravame) {
        var ig = s.intencaoGravame;
        h.push(secao("cadeado", "Intenção Gravame (Cortesia)", '<div class="spec-pares"><div><b>Intenção restrição financeira:</b> ' + esc(ig.restricaoFinanceira || '-') + '</div><div><b>Nome agente financeira:</b> ' + esc(ig.nomeAgente || '-') + '</div><div><b>Nome do financiado:</b> ' + esc(ig.nomeFinanciado || '-') + '</div><div><b>Intenção data inclusão:</b> ' + esc(ig.dataInclusao || '-') + '</div></div>'));
      }
      if (s.gravameFormatado && s.gravameFormatado.length) {
        h.push(secao("cadeado", "Histórico de Gravame", s.gravameFormatado.map(function (g) {
          return '<div class="spec-card"><div><b>Placa:</b> ' + esc(g.placa) + '</div><div><b>Chassi:</b> ' + esc(g.chassi) + '</div><div><b>Renavam:</b> ' + esc(g.renavam) + '</div><div><b>UF:</b> ' + esc(g.uf) + '</div><div><b>UF da Placa:</b> ' + esc(g.ufPlaca) + '</div><div><b>Nome Financiado:</b> ' + esc(g.nomeFinanciado) + '</div><div><b>Nome Agente:</b> ' + esc(g.nomeAgente) + '</div><div><b>Data Contrato:</b> ' + esc(g.dataContrato) + '</div><div><b>Data do Gravame:</b> ' + esc(g.dataGravame) + '</div><div><b>Número Gravame:</b> ' + esc(g.numeroGravame) + '</div><div><b>Status Veículo:</b> ' + esc(g.statusVeiculo) + '</div><div><b>Descrição de Status:</b> ' + esc(g.descricaoStatus) + '</div></div>';
        }).join('')));
      }

      // 20
      h.push(secao("triangulo", "Informações de sinistro (cortesia)", '<div class="v" style="font-weight:700;color:' + (s.sinistroPositivo ? 'var(--vermelho)' : 'var(--texto)') + '">' + esc(s.sinistroTexto) + '</div>'));

      // 21 — parecer com gauge e legenda (restaurado)
      if (s.parecer && s.parecer.nivel) {
        var pResumo = s.parecer.resumo ? '<div class="parecer-resumo"><strong>Resultado da análise:</strong><br>' + esc(s.parecer.resumo) + '</div>' : '';
        h.push(secao("paleta", "Parecer técnico (Cortesia)",
          gauge(s.parecer.nivel) + pResumo +
          '<div class="legenda">' +
          '<p>Essa informação indica uma estimativa de como o veículo tende a ser aceito pelas seguradoras, considerando os apontamentos identificados no histórico consultado. A análise não representa aprovação ou recusa definitiva de seguro.</p>' +
          '<div class="nivel-card" style="--cor:#10b981"><h4>Verde — Tudo ok / boa aceitação</h4><p>Não foram identificados apontamentos críticos relevantes na consulta realizada.</p></div>' +
          '<div class="nivel-card" style="--cor:#f59e0b"><h4>Amarelo — Atenção</h4><p>Há pontos que exigem análise cuidadosa, vistoria ou condições específicas junto à seguradora/comprador.</p></div>' +
          '<div class="nivel-card" style="--cor:#dc2626"><h4>Vermelho — Alerta</h4><p>Há apontamentos críticos que podem dificultar, limitar ou impedir a contratação de seguro e a negociação.</p></div>' +
          '<div class="obs"><h4>Observação importante</h4>O parecer é orientativo e considera os dados retornados na data/hora da consulta. A aprovação final depende da análise de cada instituição.</div>' +
          '</div>', { classe: "quebra" }));
      }

      // 22-26 — comercialização
      var eventoCorporativoTexto = s.eventoCorporativo.consta
        ? 'CONSTA EVENTO CORPORATIVO / REMARKETING AUTOMOTIVO'
        : 'NÃO CONSTA EVENTO CORPORATIVO / REMARKETING AUTOMOTIVO PARA A PLACA ' + s.placa.replace(/-/g, '') + ' NAS BASES CONSULTADAS';
      var vendaDiretaTexto = s.vendaDireta.consta
        ? 'CONSTA HISTÓRICO DE VENDA DIRETA'
        : 'NÃO CONSTA HISTÓRICO DE VENDA DIRETA PARA A PLACA ' + s.placa + ' NAS BASES CONSULTADAS';
      var comercializacaoStatusTexto = s.comercializacao.consta
        ? 'CONSTA COMERCIALIZAÇÃO PARA A PLACA ' + s.placa + ' NAS BASES CONSULTADAS'
        : 'NÃO CONSTA COMERCIALIZAÇÃO PARA A PLACA ' + s.placa + ' NAS BASES CONSULTADAS';
      var comercializacaoMensagem = d.comercializacao && d.comercializacao.texto ? d.comercializacao.texto : 'Não informado';
      var corpoLeilao = '<div class="spec-status-grid" style="margin-bottom:12px">' +
        bandeira('Leilão', s.leiloes.length
          ? (s.leilaoResposta || 'Consta oferta em leilão')
          : (s.leilaoResposta || 'NÃO CONSTA OFERTA EM LEILÃO PARA A PLACA ' + s.placa + ' NAS BASES CONSULTADAS'), s.leiloes.length > 0) +
        '</div>' +
        (s.leiloes.length ? '<div style="margin-top:12px"><div class="subtitulo">Dados dos veículos identificados em leilão</div><div class="spec-leiloes">' + s.leiloes.map(function (l) {
          var leiloeiro = /^NC$/i.test(l.leiloeiro) ? 'N/C' : l.leiloeiro;
          var camposLeilao = [
            ['Placa', l.placa], ['Data do leilão', l.dataLeilao], ['Condição do veículo', l.condicao],
            ['Lote', l.lote], ['Leiloeiro', leiloeiro], ['Comitente', l.comitente],
            ['Marca/Modelo', l.marcaModelo], ['Ano fabricação / modelo', l.ano],
            ['Tipo de veículo', l.tipoVeiculo], ['Cor', l.cor], ['Nº do motor', 'N/I'],
            ['Nº do chassi', l.chassi], ['Nº Renavam', 'N/I'], ['Situação do chassi', 'N/I'],
            ['Observação', 'N/I']
          ];
          return '<div class="spec-card"><div class="spec-leilao-grid">' + camposLeilao.map(function (campo) {
            var valor = campo[1];
            return '<div class="spec-leilao-item"><b>' + esc(campo[0]) + '</b><div class="spec-leilao-value">' + esc(valor == null || String(valor).trim() === '' ? 'Não informado' : valor) + '</div></div>';
          }).join('') + '</div></div>';
        }).join('') + '</div></div>' : '');
      h.push(secao("martelo", "Leilão", corpoLeilao));
      h.push(secao("carrinho", "Informações para comercialização",
        '<div class="spec-status-grid" style="margin-top:12px">' +
        compactStatusCard('Evento corporativo / remarketing automotivo', eventoCorporativoTexto, s.eventoCorporativo.consta) +
        compactStatusCard('Histórico de venda direta por maior oferta', vendaDiretaTexto, s.vendaDireta.consta) +
        compactStatusCard('Histórico de comercialização por banco ou seguradora', comercializacaoStatusTexto, s.comercializacao.consta, s.comercializacao.consta) +
        (!s.essencial ? compactStatusCard('Mensagem', comercializacaoMensagem, s.comercializacao.consta, true) : '') +
        '</div>'));

      // 27 FIPE
      if (d.historicoFipe && !vazio(d.historicoFipe) && typeof d.historicoFipe === 'object' && !Array.isArray(d.historicoFipe) && d.historicoFipe.historico) {
        h.push(fipeSecao(d.historicoFipe));
      }

      h.push((s.qrCode ? '<div class="spec-validacao"><img src="' + esc(s.qrCode) + '" alt="QR Code de validação"/><div><b>CONSULTA ORIGINAL E VALIDADA PELA CONSULTA GLEEGO</b><br><small>Escaneie o QR Code para conferir os dados básicos e a autenticidade desta consulta.</small>' + (s.validationUrl ? '<br><small>' + esc(s.validationUrl) + '</small>' : '') + '</div></div>' : '') +
        '<div class="spec-selos"><span class="selo">✓ QUALIDADE GARANTIDA</span><span class="selo">🔒 SITE SEGURO</span></div>' +
        '<div class="spec-fim">FIM DESTA PESQUISA.<br><small style="font-size:9px;font-weight:400">R2D2 Agency Ltda · CNPJ 54.609.030/0001-29</small></div>' +
        '<div class="avisos"><h3>Avisos legais</h3>' +
        '<p>As informações contidas nesta consulta são confidenciais e destinadas exclusivamente ao solicitante da pesquisa ' + (c.clienteNome ? '(' + esc(c.clienteNome) + (c.clienteCnpj ? ' — CNPJ ' + esc(c.clienteCnpj) : '') + ')' : '') + ', para fins legítimos de análise, prevenção à fraude, verificação de procedência veicular e apoio em negociações, sendo vedada sua utilização em desacordo com a legislação vigente.</p>' +
        '<p>A Consulta Gleego limita-se a reunir, organizar e transmitir fielmente informações obtidas em bases públicas e privadas disponíveis na data e horário da consulta, não se responsabilizando por alterações posteriores realizadas pelos órgãos competentes ou entidades fornecedoras dos dados.</p>' +
        '<p>As informações apresentadas possuem caráter exclusivamente informativo e auxiliar, não devendo ser consideradas como único fator decisivo para compra, venda, financiamento, vistoria, transferência ou qualquer outra negociação.</p>' +
        '<p>Esta consulta não substitui a verificação direta junto aos órgãos oficiais, especialmente DETRAN, SENATRAN, instituições financeiras, seguradoras e demais entidades responsáveis.</p>' +
        '</div>');
      document.getElementById("relatorio").innerHTML = h.join("");
      return;
    }
    // ===================== FIM LAYOUT ESPECIFICAÇÃO =====================

    if (!vazio(d.emplacamento)) h.push(secao("carro", "Dados de emplacamento do veículo", campos(d.emplacamento)));

    if (!vazio(d.baseBin)) {
      h.push(secao("lupa", "Base BIN", campos(d.baseBin)));
    } else if (d.baseBinStatus) {
      var st = /indispon/i.test(String(d.baseBinStatus)) ? {status:"alerta", titulo:"BIN indisponível", descricao:String(d.baseBinStatus)} : {status:"ok", titulo:"Informação", descricao:String(d.baseBinStatus)};
      h.push(secao("lupa", "Base BIN", '<div class="caixa-destaque">' + stBox(st.status === 'alerta' ? {status:'alerta', titulo: st.titulo, descricao: st.descricao} : {status:'ok'}) + '</div>' + (st.status === 'alerta' ? '' : textoOuVazio(d.baseBinStatus))));
    }

    if (!vazio(d.baseEstadual)) h.push(secao("mapa", "Base Estadual", campos(d.baseEstadual)));

    if (d.detran && Object.keys(d.detran).some(function (k) { return !vazio(d.detran[k]); })) {
      var dt = d.detran;
      var dtHtml = "";
      if (dt.url) dtHtml += '<div class="bloco"><div class="l">Consultar site do Detran</div><div class="v"><a href="' + esc(dt.url) + '" target="_blank" rel="noopener">' + esc(dt.url) + '</a></div></div>';
      if (!vazio(dt.informacoesVeiculo)) dtHtml += '<div class="subtitulo">Informações do veículo</div>' + campos(dt.informacoesVeiculo);
      if (!vazio(dt.crlv)) dtHtml += '<div class="subtitulo" style="margin-top:14px">CRLV</div>' + campos(dt.crlv);
      if (dt.crlv && dt.crlv.some(function (p) { return /exercicio/i.test(p[0]); })) {
        var ex = dt.crlv.find(function (p) { return /exercicio/i.test(p[0]); });
        if (ex && !vazio(ex[1])) dtHtml += '<div class="bloco"><div class="l">Licenciamento</div><div class="v">Ano de exercício ' + esc(ex[1]) + '</div></div>';
      }
      if (!vazio(dt.debitos)) dtHtml += '<div class="subtitulo" style="margin-top:14px">Débitos Detran</div>' + campos(dt.debitos);
      if (!vazio(dt.multas) && !vazio(dt.multas.itens)) dtHtml += '<div class="subtitulo" style="margin-top:14px">Multas</div>' + registros(dt.multas.itens) + (dt.multas.total ? '<div class="bloco"><div class="l">Total</div><div class="v">' + esc(dt.multas.total) + '</div></div>' : "");
      if (!vazio(dt.autuacoes) && !vazio(dt.autuacoes.itens)) dtHtml += '<div class="subtitulo" style="margin-top:14px">Autuações</div>' + registros(dt.autuacoes.itens) + (dt.autuacoes.total ? '<div class="bloco"><div class="l">Total</div><div class="v">' + esc(dt.autuacoes.total) + '</div></div>' : "");
      if (!vazio(dt.odometro) && (!vazio(dt.odometro.mensagem) || !vazio(dt.odometro.ultimoRegistro))) dtHtml += '<div class="subtitulo" style="margin-top:14px">Odômetro</div>' + (dt.odometro.mensagem ? '<div class="texto-formatado">' + esc(dt.odometro.mensagem) + '</div>' : "") + (vazio(dt.odometro.ultimoRegistro) ? "" : campos(dt.odometro.ultimoRegistro));
      if (dtHtml) h.push(secao("info", "Dados do Detran", dtHtml));
    }

    if (!vazio(d.decodificador)) h.push(secao("carro", "Decodificação do chassi (fabricante)", campos(d.decodificador)));

    if (d.proprietario) {
      h.push(secao("id", "Informações de proprietário",
        '<div class="bloco curto"><div class="l">Proprietário Atual</div><div class="v">' + esc(d.proprietario.atual) + '</div></div>'));
    }

    if (d.debitos) {
      var itens = d.debitos.itens || [];
      var corpoDeb = '';
      if (itens.length && typeof itens[0] === "object" && !Array.isArray(itens[0])) {
        // formato novo: [{descricao, situacao, valor, pendente}] — tabela com destaque de pendência
        corpoDeb = '<div style="overflow:auto"><table class="debitos"><thead><tr><th>Descrição</th><th>Situação</th><th style="text-align:right">Valor</th></tr></thead><tbody>' +
          itens.map(function (it) {
            var pend = it.pendente ? ' class="linha-pendente"' : '';
            return '<tr' + pend + '><td>' + esc(it.descricao) + '</td>' +
              '<td' + (it.pendente ? ' class="sit-pendente"' : '') + '>' + esc(it.situacao) + '</td>' +
              '<td class="valor">' + esc(it.valor) + '</td></tr>';
          }).join("") + '</tbody></table></div>';
      } else if (itens.length) {
        corpoDeb = campos(itens);
      } else if (d.debitos.multas || d.debitos.ipva) {
        corpoDeb = campos([["Multas", d.debitos.multas || "Nada consta"], ["IPVA", d.debitos.ipva || "Nada consta"]]);
      } else {
        corpoDeb = '<div class="caixa-destaque">' + stBox({status:"ok"}) + '</div>';
      }
      if (d.debitos.texto) corpoDeb += '<div class="nota">' + esc(d.debitos.texto) + '</div>';
      h.push(secao("dinheiro", "Débitos e multas", corpoDeb));
    }

    if (d.gravame !== undefined) {
      h.push(secao("cadeado", "Gravame", vazio(d.gravame) ? stBox({ status: "ok" }) : registros(d.gravame)));
    }

    if (!vazio(d.comunicacaoVenda)) {
      h.push(secao("venda", "Comunicação de venda",
        '<div class="bloco"><div class="l">Comunicação Ativa</div><div class="v">' + esc(d.comunicacaoVenda) + '</div></div>'));
    }

    if (!vazio(d.restricoes) || !vazio(d.restricoesTexto)) {
      var corpoR = '';
      if (!vazio(d.restricoes)) {
        corpoR += '<div class="status-grid">' + d.restricoes.map(function (r) { return stItem(r.rotulo, r, r.largura === "full"); }).join("") + '</div>';
      }
      if (!vazio(d.restricoesTexto)) {
        corpoR += '<div style="margin-top:14px"><div class="l" style="font-weight:700;margin-bottom:6px">Detalhamento</div>' + textoOuVazio(d.restricoesTexto) + '</div>';
      }
      if (!corpoR) corpoR = stBox({status:"ok"});
      h.push(secao("info", "Restrições e outras informações", corpoR));
    }

    if (!vazio(d.comparativo)) {
      var marca = {
        ok: '<span class="ck" title="Confere">' + I.ok + '</span>',
        diferente: '<span class="x" title="Divergente">' + I.erro + '</span>',
        na: '<span class="na" title="Não informado">—</span>'
      };
      h.push(secao("setas", "Comparativo de componentes veiculares",
        '<div style="overflow:auto"><table class="comp"><thead><tr><th>COMPONENTE</th><th>FÁBRICA</th><th>ESTADUAL</th><th>COMPARATIVO</th></tr></thead><tbody>' +
        d.comparativo.map(function (r) {
          return '<tr><td>' + esc(r.componente) + '</td><td>' + esc(r.fabrica) + '</td><td>' + esc(r.estadual) + '</td><td>' + (marca[r.status] || esc(r.comparativo || '—')) + '</td></tr>';
        }).join("") + '</tbody></table></div>', { semPadding: true }));
    }

    h.push(secaoFlexivel("info", "Informações complementares", d.informacoesComplementares));
    if (d.duplicidadeMotor && typeof d.duplicidadeMotor === "object" && !Array.isArray(d.duplicidadeMotor) && (d.duplicidadeMotor.texto || d.duplicidadeMotor.status)) {
      var dm = d.duplicidadeMotor;
      var dmCorpo = dm.status === "alerta"
        ? '<div class="caixa-destaque">' + stBox({ status: "alerta", titulo: dm.texto, descricao: " " }) + '</div>'
        : dm.status === "ok"
          ? '<div class="caixa-destaque"><div class="st-box st-ok">' + I.ok + '<div><b>' + esc(dm.texto) + '</b></div></div></div>'
          : '<div class="bloco"><div class="v">' + esc(dm.texto) + '</div></div>';
      h.push(secao("info", "Duplicidade de motor", dmCorpo));
    } else {
      h.push(secaoFlexivel("info", "Duplicidade de motor", d.duplicidadeMotor));
    }
    h.push(secaoFlexivel("info", "CSV", d.csv));
    h.push(secaoFlexivel("info", "Detalhamento no Renajud", d.detalhamentoRenajud));
    h.push(fipeSecao(d.historicoFipe));

    if (!vazio(d.recall)) {
      h.push(secao("recall", "Recall", '<div class="bloco"><div class="v">' + esc(d.recall) + '</div></div>'));
    }

    if (d.rouboFurto) {
      var rf = d.rouboFurto;
      var corpoRF = '<div class="caixa-destaque">' +
        stBox(rf.possuiHistorico ? { status: "alerta", titulo: rf.mensagem || "Veículo possui histórico de roubo e furto" } : { status: "ok", descricao: rf.mensagem }) +
        '</div>' + (vazio(rf.registros) ? "" : registros(rf.registros));
      h.push(secao("escudo", "Histórico de roubo e furto", corpoRF));
    }

    if (d.leilao !== undefined) {
      var leilaoPositivo = !vazio(d.leilao) || Boolean(d.leilaoStatus);
      var leilaoResposta = leilaoPositivo ? (d.leilaoStatus || 'Consta oferta em leilão') : d.leilaoResposta;
      var corpoLeilao = '<div class="spec-status-grid" style="margin-bottom:12px">' +
        compactStatusCard('Resultado', leilaoResposta, leilaoPositivo) + '</div>' +
        leilaoRegistros(d.leilao);
      h.push(secao("martelo", "Leilão", corpoLeilao));
    }

    h.push(faixaStatus(d.vendaDireta));
    h.push(faixaStatus(d.eventoCorporativo));

    if (d.parecer) {
      var resumo = d.parecer.resumo ? '<div class="parecer-resumo"><strong>Resultado da análise:</strong><br>' + esc(d.parecer.resumo) + '</div>' : '';
      h.push(secao("paleta", "Parecer técnico",
        gauge(d.parecer.nivel) + resumo +
        '<div class="legenda">' +
        '<p>Essa informação indica uma estimativa de como o veículo tende a ser aceito pelas seguradoras, considerando os apontamentos identificados no histórico consultado. A análise não representa aprovação ou recusa definitiva de seguro.</p>' +
        '<div class="nivel-card" style="--cor:#10b981"><h4>Verde — Tudo ok / boa aceitação</h4><p>Não foram identificados apontamentos críticos relevantes na consulta realizada.</p></div>' +
        '<div class="nivel-card" style="--cor:#f59e0b"><h4>Amarelo — Atenção</h4><p>Há pontos que exigem análise cuidadosa, vistoria ou condições específicas junto à seguradora/comprador.</p></div>' +
        '<div class="nivel-card" style="--cor:#dc2626"><h4>Vermelho — Alerta</h4><p>Há apontamentos críticos que podem dificultar, limitar ou impedir a contratação de seguro e a negociação.</p></div>' +
        '<div class="obs"><h4>Observação importante</h4>O parecer é orientativo e considera os dados retornados na data/hora da consulta. A aprovação final depende da análise de cada instituição.</div>' +
        '</div>', { classe: "quebra" }));
    }

    if (d.sinistroCortesia) {
      h.push(secao("triangulo", "Informações de sinistro (cortesia)", '<div class="status-grid">' + stItem("Sinistro", d.sinistroCortesia, true) + '</div>'));
    }
    if (d.indicioSinistroCortesia) {
      h.push(secao("triangulo", "Indício de sinistro (cortesia)", '<div class="status-grid">' + stItem("Indício de Sinistro", d.indicioSinistroCortesia, true) + '</div>'));
    }

    if (d.comercializacao && (d.comercializacao.texto || d.comercializacao.destaque)) {
      var cBody = d.comercializacao.destaque
        ? '<div class="destaque-positivo">' + esc(d.comercializacao.texto || 'Consta histórico de comercialização') + '</div>'
        : '<div class="bloco"><div class="v">' + esc(d.comercializacao.texto) + '</div></div>';
      h.push(secao("carrinho", "Histórico de comercialização", cBody));
    } else if (typeof d.comercializacao === "string" && !vazio(d.comercializacao)) {
      h.push(secao("carrinho", "Informações para comercialização", '<div class="destaque-positivo">' + esc(d.comercializacao) + '</div>'));
    }

    if (!vazio(d.odometro)) {
      h.push(secao("velocimetro", "Histórico de odômetro",
        '<div class="odometro">' + d.odometro.map(function (o) {
          return '<div><b>' + esc(o.data) + '</b> <span>- ' + esc(o.km) + '</span></div>';
        }).join("") + '</div>', { teal: true }));
    }

    h.push('<div class="avisos"><h3>Avisos legais</h3>' +
      '<p>As informações contidas nesta consulta são confidenciais e destinadas exclusivamente ao solicitante da pesquisa, para fins legítimos de análise, prevenção à fraude, verificação de procedência veicular e apoio em negociações, sendo vedada sua utilização em desacordo com a legislação vigente.</p>' +
      '<p>A Consulta Gleego limita-se a reunir, organizar e transmitir fielmente informações obtidas em bases públicas e privadas disponíveis na data e horário da consulta, não se responsabilizando por alterações posteriores realizadas pelos órgãos competentes ou entidades fornecedoras dos dados.</p>' +
      '<p>As informações apresentadas possuem caráter exclusivamente informativo e auxiliar, não devendo ser consideradas como único fator decisivo para compra, venda, financiamento, vistoria, transferência ou qualquer outra negociação.</p>' +
      '<p>Para veículos registrados em outros estados, podem existir restrições, débitos, bloqueios, sinistros, gravames ou demais apontamentos que somente constem no prontuário oficial no momento da efetiva transferência ou atualização cadastral.</p>' +
      '<p>Esta consulta não substitui a verificação direta junto aos órgãos oficiais, especialmente DETRAN, SENATRAN, instituições financeiras, seguradoras e demais entidades responsáveis.</p>' +
      '</div>');

    document.getElementById("relatorio").innerHTML = h.join("");
  }

  window.renderConsulta = render;

  var dados = window.DADOS_CONSULTA;
  if (!dados) {
    try { dados = JSON.parse(document.getElementById("dados-consulta").textContent); }
    catch (e) { console.error("JSON da consulta inválido:", e); dados = {}; }
  }
  render(dados);
})();
</script>
</body>
</html>
`;
