// What installing this template sets: compose.yaml's ${KEY}s. Passwords are made once and kept.
type Ctx = {
  params: Record<string, unknown>
  services: Record<string, { internal: { host: string; url?: string }; public?: { host: string; url: string } }>
}

/** Letters and digits without look-alikes, from a secure source. */
function password(length: number) {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  while (out.length < length)
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) if (b < 224 && out.length < length) out += chars[b % chars.length]
  return out
}

/** The answers' email settings (Send email off: all empty, nothing sent). */
function mail(p: Record<string, unknown>) {
  const on = p.email === true
  const text = (v: unknown) => (on && v != null ? String(v).trim() : '')
  return {
    on,
    host: text(p.smtpHost),
    port: on ? String(p.smtpPort ?? 587) : '587',
    security: (on ? String(p.smtpSecurity ?? 'starttls') : 'none') as 'starttls' | 'tls' | 'none',
    user: text(p.smtpUser),
    password: on && p.smtpPassword != null ? String(p.smtpPassword) : '',
    from: text(p.fromAddress),
  }
}

export default function deploy(ctx: Ctx) {
  const m = mail(ctx.params)
  return {
    env: [
      { key: 'APP_URL', value: ctx.services.n8n.public?.url ?? ctx.services.n8n.internal.url ?? '', replace: true },
      { key: 'APP_HOST', value: ctx.services.n8n.public?.host ?? ctx.services.n8n.internal.host, replace: true },
      { key: 'ENCRYPTION_KEY', value: password(32), secret: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'RUNNERS_TOKEN', value: password(48), secret: true },
      { key: 'TIME_ZONE', value: String(ctx.params.timeZone ?? 'UTC'), replace: true },
      { key: 'EMAIL_MODE', value: m.on ? 'smtp' : '', replace: true },
      { key: 'SMTP_HOST', value: m.host, replace: true },
      { key: 'SMTP_PORT', value: m.port, replace: true },
      { key: 'SMTP_TLS', value: String(m.security === 'tls'), replace: true },
      { key: 'SMTP_STARTTLS', value: String(m.security === 'starttls'), replace: true },
      { key: 'SMTP_USER', value: m.user, replace: true },
      { key: 'SMTP_PASSWORD', value: m.password, secret: true, replace: true },
      { key: 'MAIL_FROM', value: m.from, replace: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) right away and create the owner account: the first person to open it sets it up.

Webhooks you create are reached at \`{{env.APP_URL}}/webhook/…\`.`,
  }
}
