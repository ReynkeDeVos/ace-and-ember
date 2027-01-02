/**
 * Who runs this site. It comes from `.env.production.local` when the site is built, because an address
 * does not belong into a public repository. `.env.example` shows how. Null where nobody filled it in.
 */
const {
  VITE_IMPRINT_NAME: name,
  VITE_IMPRINT_ADDRESS: address,
  VITE_IMPRINT_EMAIL: email,
} = import.meta.env as Record<string, string | undefined>

export const IMPRINT = name && address && email ? { name, lines: address.split('|'), email } : null
