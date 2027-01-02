import { DurableObject } from 'cloudflare:workers'

/**
 * A profile from before the vault was a cookie. Nothing is written here any more, and each one clears
 * itself away 400 days after its last change. Then this class can go.
 */
export class Vault extends DurableObject<Env> {
  read(): string | null {
    return this.ctx.storage.kv.get<string>('profile') ?? null
  }

  override async alarm() {
    await this.ctx.storage.deleteAll()
  }
}
