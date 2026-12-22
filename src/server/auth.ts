/** Password hashing and opaque tokens (Node's crypto only, no native dependency). */
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// OWASP-recommended scrypt settings (32 MB, three passes).
const COST = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 32;

const derive = (password: string, salt: Buffer, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, { ...options, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );

/** "scrypt$N$r$p$salt$key": the settings travel with the hash, so they can be raised later. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return ["scrypt", COST.N, COST.r, COST.p, salt.toString("hex"), key.toString("hex")].join("$");
}

let decoy: Promise<string> | undefined;

/**
 * Checks a password. With no stored hash it does the same work against a decoy, so response
 * time doesn't reveal whether an account exists.
 */
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const hash = stored ?? (await (decoy ??= hashPassword(randomBytes(16).toString("hex"))));
  const [, N, r, p, salt, key] = hash.split("$");
  const expected = Buffer.from(key!, "hex");
  const actual = await derive(password, Buffer.from(salt!, "hex"), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return timingSafeEqual(actual, expected) && stored !== null;
}

export const createToken = () => randomBytes(32).toString("base64url");

/** Tokens are stored hashed: a leaked database can't be used to impersonate anyone. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
