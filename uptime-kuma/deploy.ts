// What installing this template sets: compose.yaml's ${KEY}s. Passwords are made once and kept.
type Ctx = {
  params: { database?: string }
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
  const mariadb = (ctx.params.database ?? 'mariadb') === 'mariadb'
  return {
    env: [
      { key: 'APP_URL', value: ctx.services['uptime-kuma'].public?.url ?? ctx.services['uptime-kuma'].internal.url ?? '', replace: true },
      // The database is chosen once: kept on updates (Uptime Kuma keeps its own choice too).
      { key: 'DB_TYPE', value: mariadb ? 'mariadb' : 'sqlite' },
      // Runs the MariaDB service only when it is the database.
      { key: 'COMPOSE_PROFILES', value: mariadb ? 'mariadb' : '' },
      { key: 'DB_PASSWORD', value: password(32), secret: true },
      { key: 'DB_ROOT_PASSWORD', value: password(32), secret: true },
    ],
    // Shown once it is installed (Markdown): {{env.KEY}} names a value, a secret one shown the platform's own way.
    message: `Open [{{env.APP_URL}}]({{env.APP_URL}}) right away and create your admin account: the first person to open it sets it up. Its database ({{env.DB_TYPE}}) is ready; the first start takes a minute.

Then add the websites and services to watch, and under Settings → Notifications where alerts should go (email, Slack, Telegram and more).`,
  }
}
