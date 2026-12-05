/**
 * Password hashing for the simulated accounts, so the demo never stores a plain-text
 * password, even in localStorage. A real backend would hash server-side with a slow,
 * memory-hard KDF (Argon2id / bcrypt); SHA-256 is only acceptable because this data
 * never leaves the visitor's own browser.
 */
export type PasswordHash = { salt: string; hash: string };

const toHex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");

export async function hashPassword(
  password: string,
  salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer),
): Promise<PasswordHash> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  return { salt, hash: toHex(await crypto.subtle.digest("SHA-256", data)) };
}

export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  const { hash } = await hashPassword(password, stored.salt);
  return hash === stored.hash;
}
