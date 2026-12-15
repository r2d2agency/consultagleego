/**
 * Status para "o provedor externo falhou ou recusou" nas respostas ao navegador.
 *
 * Não usar 502/504: o proxy do servidor (EasyPanel/Traefik) troca o corpo dessas
 * respostas pela própria página HTML de erro, e a mensagem real se perde. O 424
 * (Failed Dependency) chega intacto.
 */
export const PROVIDER_FAILURE_STATUS = 424;
