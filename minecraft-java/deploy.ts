// What installing this template sets: compose.yaml's ${KEY}s from the answers.
type Ctx = {
  params: {
    motd?: string
    mode: string
    difficulty: string
    maxPlayers: number
    version: string
    onlineMode: boolean
    ops?: string
    allowList?: string
    eula: boolean
  }
}

/** "Steve, Alex" → "Steve,Alex". */
const names = (v?: string) =>
  (v ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)
    .join(',')

export default function deploy(ctx: Ctx) {
  // Minecraft won't start without it, so it is asked for and checked here, before anything is made.
  if (ctx.params.eula !== true) throw new Error('accept the Minecraft EULA to run a server')
  return {
    env: [
      { key: 'EULA', value: 'TRUE', replace: true },
      { key: 'MOTD', value: ctx.params.motd?.trim() || 'A Minecraft server', replace: true },
      { key: 'MODE', value: ctx.params.mode, replace: true },
      { key: 'DIFFICULTY', value: ctx.params.difficulty, replace: true },
      { key: 'MAX_PLAYERS', value: String(ctx.params.maxPlayers), replace: true },
      { key: 'VERSION', value: ctx.params.version || 'LATEST', replace: true },
      { key: 'ONLINE_MODE', value: ctx.params.onlineMode === false ? 'FALSE' : 'TRUE', replace: true },
      { key: 'OPS', value: names(ctx.params.ops), replace: true },
      { key: 'ALLOW_LIST', value: names(ctx.params.allowList), replace: true },
      { key: 'ALLOW_LIST_ON', value: String(names(ctx.params.allowList) !== ''), replace: true },
    ],
    message: `Players join from Minecraft (Java edition): **Multiplayer → Add Server**, and enter the server's public address and port.

The first start makes the world, which takes a minute or two. The world is kept on its volume across restarts and updates.`,
  }
}
