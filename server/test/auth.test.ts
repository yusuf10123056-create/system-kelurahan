import { afterAll, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { Elysia } from "elysia";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { requirePermission, requireRole } from "../src/middleware/permission-middleware";
import { sessions } from "../src/schema";
import { hashSessionToken } from "../src/middleware/auth-middleware";
import type { RoleCode } from "../src/application/permissions";
import type { WebResponse } from "../src/models/web-model";
import type { AuthUserResponse } from "../src/models/auth-model";
import { Utils } from "./utils";

process.env.NODE_ENV = "test";

const testApp = createApp()
  .use(
    new Elysia({ prefix: "/api/_test" })
      .use(requirePermission("kependudukan", "C"))
      .get("/kependudukan-create", ({ user }) => ({
        data: { ok: true, username: user.username },
      }))
  )
  .use(
    new Elysia({ prefix: "/api/_test-role" })
      .use(requireRole("SEKEL"))
      .get("/sekel-only", ({ user }) => ({
        data: { ok: true, role: user.role_kode },
      }))
  );

describe("Auth & Permission API", () => {
  beforeAll(async () => {
    await Utils.setupTestDb();
  });

  beforeEach(async () => {
    await Utils.clearSessions();
    await Utils.setUserActive("kasipem", true);
  });

  afterAll(async () => {
    await Utils.clearSessions();
  });

  it("berhasil login untuk semua 5 role dengan cookie httpOnly dan token ter-hash di DB", async () => {
    const accounts: Array<{ username: string; role: RoleCode; prefix: string }> = [
      { username: "lurah", role: "LURAH", prefix: "lurah" },
      { username: "sekel", role: "SEKEL", prefix: "sekel" },
      { username: "kasipem", role: "KASI_PEM", prefix: "kasipem" },
      { username: "kasiekbang", role: "KASI_EKBANG", prefix: "kasiekbang" },
      { username: "kasikesos", role: "KASI_KESOS", prefix: "kasikesos" },
    ];

    const db = await Utils.setupTestDb();

    for (const acc of accounts) {
      const res = await testApp.handle(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: acc.username,
            password: "lebakgede2026",
          }),
        })
      );

      expect(res.status).toBe(200);
      const setCookie = res.headers.get("set-cookie") ?? "";
      expect(setCookie).toContain("kelurahan_session=");
      expect(setCookie).toContain("HttpOnly");
      expect(setCookie).toContain("SameSite=Lax");

      const body = (await res.json()) as WebResponse<AuthUserResponse>;
      expect(body.data?.username).toBe(acc.username);
      expect(body.data?.role.kode).toBe(acc.role);
      expect(body.data?.role.prefix).toBe(acc.prefix);
      expect(body.data?.izin.beranda).toEqual(["R"]);
      expect((body.data as Record<string, unknown>)?.password_hash).toBeUndefined();

      // Pastikan token mentah tidak disimpan di tabel sessions
      const rawCookie = Utils.extractSessionCookie(res)!;
      const rawToken = rawCookie.replace("kelurahan_session=", "");
      const hashed = hashSessionToken(rawToken);
      const sessionInDb = await db.query.sessions.findFirst({
        where: eq(sessions.token_hash, hashed),
      });
      expect(sessionInDb).toBeDefined();
      expect(sessionInDb?.token_hash).not.toBe(rawToken);
    }
  });

  it("login mendukung username tanpa membedakan huruf besar/kecil", async () => {
    const res = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "  SEKEl ",
          password: "lebakgede2026",
        }),
      })
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as WebResponse<AuthUserResponse>;
    expect(body.data?.role.kode).toBe("SEKEL");
  });

  it("menolak login dengan validasi kosong (400), password salah (401), dan user tidak ada (401)", async () => {
    const emptyRes = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "", password: "" }),
      })
    );
    expect(emptyRes.status).toBe(400);
    const emptyBody = (await emptyRes.json()) as WebResponse;
    expect(emptyBody.success).toBe(false);
    expect(emptyBody.data).toBeNull();
    expect(emptyBody.meta).toBeNull();
    expect(emptyBody.message.length).toBeGreaterThan(0);

    const wrongPw = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "sekel", password: "salah" }),
      })
    );
    expect(wrongPw.status).toBe(401);

    const unknownUser = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "tidakada", password: "lebakgede2026" }),
      })
    );
    expect(unknownUser.status).toBe(401);
  });

  it("menolak login bila akun dinonaktifkan (403)", async () => {
    await Utils.setUserActive("kasipem", false);
    const res = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "kasipem", password: "lebakgede2026" }),
      })
    );
    expect(res.status).toBe(403);
    const body = (await res.json()) as WebResponse;
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(body.meta).toBeNull();
    expect(body.message).toContain("dinonaktifkan");
  });

  it("GET /api/auth/me mengembalikan profil + izin saat sesi valid dan menolak tanpa/salah cookie (401)", async () => {
    const noCookie = await testApp.handle(
      new Request("http://localhost/api/auth/me")
    );
    expect(noCookie.status).toBe(401);

    const fakeCookie = await testApp.handle(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: "kelurahan_session=token_palsu" },
      })
    );
    expect(fakeCookie.status).toBe(401);

    const loginRes = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "kasipem", password: "lebakgede2026" }),
      })
    );
    const cookieHeader = Utils.extractSessionCookie(loginRes)!;

    const meRes = await testApp.handle(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieHeader },
      })
    );
    expect(meRes.status).toBe(200);
    const meBody = (await meRes.json()) as WebResponse<AuthUserResponse>;
    expect(meBody.data?.role.kode).toBe("KASI_PEM");
    expect(meBody.data?.izin.kependudukan).toEqual(["C", "R", "U", "D"]);
  });

  it("menolak sesi yang sudah kedaluwarsa (401)", async () => {
    const loginRes = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "lurah", password: "lebakgede2026" }),
      })
    );
    const cookieHeader = Utils.extractSessionCookie(loginRes)!;
    const rawToken = cookieHeader.replace("kelurahan_session=", "");
    const db = await Utils.setupTestDb();
    await db
      .update(sessions)
      .set({ expires_at: new Date(Date.now() - 60_000).toISOString() })
      .where(eq(sessions.token_hash, hashSessionToken(rawToken)));

    const meRes = await testApp.handle(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieHeader },
      })
    );
    expect(meRes.status).toBe(401);
  });

  it("POST /api/auth/logout menghapus sesi sehingga /api/auth/me berikutnya ditolak (401)", async () => {
    const loginRes = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "sekel", password: "lebakgede2026" }),
      })
    );
    const cookieHeader = Utils.extractSessionCookie(loginRes)!;

    const logoutRes = await testApp.handle(
      new Request("http://localhost/api/auth/logout", {
        method: "POST",
        headers: { Cookie: cookieHeader },
      })
    );
    expect(logoutRes.status).toBe(200);
    const logoutBody = (await logoutRes.json()) as WebResponse<string>;
    expect(logoutBody.data).toBe("OK");

    const meAfterLogout = await testApp.handle(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieHeader },
      })
    );
    expect(meAfterLogout.status).toBe(401);
  });

  it("permission middleware membatasi akses modul dan role (403 vs 200)", async () => {
    const loginPem = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "kasipem", password: "lebakgede2026" }),
      })
    );
    const cookiePem = Utils.extractSessionCookie(loginPem)!;

    const loginLurah = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "lurah", password: "lebakgede2026" }),
      })
    );
    const cookieLurah = Utils.extractSessionCookie(loginLurah)!;

    // KASI_PEM boleh C kependudukan
    const pemCreate = await testApp.handle(
      new Request("http://localhost/api/_test/kependudukan-create", {
        headers: { Cookie: cookiePem },
      })
    );
    expect(pemCreate.status).toBe(200);

    // LURAH tidak boleh C kependudukan -> 403
    const lurahCreate = await testApp.handle(
      new Request("http://localhost/api/_test/kependudukan-create", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(lurahCreate.status).toBe(403);

    // KASI_PEM bukan SEKEL -> 403
    const pemSekelOnly = await testApp.handle(
      new Request("http://localhost/api/_test-role/sekel-only", {
        headers: { Cookie: cookiePem },
      })
    );
    expect(pemSekelOnly.status).toBe(403);
  });
});
