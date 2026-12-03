import { CanActivate, ExecutionContext, Inject, Injectable, SetMetadata, UnauthorizedException, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { jwtVerify, SignJWT } from "jose";
import { permissionsFor, type Permission, type Role } from "./permissions";
import { CONFIG, type AppConfig } from "./tokens";

export const PUBLIC = "prism:public";
export const PERMS = "prism:perms";
/** Marks a route as not requiring authentication. */
export const Public = () => SetMetadata(PUBLIC, true);
/** Requires ALL listed permissions. */
export const Can = (...perms: Permission[]) => SetMetadata(PERMS, perms);

export interface TokenClaims {
  sub: string;
  tid: string;
  tslug: string;
  roles: Role[];
}

export async function signToken(config: AppConfig, c: TokenClaims): Promise<string> {
  return new SignJWT({ tid: c.tid, tslug: c.tslug, roles: c.roles })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(c.sub)
    .setIssuedAt()
    .setExpirationTime("12h")
    .setIssuer("prism")
    .sign(new TextEncoder().encode(config.jwtSecret));
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(Reflector) private reflector: Reflector, @Inject(CONFIG) private config: AppConfig) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true;
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new UnauthorizedException("missing bearer token");
    try {
      const { payload } = await jwtVerify(header.slice(7), new TextEncoder().encode(this.config.jwtSecret), { issuer: "prism" });
      const roles = (payload.roles as Role[]) ?? [];
      req.ctx = { userId: payload.sub!, tenantId: payload.tid as string, tenantSlug: payload.tslug as string, roles, permissions: permissionsFor(roles) };
    } catch {
      throw new UnauthorizedException("invalid or expired token");
    }
    const needed = this.reflector.getAllAndOverride<Permission[]>(PERMS, targets) ?? [];
    const missing = needed.filter((p) => !req.ctx.permissions.includes(p));
    if (missing.length) throw new ForbiddenException(`missing permission: ${missing.join(", ")}`);
    return true;
  }
}
