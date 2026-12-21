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
      { key: 'APP_URL', value: ctx.services.ghost.public?.url ?? ctx.services.ghost.internal.url ?? '', replace: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'DB_ROOT_PASSWORD', value: password(32), secret: true },
      { key: 'STAFF_DEVICE_VERIFICATION', value: String(m.on), replace: true },
      { key: 'SMTP_HOST', value: m.host, replace: true },
      { key: 'SMTP_PORT', value: m.port, replace: true },
      { key: 'SMTP_SECURE', value: String(m.security === 'tls'), replace: true },
      { key: 'SMTP_USER', value: m.user, replace: true },
      { key: 'SMTP_PASSWORD', value: m.password, secret: true, replace: true },
      { key: 'MAIL_FROM', value: m.from, replace: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}/ghost]({{env.APP_URL}}/ghost) right away and create your owner account: the first person to open it sets it up. Your site is at {{env.APP_URL}}.${
      m.on
        ? ''
        : "\n\nEmail isn't set up, so Ghost can't send newsletters, staff invitations or password resets yet. Turn on \"Send email\" with your mail provider's SMTP server to send them."
    }`,
  }
}
