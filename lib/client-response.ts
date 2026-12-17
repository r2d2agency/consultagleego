/** Lê o corpo de uma resposta API com segurança.
 * Evita "Unexpected end of JSON input" quando o servidor responde 500/502/504 sem corpo. */
export async function readJson(response: Response): Promise<any> {
  const text = await response.text().catch(() => '');
  if (!text) return {};
  try { return JSON.parse(text); }
  catch { return {}; }
}

const isJson = (response: Response) => (response.headers.get('content-type') || '').includes('application/json');

/**
 * POST para rotas que podem ser repetidas sem duplicar nada. Toda rota nossa
 * responde em JSON: outra coisa significa que o pedido não chegou ao aplicativo
 * (ex.: servidor reiniciando durante uma atualização), então tenta de novo.
 */
export async function postRepeatable(url: string, body: unknown, waits = [2000, 4000, 6000]): Promise<Response> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (response && isJson(response)) return response;
    if (attempt >= waits.length) throw new Error(`O site não respondeu${response ? ` (código ${response.status})` : ''}. Verifique sua conexão e tente de novo em um minuto. Nada foi cobrado.`);
    await new Promise(resolve => setTimeout(resolve, waits[attempt]));
  }
}
