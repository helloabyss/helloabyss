export const DB = Symbol("DB");
export const OWNER_DB = Symbol("OWNER_DB");
export const CONFIG = Symbol("CONFIG");

export interface AppConfig {
  jwtSecret: string;
  webOrigin: string;
  apiPublicUrl: string;
  aiProvider: string;
  oidc?: { issuer: string; clientId: string; clientSecret: string; redirectUri: string };
}

export function loadConfig(): AppConfig {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is required in production");
  return {
    jwtSecret: secret ?? "dev-only-secret-change-me",
    webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    apiPublicUrl: process.env.API_PUBLIC_URL ?? `http://localhost:${process.env.API_PORT ?? 4000}`,
    aiProvider: process.env.PRISM_AI_PROVIDER ?? "auto",
    oidc: process.env.OIDC_ISSUER
      ? {
          issuer: process.env.OIDC_ISSUER,
          clientId: process.env.OIDC_CLIENT_ID ?? "",
          clientSecret: process.env.OIDC_CLIENT_SECRET ?? "",
          redirectUri: process.env.OIDC_REDIRECT_URI ?? "",
        }
      : undefined,
  };
}
