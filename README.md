# ipsvm.studio

Site institucional da **IPSVM Studio** — laboratório de produtos tecnológicos. São Paulo, BR.

Página estática (HTML/CSS, sem build) + uma função serverless (`/api/contact`) que envia o formulário para `contato@ipsvm.studio` via [Resend](https://resend.com). Hospedado na Vercel.

## Estrutura

```
public/                 # servido como está (outputDirectory)
├── index.html          # landing page
├── styles.css          # estilos do site
├── main.js             # envio do formulário (progressive enhancement)
├── brand/tokens.css    # tokens da marca (fonte da verdade: repositório ipsvm-brand)
├── fonts/              # Cinzel, DM Sans, JetBrains Mono (self-hosted, SIL OFL 1.1)
├── favicon.svg · apple-touch-icon.png · og-image.png
api/
└── contact.ts          # POST /api/contact → Resend
vercel.json             # headers de segurança, CSP, redirect www → apex
```

## Formulário de contato

- Com JS: `fetch` JSON para `/api/contact`, feedback inline.
- Sem JS: POST normal; a API responde `303` para `/?contato=ok|erro#contato`.
- Anti-spam: honeypot (`website`), validação de tamanho, checagem de `Origin`.
- `reply_to` é o e-mail do visitante — é só responder o e-mail recebido.

### Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Variável | Obrigatória | Padrão |
|---|---|---|
| `RESEND_API_KEY` | sim | — |
| `CONTACT_TO` | não | `contato@ipsvm.studio` |
| `CONTACT_FROM` | não | `IPSVM Studio <site@ipsvm.studio>` |
| `ALLOWED_ORIGINS` | não | `https://ipsvm.studio,https://www.ipsvm.studio` (+ URL do deploy) |

O domínio do `CONTACT_FROM` precisa estar **verificado no Resend** (registros SPF/DKIM no DNS de `ipsvm.studio`).

## Desenvolvimento

```bash
npm install
npx vercel link     # uma vez
npx vercel env pull # traz RESEND_API_KEY para .env.local
npm run dev         # http://localhost:3000
npm run typecheck
```

## Deploy

Push na `main` → produção na Vercel. PRs geram preview automaticamente.

---

*IPSVM Studio · São Paulo, BR*
