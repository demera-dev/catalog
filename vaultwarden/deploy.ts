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
      { key: 'APP_URL', value: ctx.services.vaultwarden.public?.url ?? ctx.services.vaultwarden.internal.url ?? '', replace: true },
      { key: 'ADMIN_TOKEN', value: password(48), secret: true },
      { key: 'SIGNUPS_ALLOWED', value: String(signUps), replace: true },
      { key: 'MAIL_ENABLED', value: String(m.on), replace: true },
      { key: 'SMTP_HOST', value: m.host, replace: true },
      { key: 'SMTP_PORT', value: m.port, replace: true },
      { key: 'SMTP_SECURITY', value: { starttls: 'starttls', tls: 'force_tls', none: 'off' }[m.security], replace: true },
      { key: 'SMTP_USER', value: m.user, replace: true },
      { key: 'SMTP_PASSWORD', value: m.password, secret: true, replace: true },
      { key: 'MAIL_FROM', value: m.from, replace: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `${
      signUps
        ? 'Open [{{env.APP_URL}}]({{env.APP_URL}}) and create your account; then everyone else who needs one creates theirs. Afterwards turn off "Anyone can create an account".'
        : 'New accounts are by invitation: invite people under Users on the admin page.'
    } The admin page, [{{env.APP_URL}}/admin]({{env.APP_URL}}/admin), opens with the admin token {{env.ADMIN_TOKEN}}.

In the Bitwarden apps and browser extensions, choose "self-hosted" and enter {{env.APP_URL}} as the server URL.`,
  }
}
