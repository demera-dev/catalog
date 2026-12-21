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
  // Nextcloud takes the sender as its two halves.
  const [fromUser, fromDomain] = m.from.includes('@')
    ? [m.from.slice(0, m.from.lastIndexOf('@')), m.from.slice(m.from.lastIndexOf('@') + 1)]
    : ['', '']
  return {
    env: [
      { key: 'APP_URL', value: ctx.services.nextcloud.public?.url ?? ctx.services.nextcloud.internal.url ?? '', replace: true },
      // The names it answers to: its public one, if it has one, and its name inside the environment.
      {
        key: 'TRUSTED_DOMAINS',
        value: [ctx.services.nextcloud.public?.host, ctx.services.nextcloud.internal.host].filter(Boolean).join(' '),
        replace: true,
      },
      { key: 'DEFAULT_PHONE_REGION', value: String(ctx.params.phoneRegion ?? ''), replace: true },
      { key: 'SMTP_HOST', value: m.host, replace: true },
      { key: 'SMTP_PORT', value: m.port, replace: true },
      { key: 'SMTP_SECURE', value: m.security === 'tls' ? 'ssl' : m.security === 'starttls' ? 'tls' : '', replace: true },
      { key: 'SMTP_USER', value: m.user, replace: true },
      { key: 'SMTP_PASSWORD', value: m.password, secret: true, replace: true },
      { key: 'MAIL_FROM_ADDRESS', value: fromUser, replace: true },
      { key: 'MAIL_DOMAIN', value: fromDomain, replace: true },
      { key: 'ADMIN_PASSWORD', value: password(32), secret: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'CACHE_PASSWORD', value: password(32), secret: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) and sign in as **admin** with this password: {{env.ADMIN_PASSWORD}}. The first start sets everything up and takes a few minutes.

To use Nextcloud on your computer or phone, install the Nextcloud app and enter {{env.APP_URL}} as the server address.${m.on ? '' : " Email isn't set up, so there are no invitations, password resets or notifications by email until you give it an SMTP server."}`,
  }
}
