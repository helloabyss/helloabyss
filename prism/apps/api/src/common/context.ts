import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Permission, Role } from "./permissions";

export interface RequestContext {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  roles: Role[];
  permissions: Permission[];
}

export const Ctx = createParamDecorator((_: unknown, host: ExecutionContext): RequestContext => {
  return host.switchToHttp().getRequest().ctx;
});
