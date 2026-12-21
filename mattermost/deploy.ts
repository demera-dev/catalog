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

export default function deploy(ctx: Ctx) {
  return {
    env: [
      { key: 'APP_URL', value: ctx.services.mattermost.public?.url ?? ctx.services.mattermost.internal.url ?? '', replace: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) right away and create your account: the first account becomes the system administrator. Then create a team and invite people with its invite link.

The Mattermost apps for computers and phones connect to {{env.APP_URL}}. Email isn't set up, so there are no email notifications or password resets until you add an SMTP server in Mattermost's System Console → Environment → SMTP.`,
  }
}
