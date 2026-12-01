import nodemailer from 'nodemailer';

/**
 * POST /api/contact
 * Recebe o formulário do site e envia para contato@ipsvm.studio via SMTP (Nodemailer).
 * Hoje: SMTP do Google Workspace. Qualquer servidor SMTP serve — só muda o env.
 *
 * Aceita:
 *  - application/json            → responde JSON (fluxo com JS)
 *  - application/x-www-form-urlencoded → redireciona para /?contato=ok|erro#contato (fluxo sem JS)
 *
 * Env:
 *  - SMTP_USER        (obrigatória) conta que autentica no SMTP
 *  - SMTP_PASS        (obrigatória) senha de app da conta
 *  - SMTP_HOST        (padrão: smtp.gmail.com)
 *  - SMTP_PORT        (padrão: 465 — TLS implícito; 587 usa STARTTLS)
 *  - CONTACT_TO       (padrão: contato@ipsvm.studio)
 *  - CONTACT_FROM     (padrão: "IPSVM Studio <contato@ipsvm.studio>" — precisa ser um "Enviar como" da conta SMTP)
 *  - ALLOWED_ORIGINS  (opcional, separado por vírgula; padrão: ipsvm.studio, www.ipsvm.studio e o deploy atual)
 */

type ContactInput = {
  name: string;
  email: string;
  company: string;
  message: string;
  website: string; // honeypot
};

const LIMITS = { name: 120, email: 200, company: 120, message: 5000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request): Promise<Response> {
  const wantsJson = (request.headers.get('content-type') ?? '').includes('application/json');

  if (!isAllowedOrigin(request)) {
    return reply(wantsJson, 403, { error: 'Origem não permitida' });
  }

  let input: ContactInput;
  try {
    input = await readInput(request, wantsJson);
  } catch {
    return reply(wantsJson, 400, { error: 'Requisição inválida' });
  }

  // Bot preencheu o honeypot: finge sucesso e descarta.
  if (input.website) return reply(wantsJson, 200, { ok: true });

  const error = validate(input);
  if (error) return reply(wantsJson, 422, { error });

  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    console.error('[contact] SMTP_USER/SMTP_PASS ausentes');
    return reply(wantsJson, 500, { error: 'Envio indisponível no momento' });
  }

  const port = Number(process.env.SMTP_PORT ?? 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const to = process.env.CONTACT_TO ?? 'contato@ipsvm.studio';
  const from = process.env.CONTACT_FROM ?? 'IPSVM Studio <contato@ipsvm.studio>';
  const subject = `[ipsvm.studio] Contato de ${input.name}${input.company ? ` · ${input.company}` : ''}`;

  try {
    await transport.sendMail({
      from,
      to,
      replyTo: { name: input.name, address: input.email },
      subject: subject.slice(0, 200),
      text: renderText(input),
      html: renderHtml(input),
    });
  } catch (err) {
    console.error('[contact] SMTP falhou', err instanceof Error ? err.message : err);
    return reply(wantsJson, 502, { error: 'Não foi possível enviar agora' });
  } finally {
    transport.close();
  }

  return reply(wantsJson, 200, { ok: true });
}

async function readInput(request: Request, isJson: boolean): Promise<ContactInput> {
  const raw: Record<string, unknown> = isJson
    ? await request.json()
    : Object.fromEntries(await request.formData());

  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  return {
    name: str(raw.name),
    email: str(raw.email),
    company: str(raw.company),
    message: str(raw.message),
    website: str(raw.website),
  };
}

function validate(i: ContactInput): string | null {
  if (!i.name || i.name.length > LIMITS.name) return 'Informe seu nome';
  if (!EMAIL_RE.test(i.email) || i.email.length > LIMITS.email) return 'Informe um e-mail válido';
  if (i.company.length > LIMITS.company) return 'Nome da empresa muito longo';
  if (i.message.length < 10 || i.message.length > LIMITS.message) return 'A mensagem deve ter entre 10 e 5000 caracteres';
  // Evita header injection via nome/empresa no assunto.
  if (/[\r\n]/.test(i.name + i.company)) return 'Caracteres inválidos';
  return null;
}

function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // clientes sem Origin (raros em browsers modernos); o honeypot segura o resto

  const allowed = new Set(
    (process.env.ALLOWED_ORIGINS ?? 'https://ipsvm.studio,https://www.ipsvm.studio')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) allowed.add(`https://${process.env.VERCEL_BRANCH_URL}`);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (process.env.VERCEL_ENV === 'development') allowed.add('http://localhost:3000');

  return allowed.has(origin);
}

function reply(json: boolean, status: number, body: { ok?: true; error?: string }): Response {
  if (json) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  const result = status === 200 ? 'ok' : 'erro';
  return new Response(null, { status: 303, headers: { Location: `/?contato=${result}#contato` } });
}

function renderText(i: ContactInput): string {
  return [
    `Nome: ${i.name}`,
    `E-mail: ${i.email}`,
    i.company ? `Empresa: ${i.company}` : null,
    '',
    i.message,
    '',
    '— Enviado pelo formulário de ipsvm.studio',
  ]
    .filter((l) => l !== null)
    .join('\n');
}

function renderHtml(i: ContactInput): string {
  const e = escapeHtml;
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1A1508;line-height:1.5">
<p><strong>Nome:</strong> ${e(i.name)}<br>
<strong>E-mail:</strong> <a href="mailto:${e(i.email)}">${e(i.email)}</a>${
    i.company ? `<br><strong>Empresa:</strong> ${e(i.company)}` : ''
  }</p>
<p style="white-space:pre-wrap">${e(i.message)}</p>
<p style="color:#6B6580;font-size:12px">Enviado pelo formulário de ipsvm.studio</p>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
