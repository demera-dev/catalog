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
      { key: 'APP_URL', value: ctx.services.odoo.public?.url ?? ctx.services.odoo.internal.url ?? '', replace: true },
      { key: 'MASTER_PASSWORD', value: password(32), secret: true },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) right away: Odoo asks you to create your database first. In that form, the master password is {{env.MASTER_PASSWORD}}. Choose your company name, your email and a password for yourself there: they are what you sign in with from then on.

Untick "Demo data" unless you only want to try Odoo out. To send invoices and quotes by email, add your mail provider's SMTP server in Odoo's settings, under Custom Email Servers.`,
  }
}
