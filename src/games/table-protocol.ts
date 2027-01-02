import { z } from 'zod'

import { LEVELS } from '#/bots/levels'
import { t } from '#/lib/language'

import { TABLE_GAMES } from './catalog'

export const NAME_LENGTH = 16
/** Without letters and digits that look alike on a phone. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ'
export const CODE_LENGTH = 5
export const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`))

export const createCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint32Array(CODE_LENGTH)),
    (value) => CODE_ALPHABET[value % CODE_ALPHABET.length],
  ).join('')

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('join'),
    token: z.uuid(),
    name: z.string().trim().min(1).max(NAME_LENGTH),
  }),
  z.object({ type: z.literal('leave') }),
  /** Chooses the game and its options in the lobby. */
  z.object({
    type: z.literal('setup'),
    game: z.enum(TABLE_GAMES),
    options: z.record(z.string(), z.unknown()),
  }),
  /** How many computer players sit at the table, and how well they play. */
  z.object({
    type: z.literal('computers'),
    count: z.int().min(0).max(3),
    level: z.enum(LEVELS),
  }),
  z.object({ type: z.literal('start') }),
  /** Ends the running game and brings everyone back to the lobby. */
  z.object({
    type: z.literal('finish'),
    /** Sent from the result of a game, so it never ends the next one. */
    after: z.boolean(),
  }),
  z.object({ type: z.literal('signal'), signal: z.enum(['ready', 'pass']) }),
  /** `rev` is the state the player saw, so a double tap never plays two moves. */
  z.object({ type: z.literal('move'), rev: z.int(), action: z.unknown() }),
])
export type ClientMessage = z.infer<typeof clientMessageSchema>

export const tableStateSchema = z.object({
  type: z.literal('state'),
  rev: z.int(),
  /** Milliseconds until the phones show this. The moves of computers come early, and all show them together. */
  wait: z.number().default(0),
  me: z.int(),
  seats: z.array(z.object({ name: z.string(), online: z.boolean(), computer: z.boolean() })),
  level: z.enum(LEVELS),
  gameId: z.enum(TABLE_GAMES),
  options: z.record(z.string(), z.unknown()),
  /** What this seat may see. Each board reads it with the schema of its game. */
  game: z.unknown(),
  /** What this seat can do now. */
  moves: z.array(z.unknown()),
})
export type TableState = z.infer<typeof tableStateSchema>

/** What a computer player says. */
const saidSchema = z.object({ seat: z.int(), text: z.string() })
export type Said = z.infer<typeof saidSchema>

export const serverMessageSchema = z.discriminatedUnion('type', [
  tableStateSchema,
  /** The move was refused. The table goes on. */
  z.object({ type: z.literal('refused'), reason: z.string() }),
  /** Computer players say something, the same for everybody. */
  z.object({
    type: z.literal('said'),
    said: z.array(saidSchema),
    /** Milliseconds until everybody hears it. */
    wait: z.number().default(0),
  }),
  /** The table plays a game that this phone has to enter a password for first. */
  z.object({ type: z.literal('locked'), gameId: z.enum(TABLE_GAMES) }),
  /** This phone cannot sit here. The client stops reconnecting. */
  z.object({ type: z.literal('closed'), reason: z.string() }),
])
/** For when the free share of the day is used up. Everything without a shared table still works. */
export const noTablesToday = () =>
  t(
    'All shared tables are taken for today. Come back tomorrow, or play with the computer now.',
    'Alle gemeinsamen Tische sind für heute vergeben. Komm morgen wieder, oder spiel jetzt mit dem Computer.',
  )
export type ServerMessage = z.infer<typeof serverMessageSchema>
