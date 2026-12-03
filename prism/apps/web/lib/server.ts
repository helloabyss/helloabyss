/** Server-only helpers. The JWT lives in an httpOnly cookie and never reaches client JS. */
export const COOKIE = "prism_token";
export const API_URL = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
