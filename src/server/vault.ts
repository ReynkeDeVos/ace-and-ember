import { DurableObject } from 'cloudflare:workers'

const KEEP_FOR = 400 * 24 * 60 * 60 * 1000

/** The copy of one player's profile. The browser checks its content when it reads it back. */
export class Vault extends DurableObject<Env> {
  read(): string | null {
    return this.ctx.storage.kv.get<string>('profile') ?? null
  }

  async write(profile: string) {
    this.ctx.storage.kv.put('profile', profile)
    await this.ctx.storage.setAlarm(Date.now() + KEEP_FOR)
  }

  override async alarm() {
    await this.ctx.storage.deleteAll()
  }
}
