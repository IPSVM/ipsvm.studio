# ipsvm.studio

Site institucional da **IPSVM Studio** — laboratório de produtos tecnológicos. São Paulo, BR.

Página estática (HTML/CSS, sem build) + uma função serverless (`/api/contact`) que envia o formulário para `contato@ipsvm.studio` via SMTP com [Nodemailer](https://nodemailer.com) (hoje, SMTP do Google Workspace). Hospedado na Vercel.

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
└── contact.ts          # POST /api/contact → SMTP (Nodemailer)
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
| `SMTP_USER` | sim | — (conta Workspace da qual `contato@` é alias) |
| `SMTP_PASS` | sim | — (senha de app, não a senha da conta) |
| `SMTP_HOST` | não | `smtp.gmail.com` |
| `SMTP_PORT` | não | `465` (TLS implícito; `587` usa STARTTLS) |
| `CONTACT_TO` | não | `contato@ipsvm.studio` |
| `CONTACT_FROM` | não | `IPSVM Studio <contato@ipsvm.studio>` |
| `ALLOWED_ORIGINS` | não | `https://ipsvm.studio,https://www.ipsvm.studio` (+ URLs do deploy) |

`CONTACT_FROM` precisa estar em **Gmail → Configurações → Contas → Enviar e-mail como** da conta do `SMTP_USER`; caso contrário o Gmail reescreve o remetente para a própria conta.

Trocar de provedor (Postal, SES, Resend SMTP…) é só mudar `SMTP_*` — o código não muda.

## Desenvolvimento

```bash
npm install
npx vercel link     # uma vez
npx vercel env pull # traz as variáveis SMTP_* para .env.local
npm run dev         # http://localhost:3000
npm run typecheck
```

## Deploy

Push na `main` → produção na Vercel. PRs geram preview automaticamente.

---

*IPSVM Studio · São Paulo, BR*
