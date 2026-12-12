import { eq } from "drizzle-orm";
import { Elysia } from "elysia";
import { db } from "../application/database";
import { getPermissionsForRole, type RoleCode } from "../application/permissions";
import { ResponseError } from "../error/response-error";
import { sessions } from "../schema";

export const SESSION_COOKIE_NAME = "kelurahan_session";

export function hashSessionToken(rawToken: string): string {
  return new Bun.CryptoHasher("sha256").update(rawToken).digest("hex");
}

function extractSessionToken(
  cookieObj: Record<string, { value?: unknown } | undefined>,
  cookieHeader?: string
): string | null {
  const fromElysia = cookieObj[SESSION_COOKIE_NAME]?.value;
  if (typeof fromElysia === "string" && fromElysia.trim().length > 0) {
    return fromElysia.trim();
  }
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === SESSION_COOKIE_NAME) {
      const val = rest.join("=").trim();
      return val ? decodeURIComponent(val) : null;
    }
  }
  return null;
}

export async function resolveAuthContext(
  cookie: unknown,
  headers: Record<string, string | undefined>
) {
  const rawToken = extractSessionToken(
    cookie as Record<string, { value?: unknown } | undefined>,
    headers["cookie"]
  );

  if (!rawToken) {
    throw new ResponseError(
      401,
      "Sesi tidak ditemukan. Silakan masuk terlebih dahulu."
    );
  }

  const tokenHash = hashSessionToken(rawToken);
  const sessionRow = await db.query.sessions.findFirst({
    where: eq(sessions.token_hash, tokenHash),
    with: {
      user: {
        with: {
          role: true,
        },
      },
    },
  });

  if (!sessionRow) {
    throw new ResponseError(401, "Sesi tidak valid. Silakan masuk kembali.");
  }

  if (new Date(sessionRow.expires_at).getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, sessionRow.id));
    throw new ResponseError(
      401,
      "Sesi Anda telah berakhir. Silakan masuk kembali."
    );
  }

  const user = sessionRow.user;
  if (!user || !user.role) {
    throw new ResponseError(401, "Akun sesi tidak valid.");
  }

  if (!user.aktif) {
    throw new ResponseError(403, "Akun Anda sedang dinonaktifkan.");
  }

  const roleKode = user.role.kode as RoleCode;
  return {
    user,
    role: user.role,
    session: sessionRow,
    permissions: getPermissionsForRole(roleKode),
  };
}

export const authMiddleware = new Elysia({ name: "auth-middleware" }).derive(
  { as: "scoped" },
  async ({ cookie, headers }) => resolveAuthContext(cookie, headers)
);
