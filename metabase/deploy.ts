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
      { key: 'APP_URL', value: ctx.services.metabase.public?.url ?? ctx.services.metabase.internal.url ?? '', replace: true },
      { key: 'ENCRYPTION_KEY', value: password(32), secret: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) right away and create your admin account: the first person to open it sets it up. The first start takes a few minutes.

Then add the database you want to explore, by the name other services reach it at. To email dashboards and alerts, add your mail provider's SMTP server under Admin settings → Settings → Email.`,
  }
}
