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
  const office = ctx.params.officeDocuments === true
  return {
    env: [
      { key: 'ADMIN_EMAIL', value: String(ctx.params.adminEmail ?? ''), replace: true },
      { key: 'APP_URL', value: ctx.services.paperless.public?.url ?? ctx.services.paperless.internal.url ?? '', replace: true },
      // The names it answers to: its public one, if it has one, its name inside the environment (health checks, the other services) and localhost.
      {
        key: 'ALLOWED_HOSTS',
        value: [ctx.services.paperless.public?.host, ctx.services.paperless.internal.host, 'localhost'].filter(Boolean).join(','),
        replace: true,
      },
      { key: 'ADMIN_PASSWORD', value: password(32), secret: true },
      { key: 'SECRET_KEY', value: password(64), secret: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'OCR_LANGUAGE', value: String(ctx.params.ocrLanguage ?? 'eng'), replace: true },
      { key: 'TIME_ZONE', value: String(ctx.params.timeZone ?? 'UTC'), replace: true },
      // Office documents: Tika and Gotenberg run only when chosen.
      { key: 'OFFICE_DOCUMENTS', value: String(office), replace: true },
      { key: 'COMPOSE_PROFILES', value: office ? 'office' : '', replace: true },
      { key: 'SMTP_HOST', value: m.host, replace: true },
      { key: 'SMTP_PORT', value: m.port, replace: true },
      { key: 'SMTP_STARTTLS', value: String(m.security === 'starttls'), replace: true },
      { key: 'SMTP_TLS', value: String(m.security === 'tls'), replace: true },
      { key: 'SMTP_USER', value: m.user, replace: true },
      { key: 'SMTP_PASSWORD', value: m.password, secret: true, replace: true },
      { key: 'MAIL_FROM', value: m.from, replace: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) and sign in as **admin** with this password: {{env.ADMIN_PASSWORD}}. The first start takes a few minutes.

Upload documents by dragging them onto the dashboard; Paperless reads them and makes them searchable.${office ? ' Word, Excel and LibreOffice files and emails (.eml) work too.' : ''}`,
  }
}
