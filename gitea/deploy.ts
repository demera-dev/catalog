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
  const signUps = ctx.params.signUps !== false
  return {
    env: [
      { key: 'APP_URL', value: ctx.services.gitea.public?.url ?? ctx.services.gitea.internal.url ?? '', replace: true },
      { key: 'APP_HOST', value: ctx.services.gitea.public?.host ?? ctx.services.gitea.internal.host, replace: true },
      { key: 'SECRET_KEY', value: password(64), secret: true },
      { key: 'INTERNAL_TOKEN', value: password(64), secret: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'DISABLE_REGISTRATION', value: String(!signUps), replace: true },
      { key: 'MAIL_ENABLED', value: String(m.on), replace: true },
      { key: 'SMTP_PROTOCOL', value: m.on ? { starttls: 'smtp+starttls', tls: 'smtps', none: 'smtp' }[m.security] : '', replace: true },
      { key: 'SMTP_HOST', value: m.host, replace: true },
      { key: 'SMTP_PORT', value: m.port, replace: true },
      { key: 'SMTP_USER', value: m.user, replace: true },
      { key: 'SMTP_PASSWORD', value: m.password, secret: true, replace: true },
      { key: 'MAIL_FROM', value: m.from, replace: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `${
      signUps
        ? 'Open [{{env.APP_URL}}]({{env.APP_URL}}) right away and register: the first account becomes the administrator. Once everyone who needs one has an account, turn off "Anyone can sign up".'
        : 'Sign-ups are closed: only the administrator can add people (Site Administration → User Accounts). If nobody has an account yet, turn on "Anyone can sign up" and register first: the first account becomes the administrator.'
    }

Git works over HTTPS: clone \`{{env.APP_URL}}/<owner>/<repository>.git\`. Use an access token (Settings → Applications in Gitea) as the password when Git asks.`,
  }
}
