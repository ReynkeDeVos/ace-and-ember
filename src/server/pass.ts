/** What a browser keeps instead of the password. Capitals and spaces do not matter on a phone. */
export async function passOf(password: string): Promise<string> {
  const plain = password.toLowerCase().replaceAll(/\s/g, '')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain))
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
