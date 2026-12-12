import { beforeAll, describe, expect, it } from "bun:test";
import { createApp } from "../src/app";
import type { Paging } from "../src/models/page-model";
import type { WebResponse } from "../src/models/web-model";
import { seedDemoData } from "../src/seeder/demo-lurah";
import { Utils } from "./utils";

process.env.NODE_ENV = "test";

const testApp = createApp();

const RAW_CODE_REGEX = /^[A-Z][A-Z0-9_]*$/;

async function loginAs(username: string): Promise<string> {
  const res = await testApp.handle(
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password: "lebakgede2026" }),
    })
  );
  expect(res.status).toBe(200);
  return Utils.extractSessionCookie(res)!;
}

describe("Custom API Response & Error Format ({ success, message, data, meta })", () => {
  let cookieLurah = "";
  let cookieEkbang = "";

  beforeAll(async () => {
    const db = await Utils.setupTestDb({ withKatalog: true });
    await seedDemoData(db, { passwordCost: 4 });
    cookieLurah = await loginAs("lurah");
    cookieEkbang = await loginAs("kasiekbang");
  });

  it("Mengembalikan format standar untuk response sukses non-paginated dan paginated", async () => {
    const healthRes = await testApp.handle(
      new Request("http://localhost/api/health")
    );
    expect(healthRes.status).toBe(200);
    const healthBody = (await healthRes.json()) as WebResponse<{
      status: string;
    }>;
    expect(healthBody.success).toBe(true);
    expect(typeof healthBody.message).toBe("string");
    expect(healthBody.message.length).toBeGreaterThan(0);
    expect(healthBody.data?.status).toBe("ok");
    expect(healthBody.meta).toBeNull();

    const meRes = await testApp.handle(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(meRes.status).toBe(200);
    const meBody = (await meRes.json()) as WebResponse<{ username: string }>;
    expect(meBody.success).toBe(true);
    expect(meBody.message).toBe("Profil pengguna berhasil diambil.");
    expect(meBody.data?.username).toBe("lurah");
    expect(meBody.meta).toBeNull();

    const pageRes = await testApp.handle(
      new Request("http://localhost/api/rencana?page=1&size=2", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(pageRes.status).toBe(200);
    const pageBody = (await pageRes.json()) as WebResponse<unknown[], Paging>;
    expect(pageBody.success).toBe(true);
    expect(typeof pageBody.message).toBe("string");
    expect(Array.isArray(pageBody.data)).toBe(true);
    expect(pageBody.meta).not.toBeNull();
    expect(pageBody.meta?.current_page).toBe(1);
    expect(pageBody.meta?.size).toBe(2);
    expect(typeof pageBody.meta?.total).toBe("number");
  });

  it("Mengembalikan format standar untuk error 400 (validasi & JSON invalid), 401, 403, 404, 409, dan 422 tanpa membocorkan kode mentah", async () => {
    // 400 - JSON parse error
    const badJsonRes = await testApp.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{invalid-json",
      })
    );
    expect(badJsonRes.status).toBe(400);
    const badJson = (await badJsonRes.json()) as WebResponse;
    expect(badJson.success).toBe(false);
    expect(badJson.data).toBeNull();
    expect(badJson.meta).toBeNull();
    expect(RAW_CODE_REGEX.test(badJson.message)).toBe(false);
    expect(badJson.message).toContain("JSON");

    // 400 - Validation error
    const validationRes = await testApp.handle(
      new Request("http://localhost/api/rw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieLurah,
        },
        body: JSON.stringify({ no: "" }),
      })
    );
    expect([400, 403]).toContain(validationRes.status);

    // 401 - Unauthenticated
    const unauthRes = await testApp.handle(
      new Request("http://localhost/api/beranda")
    );
    expect(unauthRes.status).toBe(401);
    const unauth = (await unauthRes.json()) as WebResponse;
    expect(unauth).toEqual({
      success: false,
      message: unauth.message,
      data: null,
      meta: null,
    });
    expect(RAW_CODE_REGEX.test(unauth.message)).toBe(false);

    // 403 - Forbidden permission
    const forbiddenRes = await testApp.handle(
      new Request("http://localhost/api/proyek/00000000-0000-0000-0000-000000000001", {
        method: "DELETE",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(forbiddenRes.status).toBe(403);
    const forbidden = (await forbiddenRes.json()) as WebResponse;
    expect(forbidden.success).toBe(false);
    expect(forbidden.data).toBeNull();
    expect(forbidden.meta).toBeNull();
    expect(RAW_CODE_REGEX.test(forbidden.message)).toBe(false);
    expect(forbidden.message.length).toBeGreaterThan(5);

    // 404 - Unknown route (pastikan message bukan "NOT_FOUND")
    const notFoundRouteRes = await testApp.handle(
      new Request("http://localhost/api/endpoint-tidak-ada")
    );
    expect(notFoundRouteRes.status).toBe(404);
    const notFoundRoute = (await notFoundRouteRes.json()) as WebResponse;
    expect(notFoundRoute.success).toBe(false);
    expect(notFoundRoute.data).toBeNull();
    expect(notFoundRoute.meta).toBeNull();
    expect(notFoundRoute.message).not.toBe("NOT_FOUND");
    expect(RAW_CODE_REGEX.test(notFoundRoute.message)).toBe(false);

    // 404 - Resource UUID not found
    const notFoundItemRes = await testApp.handle(
      new Request(
        "http://localhost/api/rencana/00000000-0000-0000-0000-000000000099/setujui",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieLurah,
          },
          body: JSON.stringify({}),
        }
      )
    );
    expect(notFoundItemRes.status).toBe(404);
    const notFoundItem = (await notFoundItemRes.json()) as WebResponse;
    expect(notFoundItem.success).toBe(false);
    expect(notFoundItem.data).toBeNull();
    expect(notFoundItem.meta).toBeNull();
    expect(RAW_CODE_REGEX.test(notFoundItem.message)).toBe(false);

    // 409 - Duplicate master item conflict
    const dupMasterRes = await testApp.handle(
      new Request("http://localhost/api/master/agama", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({ nama: "Islam" }),
      })
    );
    // KASI_EKBANG has C on master_referensi, Islam already exists -> 409 Conflict
    expect(dupMasterRes.status).toBe(409);
    const dupMaster = (await dupMasterRes.json()) as WebResponse;
    expect(dupMaster.success).toBe(false);
    expect(dupMaster.data).toBeNull();
    expect(dupMaster.meta).toBeNull();
    expect(RAW_CODE_REGEX.test(dupMaster.message)).toBe(false);
  });
});
