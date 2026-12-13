# Consulta Gleego

Plataforma de venda de consultas e laudos veiculares: site público, checkout com Mercado Pago/Asaas, integração com a Company Conferi, geração de laudos em PDF, área do cliente e painel administrativo.

**Stack:** Next.js 14 (App Router) · React 18 · TypeScript · Prisma 6 · PostgreSQL · Puppeteer · Docker.

## Início rápido

```bash
npm install
cp .env.example .env          # preencha DATABASE_URL, SMTP_* e SMTP_ENCRYPTION_KEY
npm run db:generate
npm run db:push
npm run db:seed
ADMIN_NAME="Administrador" ADMIN_EMAIL="admin@exemplo.com" ADMIN_PASSWORD="<senha-forte>" npm run db:create-admin
npm run dev                   # http://localhost:3000  ·  admin em /admin
```

Verificação antes de publicar: `npx tsc --noEmit`, `npm run lint` e `npm run build`.

## Documentação

- [Documentação de desenvolvimento](docs/DOCUMENTACAO-DESENVOLVIMENTO.md): arquitetura, variáveis de ambiente, modelo de dados, fluxos de pagamento e consulta, laudos, painel admin, deploy e solução de problemas.
- [Procedimento do Mercado Pago](docs/ADMIN_PROCEDIMENTO_MERCADO_PAGO.md): ativação dos pagamentos no admin.
- [Tipos de consulta](docs/TIPOS%20DE%20CONSULTA.md): produtos da Company Conferi.
- [Primeiro superadmin](docs/admin-setup.md).
