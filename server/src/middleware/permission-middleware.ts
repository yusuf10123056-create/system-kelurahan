import { Elysia } from "elysia";
import {
  hasPermission,
  type ModuleKey,
  type PermissionAction,
  type RoleCode,
} from "../application/permissions";
import { ResponseError } from "../error/response-error";
import { resolveAuthContext } from "./auth-middleware";

export function requirePermission(
  moduleKey: ModuleKey,
  action: PermissionAction
) {
  return new Elysia({ name: `perm-${moduleKey}-${action}` }).derive(
    { as: "scoped" },
    async ({ cookie, headers }) => {
      const ctx = await resolveAuthContext(cookie, headers);
      const allowed = hasPermission(
        ctx.role.kode as RoleCode,
        moduleKey,
        action
      );
      if (!allowed) {
        throw new ResponseError(
          403,
          "Anda tidak memiliki izin untuk mengakses fitur ini."
        );
      }
      return ctx;
    }
  );
}

export function requireRole(...allowedRoles: RoleCode[]) {
  return new Elysia({ name: `role-${allowedRoles.join("-")}` }).derive(
    { as: "scoped" },
    async ({ cookie, headers }) => {
      const ctx = await resolveAuthContext(cookie, headers);
      if (!allowedRoles.includes(ctx.role.kode as RoleCode)) {
        throw new ResponseError(
          403,
          "Peran Anda tidak berhak melakukan tindakan ini."
        );
      }
      return ctx;
    }
  );
}
