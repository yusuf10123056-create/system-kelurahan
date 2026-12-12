import { Elysia } from "elysia";
import {
  authMiddleware,
  SESSION_COOKIE_NAME,
} from "../middleware/auth-middleware";
import { LoginRequest } from "../models/auth-model";
import { AuthService } from "../services/auth-service";
import { okResponse } from "../utils/api-response";

export const authController = new Elysia({ prefix: "/api/auth" })
  .post(
    "/login",
    async ({ body, headers, cookie }) => {
      const result = await AuthService.login(body, {
        userAgent: headers["user-agent"],
        ipAddress: headers["x-forwarded-for"] ?? undefined,
      });

      const isSecure = Bun.env.COOKIE_SECURE === "true";
      const maxAgeSeconds = Math.floor(
        (result.expiresAt.getTime() - Date.now()) / 1000
      );

      cookie[SESSION_COOKIE_NAME]?.set({
        value: result.rawToken,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isSecure,
        maxAge: maxAgeSeconds,
      });

      return okResponse(result.user, "Login berhasil.");
    },
    { body: LoginRequest }
  )
  .use(authMiddleware)
  .post("/logout", async ({ session, user, cookie }) => {
    const result = await AuthService.logout(session.id, user);
    cookie[SESSION_COOKIE_NAME]?.set({
      value: "",
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: Bun.env.COOKIE_SECURE === "true",
      maxAge: 0,
    });
    return okResponse(result, "Logout berhasil.");
  })
  .get("/me", ({ user, role }) => {
    return okResponse(
      AuthService.me(user, role),
      "Profil pengguna berhasil diambil."
    );
  });
