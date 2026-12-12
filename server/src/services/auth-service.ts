import { eq, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "../application/database";
import { getPermissionsForRole, type RoleCode } from "../application/permissions";
import { ResponseError } from "../error/response-error";
import { hashSessionToken } from "../middleware/auth-middleware";
import {
  toAuthUserResponse,
  type AuthUserResponse,
  type LoginRequest,
} from "../models/auth-model";
import { auditLog, roles, sessions, users } from "../schema";

type UserRow = typeof users.$inferSelect;
type RoleRow = typeof roles.$inferSelect;

export class AuthService {
  static getSessionTtlHours(): number {
    const raw = Number(Bun.env.SESSION_TTL_HOURS ?? "12");
    return Number.isFinite(raw) && raw > 0 ? raw : 12;
  }

  static async login(
    data: LoginRequest,
    meta?: { userAgent?: string; ipAddress?: string }
  ): Promise<{ user: AuthUserResponse; rawToken: string; expiresAt: Date }> {
    const rawUsername = data.username.trim().toLowerCase();
    const normalizedUsername = rawUsername === "seklur" ? "sekel" : rawUsername;
    const user = await db.query.users.findFirst({
      where: sql`lower(${users.username}) = ${normalizedUsername}`,
      with: { role: true },
    });

    if (!user || !user.role) {
      throw new ResponseError(401, "Username atau kata sandi salah.");
    }

    if (!user.aktif) {
      throw new ResponseError(403, "Akun Anda sedang dinonaktifkan.");
    }

    const validPassword = await Bun.password.verify(
      data.password,
      user.password_hash
    );
    if (!validPassword) {
      throw new ResponseError(401, "Username atau kata sandi salah.");
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashSessionToken(rawToken);
    const ttlHours = AuthService.getSessionTtlHours();
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    await db.transaction(async (tx) => {
      await tx.insert(sessions).values({
        user_id: user.id,
        token_hash: tokenHash,
        user_agent: meta?.userAgent ?? null,
        ip_address: meta?.ipAddress ?? null,
        expires_at: expiresAt.toISOString(),
      });

      await tx.insert(auditLog).values({
        user_id: user.id,
        pengguna: user.nama_lengkap,
        role_kode: user.role_kode,
        aksi: "LOGIN",
        entitas: "auth",
        entitas_id: user.id,
        keterangan: `Login berhasil (${user.username})`,
      });
    });

    const izin = getPermissionsForRole(user.role.kode as RoleCode);
    return {
      user: toAuthUserResponse(user, user.role, izin),
      rawToken,
      expiresAt,
    };
  }

  static async logout(
    sessionId: string,
    user: UserRow
  ): Promise<string> {
    await db.transaction(async (tx) => {
      await tx.delete(sessions).where(eq(sessions.id, sessionId));
      await tx.insert(auditLog).values({
        user_id: user.id,
        pengguna: user.nama_lengkap,
        role_kode: user.role_kode,
        aksi: "LOGOUT",
        entitas: "auth",
        entitas_id: user.id,
        keterangan: `Logout berhasil (${user.username})`,
      });
    });
    return "OK";
  }

  static me(user: UserRow, role: RoleRow): AuthUserResponse {
    const izin = getPermissionsForRole(role.kode as RoleCode);
    return toAuthUserResponse(user, role, izin);
  }
}
