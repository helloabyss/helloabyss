/**
 * Role → permission matrix. The API enforces it; the web app reads the same
 * list from GET /meta to decide what to show. Single source of truth.
 */
export const ROLES = ["super_admin", "tenant_admin", "designer", "sme", "manager", "learner", "executive"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "contract:view", "contract:edit", "diagnosis:run", "contract:propose",
  "genome:view", "genome:edit", "genome:request_merge",
  "pathway:view", "pathway:generate", "asset:edit", "asset:request_review",
  "approval:view", "approval:decide_contract", "approval:decide_merge", "approval:decide_asset",
  "publication:create", "publication:view",
  "player:use",
  "analytics:view",
  "audit:view", "ai_runs:view", "user:manage", "settings:manage", "gdpr:manage",
  "tenant:create",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const DESIGNER: Permission[] = [
  "contract:view", "contract:edit", "diagnosis:run", "contract:propose",
  "genome:view", "genome:edit", "genome:request_merge", "approval:decide_merge",
  "pathway:view", "pathway:generate", "asset:edit", "asset:request_review",
  "approval:view", "publication:create", "publication:view", "analytics:view", "ai_runs:view", "player:use",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [...PERMISSIONS],
  tenant_admin: PERMISSIONS.filter((p) => p !== "tenant:create"),
  designer: DESIGNER,
  sme: ["contract:view", "genome:view", "pathway:view", "approval:view", "approval:decide_asset", "player:use"],
  manager: ["contract:view", "pathway:view", "analytics:view", "player:use"],
  learner: ["player:use"],
  executive: ["contract:view", "genome:view", "pathway:view", "approval:view", "approval:decide_contract", "analytics:view", "publication:view"],
};

export function permissionsFor(roles: Role[]): Permission[] {
  return [...new Set(roles.flatMap((r) => ROLE_PERMISSIONS[r] ?? []))].sort();
}
