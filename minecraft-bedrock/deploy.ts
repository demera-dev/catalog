// What installing this template sets: compose.yaml's ${KEY}s from the answers.
type Ctx = { params: { serverName?: string; mode: string; difficulty: string; maxPlayers: number; eula: boolean } }

export default function deploy(ctx: Ctx) {
  // Minecraft won't start without it, so it is asked for and checked here, before anything is made.
  if (ctx.params.eula !== true) throw new Error('accept the Minecraft EULA to run a server')
  return {
    env: [
      { key: 'EULA', value: 'TRUE', replace: true },
      { key: 'SERVER_NAME', value: ctx.params.serverName?.trim() || 'A Minecraft server', replace: true },
      { key: 'GAMEMODE', value: ctx.params.mode, replace: true },
      { key: 'DIFFICULTY', value: ctx.params.difficulty, replace: true },
      { key: 'MAX_PLAYERS', value: String(ctx.params.maxPlayers), replace: true },
    ],
    message: `Players join from Minecraft (Bedrock edition): **Play → Servers → Add Server**, and enter the server's public address and port.

The first start makes the world, which takes a minute. The world is kept on its volume across restarts and updates.`,
  }
}
