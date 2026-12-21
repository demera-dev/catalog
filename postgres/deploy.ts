// What installing this template sets: compose.yaml's ${KEY}s. Passwords are made once and kept.

type Ctx = { services: Record<string, { internal: { host: string } }> }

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
    env: [{ key: 'POSTGRES_PASSWORD', value: password(32), secret: true }],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Other services connect to host \`${ctx.services.postgres.internal.host}\`, port 5432, user \`postgres\`, database \`postgres\`, with this password: {{env.POSTGRES_PASSWORD}}

As one address: \`postgres://postgres:PASSWORD@${ctx.services.postgres.internal.host}:5432/postgres\` (put the password in place of PASSWORD).`,
  }
}
