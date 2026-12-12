import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { administrasiController } from "./controllers/administrasi-controller";
import { agregatController } from "./controllers/agregat-controller";
import { auditLogController } from "./controllers/audit-log-controller";
import { authController } from "./controllers/auth-controller";
import { berandaController } from "./controllers/beranda-controller";
import { kependudukanController } from "./controllers/kependudukan-controller";
import { laporanKasiController } from "./controllers/laporan-kasi-controller";
import { masterController } from "./controllers/master-controller";
import { pengurusController } from "./controllers/pengurus-controller";
import { potensiController } from "./controllers/potensi-controller";
import { rencanaController } from "./controllers/rencana-controller";
import { suratKeluarController } from "./controllers/surat-keluar-controller";
import { suratMasukController } from "./controllers/surat-masuk-controller";
import { wilayahController } from "./controllers/wilayah-controller";
import { translateDbError } from "./error/db-error";
import { ResponseError } from "./error/response-error";
import {
  buildDefaultSuccessMessage,
  errorResponse,
  extractMetaFromPayload,
  extractValidationMessage,
  getDefaultErrorMessage,
  isApiEnvelope,
  okResponse,
  sanitizeErrorMessage,
} from "./utils/api-response";
import { serverLogger } from "./utils/logger";

function resolveErrorStatus(err: unknown): number {
  if (err && typeof err === "object" && "status" in err) {
    const candidate = (err as { status?: unknown }).status;
    if (typeof candidate === "number" && candidate >= 400 && candidate <= 599) {
      return candidate;
    }
  }
  return 500;
}

export function createApp() {
  const corsOrigin = Bun.env.CORS_ORIGIN ?? "http://localhost:3000";
  const requestStartTimes = new WeakMap<Request, number>();
  const loggedRequests = new WeakSet<Request>();

  const getDurationMs = (request: Request): number => {
    const startedAt = requestStartTimes.get(request);
    return startedAt !== undefined ? performance.now() - startedAt : 0;
  };

  return new Elysia()
    .use(
      cors({
        origin: corsOrigin.split(",").map((s) => s.trim()),
        credentials: true,
      })
    )
    .onRequest(({ request }) => {
      requestStartTimes.set(request, performance.now());
    })
    .onError({ as: "global" }, ({ request, code, error, set }) => {
      const logAndReturn = (
        statusCode: number,
        message: string,
        rawError?: unknown
      ) => {
        set.status = statusCode;
        loggedRequests.add(request);
        serverLogger.http({
          method: request.method,
          url: request.url,
          status: statusCode,
          durationMs: getDurationMs(request),
          message,
          error: statusCode >= 500 ? rawError : undefined,
        });
        return errorResponse(message);
      };

      if (error instanceof ResponseError) {
        return logAndReturn(
          error.status,
          sanitizeErrorMessage(error.status, error.message)
        );
      }

      if (code === "VALIDATION") {
        const raw =
          error instanceof Error
            ? error.message
            : typeof (error as { message?: unknown })?.message === "string"
              ? (error as { message: string }).message
              : "";
        return logAndReturn(400, extractValidationMessage(raw));
      }

      if (code === "PARSE") {
        return logAndReturn(
          400,
          "Format body permintaan (JSON) tidak valid."
        );
      }

      if (code === "INVALID_COOKIE_SIGNATURE") {
        return logAndReturn(
          401,
          "Tanda tangan sesi tidak valid. Silakan masuk kembali."
        );
      }

      if (code === "INVALID_FILE_TYPE") {
        return logAndReturn(
          415,
          "Format atau tipe berkas tidak didukung."
        );
      }

      if (code === "NOT_FOUND") {
        return logAndReturn(
          404,
          "Endpoint atau sumber daya yang diminta tidak ditemukan."
        );
      }

      const dbErr = translateDbError(error);
      if (dbErr) {
        return logAndReturn(
          dbErr.status,
          sanitizeErrorMessage(dbErr.status, dbErr.message)
        );
      }

      const statusCode = resolveErrorStatus(error);
      return logAndReturn(
        statusCode,
        getDefaultErrorMessage(statusCode),
        error
      );
    })
    .onAfterHandle({ as: "global" }, ({ request, responseValue, set }) => {
      if (responseValue instanceof Response || isApiEnvelope(responseValue)) {
        return responseValue;
      }

      const status = typeof set.status === "number" ? set.status : 200;
      const pathname = new URL(request.url).pathname;
      const defaultMessage = buildDefaultSuccessMessage(
        request.method,
        pathname,
        status
      );

      if (
        responseValue &&
        typeof responseValue === "object" &&
        !Array.isArray(responseValue) &&
        "data" in responseValue
      ) {
        const record = responseValue as Record<string, unknown>;
        const message =
          typeof record.message === "string" && record.message.trim()
            ? record.message.trim()
            : defaultMessage;
        return okResponse(
          record.data ?? null,
          message,
          extractMetaFromPayload(record)
        );
      }

      return okResponse(responseValue ?? null, defaultMessage, null);
    })
    .onAfterResponse({ as: "global" }, ({ request, set, responseValue }) => {
      if (loggedRequests.has(request)) return;
      loggedRequests.add(request);

      const status = typeof set.status === "number" ? set.status : 200;
      const message =
        status >= 400 && isApiEnvelope(responseValue)
          ? responseValue.message
          : undefined;

      serverLogger.http({
        method: request.method,
        url: request.url,
        status,
        durationMs: getDurationMs(request),
        message,
      });
    })
    .get("/api/health", () =>
      okResponse(
        {
          status: "ok",
          service: "kelurahan-server",
          timestamp: new Date().toISOString(),
        },
        "Layanan server berjalan normal."
      )
    )
    .use(authController)
    .use(wilayahController)
    .use(masterController)
    .use(kependudukanController)
    .use(administrasiController)
    .use(pengurusController)
    .use(berandaController)
    .use(rencanaController)
    .use(suratMasukController)
    .use(suratKeluarController)
    .use(laporanKasiController)
    .use(potensiController)
    .use(agregatController)
    .use(auditLogController);
}

export const app = createApp();
export default app;
