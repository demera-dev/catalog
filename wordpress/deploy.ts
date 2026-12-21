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
      { key: 'APP_URL', value: ctx.services.wordpress.public?.url ?? ctx.services.wordpress.internal.url ?? '', replace: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'DB_ROOT_PASSWORD', value: password(32), secret: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) right away: WordPress asks for your site's title and creates your admin account (the first person to open it sets it up). Afterwards, sign in at [{{env.APP_URL}}/wp-admin]({{env.APP_URL}}/wp-admin).

Uploads of up to 128 MB work. To send email reliably (password resets, contact forms), add an SMTP plugin such as WP Mail SMTP and give it your mail provider's settings.`,
  }
}
