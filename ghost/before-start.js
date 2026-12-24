// Run before Ghost starts: wait for MySQL, then release a migration lock that
// an earlier start left behind when it was stopped part-way (a restart or a
// lost machine during the first start's migrations). Only one Ghost runs at a
// time (it doesn't support more, and its volume is attached to one instance),
// so a lock found now is never another Ghost's. knex-migrator's own advice for
// this error is the same statement.
const mysql = require(require.resolve('mysql2/promise', { paths: ['/var/lib/ghost/current'] }))

const env = process.env
const connection = {
  host: env.database__connection__host,
  port: Number(env.database__connection__port || 3306),
  user: env.database__connection__user,
  password: env.database__connection__password,
  database: env.database__connection__database,
  allowPublicKeyRetrieval: true,
}

async function main() {
  const until = Date.now() + 5 * 60_000
  let db
  for (;;) {
    try {
      db = await mysql.createConnection(connection)
      break
    } catch (e) {
      if (Date.now() > until) throw e
      console.log(`Waiting for the database (${e.code || e.message})…`)
      await new Promise((r) => setTimeout(r, 2000))
    }
  }
  try {
    const [r] = await db.query("UPDATE migrations_lock SET locked = 0, released_at = NOW() WHERE lock_key = 'km01' AND locked = 1")
    if (r.affectedRows) console.log('Released the migration lock an interrupted start left behind.')
  } catch (e) {
    // A new database has no lock table yet.
    if (e.code !== 'ER_NO_SUCH_TABLE') throw e
  } finally {
    await db.end()
  }
}

main().catch((e) => {
  console.error('Before start:', e.message)
  process.exit(1)
})
