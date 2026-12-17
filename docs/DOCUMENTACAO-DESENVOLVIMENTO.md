# Consulta Gleego — Documentação de Desenvolvimento

Documentação técnica da plataforma **Consulta Gleego** (venda de consultas e laudos veiculares), entregue junto com o código-fonte. Descreve a arquitetura, a instalação, a configuração, as integrações externas, o modelo de dados, os fluxos de negócio e a operação em produção.

> Versão do documento: dezembro de 2026. Referência de código: branch `main`.

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Stack e requisitos](#2-stack-e-requisitos)
3. [Estrutura do repositório](#3-estrutura-do-repositório)
4. [Instalação e execução local](#4-instalação-e-execução-local)
5. [Variáveis de ambiente](#5-variáveis-de-ambiente)
6. [Configurações gravadas no banco (`Setting`)](#6-configurações-gravadas-no-banco-setting)
7. [Modelo de dados](#7-modelo-de-dados)
8. [Autenticação e permissões](#8-autenticação-e-permissões)
9. [Fluxo de compra (checkout)](#9-fluxo-de-compra-checkout)
10. [Pagamentos (Mercado Pago e Asaas)](#10-pagamentos-mercado-pago-e-asaas)
11. [Consulta veicular (Company Conferi)](#11-consulta-veicular-company-conferi)
12. [Laudos em PDF](#12-laudos-em-pdf)
13. [E-mails transacionais](#13-e-mails-transacionais)
14. [Área do cliente](#14-área-do-cliente)
15. [Painel administrativo](#15-painel-administrativo)
16. [Auditoria, logs e diagnóstico](#16-auditoria-logs-e-diagnóstico)
17. [Site público, CMS e SEO](#17-site-público-cms-e-seo)
18. [Referência de rotas de API](#18-referência-de-rotas-de-api)
19. [Build e deploy](#19-build-e-deploy)
20. [Scripts de manutenção](#20-scripts-de-manutenção)
21. [Segurança](#21-segurança)
22. [Convenções de desenvolvimento](#22-convenções-de-desenvolvimento)
23. [Solução de problemas](#23-solução-de-problemas)
24. [Pontos de atenção e evolução](#24-pontos-de-atenção-e-evolução)

---

## 1. Visão geral

A Consulta Gleego é uma aplicação web que:

- apresenta o catálogo de consultas veiculares (site público, blog, FAQ, páginas institucionais);
- permite ao cliente criar conta, informar placa/chassi, aplicar cupom e pagar (Pix, boleto ou cartão);
- após a confirmação do pagamento, dispara a consulta no fornecedor **Company Conferi**;
- gera o **laudo em PDF** a partir do retorno do fornecedor e o disponibiliza na área do cliente, com envio de e-mail;
- oferece um **painel administrativo** para operação (pedidos, pagamentos, consultas, auditoria), catálogo, conteúdo, marketing, SEO e configuração das integrações.

Fluxo resumido:

```
Cliente ──► Checkout ──► Pedido (PENDING)
                │
                ▼
     Mercado Pago (Pix / boleto)  ou  Asaas (página hospedada: Pix / cartão / boleto)
                │  webhook / consulta de status / conciliação
                ▼
         Pedido PAID ──► Company Conferi (consulta) ──► retorno / webhook
                                        │
                                        ▼
                         Laudo PDF (Puppeteer) ──► Pedido COMPLETED ──► e-mail ao cliente
```

---

## 2. Stack e requisitos

| Item | Versão / tecnologia |
|------|---------------------|
| Runtime | Node.js 22 (imagem `node:22-slim`) |
| Framework | Next.js 14.2 (App Router, `output: 'standalone'`) |
| UI | React 18, `lucide-react` (ícones), CSS próprio (`app/globals.css`, `app/home.css`, `app/landing.css`, `app/admin.css`) |
| Linguagem | TypeScript 5.7 |
| Banco | PostgreSQL |
| ORM | Prisma 6.7 (`prisma` CLI + `@prisma/client`) |
| PDF | Puppeteer (Chrome headless) |
| E-mail | Nodemailer (SMTP) |
| Imagens | `sharp`, `qrcode` |
| Pagamentos | Mercado Pago (Orders API e Payments API), Asaas (payment link) |
| Fornecedor de dados | Company Conferi (webservice REST/JSON) |
| Anti-bot | Cloudflare Turnstile (e suporte a reCAPTCHA) |
| Deploy de referência | Docker + EasyPanel |

Requisitos para desenvolver: Node.js 22+, npm, um PostgreSQL acessível e, para gerar PDFs localmente, Chrome instalado pelo Puppeteer (`npx puppeteer browsers install chrome`).

---

## 3. Estrutura do repositório

```
app/                       Rotas do Next.js (App Router)
  page.tsx                 Home pública
  consultas/, precos/,     Páginas públicas do catálogo
  comparar-consultas/
  checkout/                Checkout (formulário, resumo, dados e forma de pagamento; sem campos de cartão)
  obrigado/                Volta do pagamento: status do pedido e conversão de compra
  minha-conta/             Área do cliente (consultas, pagamentos, veículos, perfil)
  login/, recuperar-senha/, redefinir-senha/
  validar/[token]/         Validação pública de autenticidade de laudo
  blog/, faq/, sobre/, contato/, como-funciona/, politica-*/, termos-de-uso/
  admin/                   Painel administrativo (rotas protegidas)
    layout.tsx             Proteção (requireAdmin) + AdminShell
    [...slug]/             Fallback para módulos ainda não implementados
    placeholder-pages.ts   Mapa dos módulos "em breve"
  api/                     Route handlers (ver seção 18)
  robots.ts, sitemap.ts    SEO
components/                Componentes compartilhados (site, admin, modais, rodapé, tracking)
lib/                       Regras de negócio e integrações
  auth.ts                  Sessão, senha, guards de acesso
  prisma.ts                Cliente Prisma compartilhado
  payment-provider.ts      Configuração e criação de cobranças (MP/Asaas)
  payment-webhook.ts       Processamento de eventos e consulta de status
  payment-reconciliation.ts Conciliação de pagamentos pendentes
  company-conferi.ts       Cliente HTTP da Company Conferi
  company-query.ts         Envio/atualização da consulta e ciclo do pedido
  company-response-monitor.ts Monitora campos novos no JSON da Company
  report-renderer.ts       Escolhe o template de laudo por produto
  *-report.ts / *-report-template.ts  Templates HTML e geração de PDF
  order-audit.ts           Trilha de auditoria por pedido
  order-lifecycle.ts       Transição PAID → COMPLETED
  email.ts, smtp-settings.ts  E-mails e criptografia de segredos
  logger.ts                Log estruturado (stdout + arquivo)
  brand.ts, home-cms.ts, tracking.ts, coupons.ts, pricing.ts, ...
data/                      Catálogo e conteúdo estático de fallback
prisma/
  schema.prisma            Esquema do banco
  seed.ts                  Seed idempotente (produtos e seções da home)
  create-admin.ts          Criação do primeiro SUPERADMIN
scripts/                   Scripts de manutenção (PDFs)
public/                    Arquivos estáticos (logo, selos, ícones do laudo)
Dockerfile, docker-entrypoint.sh, .dockerignore
docs/                      Documentação (este arquivo e procedimentos)
```

---

## 4. Instalação e execução local

```bash
# 1. Dependências
npm install

# 2. Variáveis de ambiente
cp .env.example .env
# edite DATABASE_URL, SMTP_*, SMTP_ENCRYPTION_KEY etc. (seção 5)

# 3. Banco de dados
npm run db:generate      # gera o Prisma Client
npm run db:push          # cria/atualiza as tabelas a partir do schema
npm run db:seed          # dados iniciais (produtos e home)

# 4. Primeiro administrador
ADMIN_NAME="Administrador" ADMIN_EMAIL="admin@exemplo.com" ADMIN_PASSWORD="<senha-forte>" npm run db:create-admin

# 5. Servidor de desenvolvimento
npm run dev              # http://localhost:3000
```

Comandos disponíveis (`package.json`):

| Comando | O que faz |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | `prisma generate` + `next build` |
| `npm start` | Servidor de produção (`next start`) |
| `npm run lint` | ESLint (config Next) |
| `npx tsc --noEmit` | Checagem de tipos |
| `npm run db:generate` | Gera o Prisma Client |
| `npm run db:push` | Aplica o schema no banco (sem migrations) |
| `npm run db:seed` | Seed idempotente |
| `npm run db:create-admin` | Cria/atualiza o SUPERADMIN a partir de `ADMIN_*` |
| `npm run release` | generate + push + seed + build |

O projeto não tem suíte de testes automatizados. A verificação mínima antes de publicar é `npx tsc --noEmit`, `npm run lint` e `npm run build`.

---

## 5. Variáveis de ambiente

| Variável | Obrigatória | Uso |
|----------|-------------|-----|
| `DATABASE_URL` | Sim | Conexão PostgreSQL. Sem ela o site público sobe, mas a API de banco fica indisponível. |
| `SMTP_ENCRYPTION_KEY` | Sim | Chave (mín. 32 caracteres) usada em AES-256-GCM para criptografar **todos os segredos gravados no banco**: senha SMTP, credenciais do Mercado Pago e Asaas e senha da Company Conferi. **Trocar essa chave invalida os segredos já salvos**: eles precisam ser cadastrados de novo no admin. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Sim* | SMTP para e-mails. *Também podem ser configurados no admin (`email.smtp`). |
| `EMAIL_FROM` | Sim | Remetente, ex.: `Consulta Gleego <no-reply@dominio.com>`. |
| `NEXT_PUBLIC_SITE_URL` / `SITE_URL` | Sim | URL canônica (links de e-mail, sitemap, redirecionamento de domínio). Também são lidas `NEXT_PUBLIC_APP_URL` e `APP_URL` como alternativas. |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Recomendada | Segredo da assinatura do webhook do Mercado Pago. Tem precedência sobre o valor salvo em Integrações. |
| `TURNSTILE_SECRET_KEY` | Recomendada | Chave privada do Cloudflare Turnstile. A site key pública fica no admin. |
| `RECAPTCHA_SECRET_KEY`, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Opcional | Suporte a Google reCAPTCHA. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Só para `db:create-admin` | Dados do primeiro SUPERADMIN. Não precisam ficar definidas depois. |
| `ADMIN_INVITE_CODE` | Não | Legado; o fluxo atual não depende dele. |
| `APP_LOG_DIR` | Opcional | Pasta dos logs em arquivo (padrão `./logs`). |
| `PUPPETEER_EXECUTABLE_PATH` | Opcional | Caminho do Chrome, se não usar o instalado pelo Puppeteer. |
| `PUPPETEER_CACHE_DIR` | Definida no Docker | Pasta do Chrome do Puppeteer (`/opt/puppeteer`). |
| `MERCADO_PAGO_DIAGNOSTIC` | Opcional | Habilita logs extras de diagnóstico do Mercado Pago. |

Credenciais do Mercado Pago (public key, access token), do Asaas e da Company Conferi **não** são variáveis de ambiente: são cadastradas no admin (seção 6).

---

## 6. Configurações gravadas no banco (`Setting`)

O model `Setting` guarda configurações singleton em JSON, por chave. As principais:

| Chave | Tela no admin | Conteúdo |
|-------|---------------|----------|
| `payment.providers` | Integrações | Provedor ativo (`mercadopago`/`asaas`), ambiente, chaves (criptografadas), métodos habilitados (cartão, Pix, boleto) |
| `company.conferi` | Fornecedores / Integrações | Ambiente (`homologation`/`production`), usuário, senha (criptografada), token do webhook |
| `email.smtp` | Configurações | SMTP (senha criptografada) |
| `brand` | Marca | Logo e cores (padrões em `lib/brand.ts`) |
| `home.theme`, `media.library` | Site / Home, Mídias | CMS da home e biblioteca de mídia |
| `site.footer`, `site.exampleReport` | Rodapé, PDF de exemplo | Rodapé e laudo de exemplo público |
| `seo.defaults`, `seo.scripts` | SEO, Scripts / Pixels | Metadados padrão e scripts de rastreamento |
| `turnstile`, `recaptcha` | Configurações | Site keys públicas dos CAPTCHAs |

Regras: as chaves aceitas são uma lista fixa; o site precisa continuar funcionando com o banco vazio (há fallbacks em `lib/`); segredos sempre passam por `lib/smtp-settings.ts` (criptografia).

---

## 7. Modelo de dados

Arquivo: `prisma/schema.prisma`. Principais entidades:

| Model | Função |
|-------|--------|
| `User` | Conta de acesso. `role`: `CUSTOMER`, `ADMIN`, `SUPERADMIN`; `adminAccessLevel`: `OPERATIONAL` ou `ADMINISTRATIVE`. |
| `Session`, `AuthCode` | Sessões (cookie `consultagleego_session`, 30 dias) e códigos de verificação/OTP. |
| `Customer` | Dados de cobrança do cliente (nome, e-mail, CPF, telefone, endereço). |
| `Product` | Consulta à venda: preço, promoção, destaque, ordem, SEO e vínculo com o fornecedor (`providerProduct`, `providerEndpointKey`, `providerInputType`). |
| `Order` | Pedido: placa/chassi, produto, cliente, cupom, valores, aceite legal (data, versão, IP), bonificação. Status: `PENDING` → `PAID` → `COMPLETED` (ou `CANCELLED`). |
| `Payment` | Cobrança no provedor: método, parcelas, status, `externalId` (pagamento), `providerOrderId` (order MP), `rawResponse`, `idempotencyKey`. |
| `PaymentEvent` | Cada notificação/consulta de status recebida (webhook, tela do cliente, conciliação), com deduplicação por `(provider, externalEventId)`. |
| `VehicleQuery` | Consulta na Company: status, código da consulta, `hashPesquisa` (validação pública), JSON do retorno, PDF do laudo, tentativas e erros. |
| `OrderAuditEvent` | Trilha de auditoria por pedido (seção 16). |
| `Coupon`, `CouponAssignment`, `CouponRedemption` | Cupons (percentual/fixo, validade, limites, restrição por e-mail/CPF/cliente) e uso por pedido. |
| `Setting`, `HomeSection` | Configurações JSON e blocos da home. |
| `Article`, `BlogCategory`, `FaqEntry`, `MarketingCampaign`, `SeoRedirect` | Conteúdo, marketing e SEO. |

Status do pagamento (`PaymentStatus`): `PENDING`, `IN_PROCESS`, `AUTHORIZED`, `APPROVED`, `REJECTED`, `CANCELLED`, `EXPIRED`, `REFUNDED`, `CHARGEBACK`.

Status da consulta (`CompanyQueryStatus`): `SUBMITTED`, `PROCESSING`, `IN_ANALYSIS`, `COMPLETED`, `NOT_FOUND`, `AUTH_ERROR`, `INVALID_INPUT`, `NO_CREDITS`, `FORBIDDEN`, `EXPIRED`, `FAILED`.

**Migrações:** o projeto usa `prisma db push` (sem pasta de migrations). O `docker-entrypoint.sh` aplica o schema a cada inicialização do container. Alterações destrutivas (remover/renomear coluna) exigem planejamento: o `db push` pode recusar ou perder dados. Para mudanças desse tipo, recomenda-se adotar `prisma migrate`.

---

## 8. Autenticação e permissões

- **Clientes:** cadastro (`/api/auth/register`, `/api/auth/quick-register`), login com e-mail e senha (`/api/auth/login`), login por código enviado por e-mail (`/api/auth/request-code` + `/api/auth/verify-code`) e recuperação de senha (`forgot-password`/`reset-password`).
- **Sessão:** cookie `consultagleego_session`, validade de 30 dias, lido por `getCurrentUser()` em `lib/auth.ts`. Senhas usam `scrypt` com salt.
- **Admin:** e-mail e senha. O primeiro SUPERADMIN é criado com `npm run db:create-admin`; os demais pelo próprio painel (Usuários).

Guards em `lib/auth.ts` (sempre verificados no servidor, nunca confiar no papel enviado pelo navegador):

| Função | Quem passa |
|--------|------------|
| `getCurrentUser()` | Qualquer usuário logado |
| `requireAdmin()` | `ADMIN` ou `SUPERADMIN` |
| `requireSuperadmin()` | Só `SUPERADMIN` (ex.: alterar status de pedido manualmente) |
| `requireAdminAccess('OPERATIONAL' \| 'ADMINISTRATIVE')` | `SUPERADMIN`, ou `ADMIN` com o nível de acesso correspondente |

`app/admin/layout.tsx` protege todo o painel; cada rota de API administrativa repete a checagem.

---

## 9. Fluxo de compra (checkout)

**O site não coleta dados de cartão.** Nenhum campo, rota ou log recebe número, validade ou CVV. O cartão é digitado só na página hospedada do Asaas.

1. **Placa e consulta** — o campo de placa leva para `/checkout?placa=&produto=`, uma página aberta. Sem `produto`, ela mostra as opções.
2. **Resumo** — consulta, itens, preço, razão social, CNPJ, provedor e links legais aparecem antes de qualquer login. `GET /api/checkout/config` informa provedor, métodos e se há sessão.
3. **Dados e aceite** — `POST /api/checkout/prepare` aceita cliente logado ou visitante (nome, e-mail e CPF/CNPJ; WhatsApp e endereço só são obrigatórios no Mercado Pago), aplica cupom e registra o aceite legal. E-mail que já tem conta devolve 409 `LOGIN_REQUIRED`.
4. **Pagamento**
   - Asaas: `POST /api/checkout/asaas-payment` (`orderId` e `method`) devolve `redirectUrl`, a fatura do Asaas;
   - Mercado Pago: `POST /api/checkout/offline-payment` (Pix e boleto na tela);
   - total zero (cupom 100%): `POST /api/checkout/payment` confirma direto.
5. **Volta** — `/obrigado?pedido=<id>` consulta `GET /api/checkout/order-status` a cada 5 s. É só leitura: abrir a página nunca confirma pagamento.
6. **Liberação** — no Asaas, só o webhook muda o pedido para `PAID`; então a consulta é enviada à Company (seção 11).

**Compra sem login** (`lib/guest-checkout.ts`): o navegador recebe o cookie `consultagleego_guest` (httpOnly) e o pedido guarda só o hash (`Order.guestTokenHash`). `findAuthorizedOrder` autoriza pela sessão ou por esse cookie; o id do pedido sozinho não basta. Depois do pagamento, `ensureCustomerAccount` cria a conta e envia o link para criar a senha (7 dias).

**Google Ads** (`lib/tracking.ts`): "Iniciar finalização de compra" sai no clique que leva ao pagamento; "Compra" sai em `/obrigado`, só com pagamento aprovado, com `value`, `currency` e `transaction_id` (id do pedido). ID da conta e rótulos: Admin → SEO → Scripts / Pixels. As tags respeitam o consentimento de cookies.

CEP: `GET /api/checkout/cep`. Cupom: `POST /api/checkout/validate-coupon` / `coupon`.

---

## 10. Pagamentos (Mercado Pago e Asaas)

### Configuração
Em **Admin → Integrações**: provedor ativo, ambiente, credenciais e métodos habilitados. Procedimento passo a passo do Mercado Pago: `docs/ADMIN_PROCEDIMENTO_MERCADO_PAGO.md`. Há botões de teste de conexão e de venda de teste.

### Mercado Pago
- Cobranças são criadas pela **Orders API** (`/v1/orders`). Pix e boleto têm plano B pela Payments API (`/v1/payments`).
- IDs: a order tem id `ORD…` (salvo em `Payment.providerOrderId`); o pagamento dentro dela tem id `PAY…` (salvo em `Payment.externalId`). **IDs `PAY…` não existem em `/v1/payments`**; o status é lido da order. Pagamentos da Payments API têm id numérico e são consultados em `/v1/payments/{id}`.
- **Webhook:** `POST /api/webhooks/mercadopago`. A assinatura `x-signature` é validada com HMAC-SHA256 (tolerância de 5 min contra replay) usando `MERCADO_PAGO_WEBHOOK_SECRET` ou o segredo salvo no admin. Há limite de 60 requisições/min por IP.
- Após validar, o sistema **consulta o status no provedor** (não confia no corpo do webhook) e chama `processPaymentEvent`.

### Asaas
- Cobrança **hospedada** (`createAsaasHostedCharge`): `POST /v3/payments` com `externalReference` = id do pedido e `callback.successUrl` = `/obrigado?pedido=<id>`. O cliente é redirecionado para a `invoiceUrl`.
- Há **uma cobrança por pedido** (`order:<id>:asaas:hosted`): trocar a forma de pagamento atualiza a mesma cobrança (`PUT`).
- O domínio do site precisa estar em **Asaas → Configurações da conta → Informações**. Se o Asaas recusar a `successUrl`, a cobrança é criada sem a volta automática e o aviso aparece no histórico do pedido.
- Webhook: `POST /api/webhooks/asaas`. Só `PAYMENT_CONFIRMED` e `PAYMENT_RECEIVED` liberam o relatório, e o status é conferido na API do Asaas antes. A exceção é a conciliação manual feita por um administrador.
- Teste no admin: cria uma cobrança de R$ 5 e mostra o link da página do Asaas.

### Regras de status (`lib/payment-webhook.ts`)
- Eventos são idempotentes (`PaymentEvent` único por provedor + id do evento).
- O status não regride de um estado final para pendente; a única regressão permitida é de aprovado para cancelado/recusado.
- Pagamento aprovado → pedido `PAID` → envio automático à Company.
- Estorno/chargeback → pedido `CANCELLED`.
- Notificação que só confirma "pendente" apenas atualiza `lastSyncedAt`.

### Conciliação
`POST /api/admin/payments/reconcile` (botão **Reconciliar pendentes** em Admin → Pagamentos) consulta no provedor os pagamentos ainda pendentes e aplica o status real. Não há agendamento automático: dispare pelo painel ou configure um cron externo chamando essa rota com uma sessão de admin.

---

## 11. Consulta veicular (Company Conferi)

### Produtos suportados
`conferi-auto-veiculo`, `conferi-auto-pericia-gold`, `conferi-bin`, `conferi-estadual`, `conferi-crlv`, `conferi-gravame`, `conferi-agregados`. Cada `Product` do catálogo aponta para um deles em `providerProduct` (sem esse vínculo o pedido pago **não** é enviado). `providerEndpointKey` permite sobrescrever o endpoint padrão. Detalhes de cada consulta: `docs/TIPOS DE CONSULTA.md`.

### Ambientes
`homologation` e `production`, com endpoints fixos em `lib/company-conferi.ts`. O ambiente, usuário, senha e token do webhook ficam em `Setting company.conferi`.

### Envio (`lib/company-query.ts` → `submitOrderToCompany`)
- Aceita pedidos `PAID`, `COMPLETED` ou bonificados.
- Monta os parâmetros (placa normalizada; `produto` para Veículo/Gold; `chassi` para Gravame), cria/atualiza `VehicleQuery` e chama a Company.
- Interpreta `solicitacao.acao`: `1` concluída, `4` em processamento, `0` não encontrado, `2` erro de autenticação, `3` entrada inválida, `6` sem créditos, `8` acesso negado, `9` expirada; outros = falha.
- Até **3 tentativas** por consulta; erros de rede/5xx podem ser reenviados.
- Concluída → gera o PDF, move o pedido para `COMPLETED` e envia e-mail.

### Retorno assíncrono
Quando a Company responde "em processamento", o resultado chega por:
- webhook da Company: `/api/webhooks/company-conferi` ou `/api/public/webhooks/conferi`, com `codigo_consulta` e token (`?token=` ou header `x-company-webhook-token`) validado contra o token salvo;
- botão **Atualizar status** na área do cliente/admin (`refreshQueryFromCompany`), que reconsulta pelo código.

Após **15 minutos** sem resposta final, a consulta vai para `IN_ANALYSIS` (mesa de análise técnica) e o cliente recebe um aviso por e-mail.

### Monitoramento de mudanças no JSON
`lib/company-response-monitor.ts` registra a estrutura do primeiro retorno de cada produto e sinaliza campos novos em Admin → Consultas, para que os templates de laudo sejam atualizados quando o fornecedor mudar o layout.

---

## 12. Laudos em PDF

- `lib/report-renderer.ts` escolhe o template pelo `providerProduct`: Gravame, BIN, Estadual, Veículo (essencial) e Perícia Gold (layout por módulos).
- Os templates geram HTML (`*-report-template.ts`) e o Puppeteer converte em PDF (`*-report.ts`). Ícones ficam em `public/report-icons`.
- O PDF é salvo em `VehicleQuery.reportPdf` com hash (`reportPdfHash`). Downloads: `/api/account/queries/[orderId]/pdf` (cliente) e `/api/admin/queries/[id]/pdf` (admin).
- **Validação pública:** o laudo traz o `hashPesquisa`; `/validar/[token]` confirma a autenticidade mostrando apenas dados básicos.
- Admin pode gerar novamente um PDF (`/api/admin/queries/[id]/pdf/generate`) ou todos (`/api/admin/queries/regenerate-pdfs`) após mudar um template.
- Falha na geração do PDF não impede gravar o retorno da Company; a auditoria do pedido registra "PDF do laudo não foi gerado".

---

## 13. E-mails transacionais

`lib/email.ts` (Nodemailer, SMTP do ambiente ou do admin):

| Função | Quando |
|--------|--------|
| `sendLoginCode` | Código de acesso por e-mail |
| `sendPasswordReset` | Recuperação de senha |
| `sendAccountCreated` | Link para criar a senha de quem comprou sem cadastro |
| `sendContactMessage` | Formulário de contato; vai para o e-mail do rodapé (ou o remetente do SMTP), com resposta para o cliente |
| `sendBonusAccess` | Consulta bonificada criada pelo admin (com senha temporária) |
| `sendPaymentChargeEmail` | Cobrança Pix/boleto/link ou confirmação de cartão |
| `sendQueryProcessing` | Consulta em processamento na Company |
| `sendQueryInAnalysis` | Consulta foi para a mesa de análise |
| `sendQueryCompleted` | Laudo disponível (enviado uma vez por consulta) |
| `sendSmtpTest` | Teste de SMTP no admin |

Falha de e-mail nunca desfaz cobrança nem consulta: é registrada em log/auditoria.

---

## 14. Área do cliente

`/minha-conta` (`app/minha-conta/`): visão geral, consultas (status, atualizar, baixar laudo), pagamentos, veículos (dados básicos retornados) e perfil (dados e troca de senha). APIs em `/api/account/*`, sempre restritas aos pedidos do próprio usuário.

---

## 15. Painel administrativo

Acesso em `/admin` (ADMIN ou SUPERADMIN). Menu (`components/admin-shell.tsx`):

| Seção | Módulos |
|-------|---------|
| Visão geral | Dashboard (receita, pedidos, consultas e clientes dos últimos 7 dias) |
| Comercial | Clientes, Leads, Carrinhos abandonados, Recuperações |
| Operação | Consultas realizadas, Consulta bonificada, Fornecedores |
| Vendas | Pedidos (com "Ver histórico" e "Enviar p/ Company"), Pagamentos (com conciliação) |
| Produtos | Consultas (catálogo), Ordem de exibição, Características, Preços, Cupons |
| Site | Depoimentos, PDF de exemplo, Home, Páginas, Menu, Rodapé, Banners, Mídias |
| Conteúdo | Blog, Categorias, FAQ |
| Marketing | Campanhas, UTMs, Templates, Templates de Laudo, Automações* |
| SEO | Visão geral, Redirecionamentos, Scripts / Pixels |
| Relatórios | Funil, Conversão |
| Sistema | Marca, Usuários, Permissões, Integrações, Configurações, Diagnóstico, Logs |

\* Itens sem tela própria caem no fallback `app/admin/[...slug]` e aparecem como "em breve" (mapa em `app/admin/placeholder-pages.ts`). Hoje é o caso de **Automações**.

Operações de destaque:
- **Pedidos:** alterar status manualmente (só SUPERADMIN). Marcar como Pago dispara a consulta na Company; o retorno do envio aparece na própria linha.
- **Consulta bonificada:** cria pedido gratuito para um cliente (com acesso enviado por e-mail).
- **Consultas realizadas:** filtros por placa/produto/status/ambiente, JSON bruto, PDF, reenvio e regeneração.

---

## 16. Auditoria, logs e diagnóstico

### Auditoria por pedido
Cada passo relevante do pedido é gravado em `OrderAuditEvent` por `lib/order-audit.ts` (`recordOrderEvent`): cliente na etapa de pagamento, cobrança gerada/recusada, falhas do provedor, webhooks, mudanças de status do pagamento, envio/resposta/erro da Company, mesa de análise e ações manuais do admin (com o e-mail de quem fez). A gravação nunca interrompe o fluxo principal, deduplica erros repetidos e remove campos sensíveis (tokens, senhas, dados de cartão).

No admin, **Pedidos → Ver histórico** (ou **Pagamentos → Ver histórico**) abre o painel com:
- diagnóstico em uma frase (ex.: "Cliente não iniciou o pagamento", "Erro ao gerar a cobrança", "Pago, mas a consulta não foi enviada à Company");
- resumo do pedido, da consulta e de cada pagamento;
- linha do tempo completa (`GET /api/admin/orders/[id]/timeline`). Para pedidos anteriores à auditoria, a linha do tempo é reconstruída a partir de `Payment`, `PaymentEvent` e `VehicleQuery`.

### Logs do sistema
`lib/logger.ts` grava JSON por linha no **stdout** (visível no painel do EasyPanel/Docker) e em arquivos rotativos em `logs/` (2 MB × 5 arquivos), exibidos em **Admin → Logs**. Os route handlers podem usar `logRequest()` para registrar requisição, resposta e erros não tratados. Em container, a pasta `logs/` é perdida a cada deploy, a menos que seja montado um volume.

### Diagnóstico
**Admin → Diagnóstico** verifica a conexão com o banco, se as colunas esperadas existem (útil após um `db push`) e a configuração de pagamento.

---

## 17. Site público, CMS e SEO

- Home montada em `app/page.tsx` com componentes de `components/site.tsx`; blocos e tema vêm de `HomeSection`/`home.theme` com fallback estático quando o banco está vazio.
- Catálogo: `data/products.ts` (fallback) + tabela `Product`. Ordem e destaque editáveis no admin.
- Blog, FAQ, páginas institucionais (sobre, termos, privacidade, reembolso, cookies) editáveis pelo admin.
- SEO: `app/sitemap.ts`, `app/robots.ts`, metadados padrão (`seo.defaults`), redirecionamentos 301 (`SeoRedirect`) e scripts/pixels (`seo.scripts`, injetados por `components/tracking-scripts.tsx`).
- Banner de cookies (`components/cookie-consent.tsx`) e botão flutuante de WhatsApp.
- Imagens externas precisam estar em `images.remotePatterns` (`next.config.mjs`); uploads locais do admin usam data URLs com limite de tamanho e tipo.

---

## 18. Referência de rotas de API

| Grupo | Rotas | Acesso |
|-------|-------|--------|
| Autenticação | `/api/auth/{login,logout,register,quick-register,request-code,verify-code,forgot-password,reset-password,session}` | Público / sessão |
| Contato | `POST /api/contact` | Público, com limite por IP |
| Checkout | `/api/checkout/{start,config,prepare,payment,asaas-payment,offline-payment,payment-status,order-status,cep,coupon,validate-coupon}` | Sessão ou cookie de visitante (`start`: logado) |
| Conta | `/api/account/{profile,change-password,force-password,payments,aggregates,orders/[id],queries,queries/[orderId]/{pdf,refresh,report}}` | Cliente logado |
| Webhooks | `/api/webhooks/{mercadopago,asaas,company-conferi}`, `/api/public/webhooks/conferi` | Assinatura/token do provedor |
| Público | `/api/products`, `/api/products/[slug]`, `/api/public/{faq,example-report,turnstile,recaptcha,validate/[token]}`, `/api/site/{footer,tracking}`, `/api/vehicle/aggregates` | Público |
| Admin | `/api/admin/*` (pedidos, pagamentos, consultas, produtos, cupons, conteúdo, SEO, usuários, integrações, configurações, logs, diagnóstico etc.) | ADMIN/SUPERADMIN |

Convenções: respostas JSON com `{ data }` em caso de sucesso e `{ error }` com status HTTP adequado em caso de erro; validação e normalização dos dados sempre no servidor.

---

## 19. Build e deploy

### Docker
O `Dockerfile` tem estágios pensados para cache:

| Estágio | Função |
|---------|--------|
| `deps` | `npm ci` (refeito só quando `package-lock.json` muda) |
| `chrome` | Baixa o Chrome do Puppeteer para `/opt/puppeteer` (precisa de `unzip`) |
| `builder` | `npm run build` (gera o Prisma Client e o build standalone) |
| `runner` | Imagem final com as bibliotecas de sistema do Chrome, o build standalone, `node_modules`, Prisma e o Chrome |

Requer BuildKit (`--mount=type=cache`, `COPY --chmod`).

### Inicialização (`docker-entrypoint.sh`)
1. Se `DATABASE_URL` estiver definida, aplica o schema com `prisma db push` (até 5 tentativas, aguardando o banco).
2. Executa o seed (`prisma db seed`, idempotente).
3. Inicia `node server.js` na porta 3000.

### EasyPanel (ambiente de referência)
- O serviço builda a partir do repositório Git (branch `main`) com o `Dockerfile` da raiz.
- Variáveis de ambiente são cadastradas no serviço. O EasyPanel as repassa também como `--build-arg`, e elas aparecem no log de builds com falha. **Não cole logs de build em canais públicos** e, se possível, marque segredos apenas como runtime.
- Confirme no log de build o `GIT_SHA` do commit esperado.

### Pós-deploy
- Teste uma compra com Pix em valor baixo e acompanhe em **Pedidos → Ver histórico**.
- Gere um laudo para confirmar que o Puppeteer encontra o Chrome.
- Verifique os webhooks no painel do Mercado Pago (URL `https://<domínio>/api/webhooks/mercadopago`) e da Company.

---

## 20. Scripts de manutenção

| Script | Uso |
|--------|-----|
| `npx tsx scripts/regenerate-all-pdfs.ts` | Regera o PDF de todas as consultas concluídas (após mudar template) |
| `npx tsx scripts/clear-pdfs.ts` | Limpa PDFs salvos para forçar nova geração |
| `npx tsx scripts/gen-preview.mjs` | Gera um PDF de prévia do laudo Perícia Gold (importa arquivos `.ts`, por isso roda com `tsx`) |
| `npm run db:create-admin` | Cria/atualiza o SUPERADMIN |

Rode sempre com `DATABASE_URL` apontando para o banco correto.

---

## 21. Segurança

- Segredos no banco são criptografados com AES-256-GCM (`SMTP_ENCRYPTION_KEY`). Guarde essa chave em cofre; sem ela os segredos salvos ficam ilegíveis.
- Webhook do Mercado Pago: HMAC com tolerância de tempo e limite por IP. Webhook da Company: token com comparação em tempo constante.
- Status de pagamento é sempre confirmado consultando o provedor com o token do lojista; o navegador do cliente não consegue aprovar um pedido.
- Rotas administrativas verificam a sessão no servidor; mudanças críticas exigem SUPERADMIN.
- Aceite legal registrado com data, versão e IP por pedido.
- A auditoria remove campos sensíveis e não guarda dados de cartão (o cartão é digitado só na página do Asaas).
- **Nunca** versionar `.env` ou senhas reais em arquivos do repositório (inclusive na pasta `docs/`).

---

## 22. Convenções de desenvolvimento

- Regras de negócio e integrações em `lib/`; route handlers finos em `app/api/`.
- Validar e normalizar entradas no servidor; responder JSON com status HTTP adequado; usar transações para mudanças em vários registros.
- Preferir os models e o padrão `Setting`/`HomeSection` antes de criar novas tabelas. Após mudar o schema: `npm run db:generate` e `db:push`.
- Admin: usar `AdminShell` e as classes existentes (`admin-cms`, `admin-secondary-button`, `admin-order-table` etc.). Grids com `minmax(0, 1fr)`, filhos com `min-width: 0` e layouts que colapsam abaixo de tablet, sem rolagem horizontal da página.
- Registrar passos relevantes de pedido com `recordOrderEvent` e eventos técnicos com `logger`.
- Antes de publicar: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- Commits no padrão Conventional Commits (`feat:`, `fix:`, `build:`), em português.

---

## 23. Solução de problemas

| Sintoma | Causa provável / ação |
|---------|-----------------------|
| Pedido pago continua pendente | Webhook não chegou ou falhou. Veja **Ver histórico**; use **Reconciliar pendentes** em Pagamentos. Confira a URL e o segredo do webhook no Mercado Pago. |
| `status_lookup_failed` com `paymentsStatus: 404` | Pagamento `PAY…` consultado em `/v1/payments`. Já corrigido: o status é lido da order (`providerOrderId`). Se o pagamento não tiver `providerOrderId`, consulte no painel do MP. |
| `invalid_signature` no webhook | `MERCADO_PAGO_WEBHOOK_SECRET` diferente do configurado no Mercado Pago. |
| "Pago, mas a consulta não foi enviada" | Produto sem `providerProduct`, limite de 3 tentativas ou credenciais da Company. O motivo aparece no histórico; use **Enviar p/ Company**. |
| Consulta `NO_CREDITS` / `AUTH_ERROR` | Créditos ou credenciais na Company Conferi. |
| Laudo sem PDF | Chrome não encontrado (`PUPPETEER_CACHE_DIR`/`PUPPETEER_EXECUTABLE_PATH`) ou erro de template; ver logs e regerar o PDF no admin. |
| Build falha em "no zip archiver is available" | Falta `unzip` no estágio `chrome` do Dockerfile. |
| Segredos "somem" após trocar `SMTP_ENCRYPTION_KEY` | Esperado: recadastre SMTP, Mercado Pago, Asaas e Company no admin. |
| Container não sobe: "não foi possível aplicar o schema Prisma" | Banco indisponível ou `DATABASE_URL` incorreta. |

---

## 24. Pontos de atenção e evolução

- **Migrations:** substituir `db push` por `prisma migrate` antes de mudanças destrutivas no schema.
- **Conciliação automática:** não há agendamento interno; recomenda-se um cron chamando a conciliação periodicamente.
- **Webhooks da Company:** as rotas `/api/webhooks/company-conferi` e `/api/public/webhooks/conferi` ainda não gravam eventos na auditoria do pedido (o resultado aparece pela `VehicleQuery`).
- **Next.js 14.2.15** tem alerta de segurança publicado; atualizar para a versão corrigida mais recente da linha 14.2.
- **Logs em arquivo** são efêmeros no container; montar volume em `APP_LOG_DIR` se precisar de histórico.
- **Testes automatizados:** não existem; recomendável cobrir ao menos as regras de status de pagamento (`lib/payment-webhook.ts`) e a interpretação do retorno da Company.
- **Módulo Automações** ainda é placeholder.
