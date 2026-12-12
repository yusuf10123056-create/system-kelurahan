export interface Paging {
  current_page: number;
  size: number;
  total_page: number;
  total: number;
}

export type ApiMeta = Paging | Record<string, unknown> | null;

export type ApiSuccess<T> = {
  ok: true;
  status: number;
  message?: string;
  data: T;
  meta?: ApiMeta;
  paging?: Paging;
};

export type ApiFailure = {
  ok: false;
  status: number;
  errors: string;
};

export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

const API_BASE = process.env.NEXT_PUBLIC_API_PATH ?? "/api";

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function isPaging(meta: unknown): meta is Paging {
  if (!meta || typeof meta !== "object") return false;
  const candidate = meta as Record<string, unknown>;
  return (
    typeof candidate.current_page === "number" &&
    typeof candidate.size === "number" &&
    typeof candidate.total_page === "number" &&
    typeof candidate.total === "number"
  );
}

function getDefaultClientErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return "Permintaan tidak valid. Periksa kembali data yang dikirim.";
    case 401:
      return "Autentikasi diperlukan atau sesi Anda telah berakhir.";
    case 403:
      return "Anda tidak memiliki izin untuk melakukan tindakan ini.";
    case 404:
      return "Data atau endpoint yang diminta tidak ditemukan.";
    case 409:
      return "Terjadi konflik data atau data duplikat sudah terdaftar.";
    case 422:
      return "Data tidak dapat diproses karena melanggar aturan bisnis.";
    default:
      return status >= 500
        ? "Terjadi kesalahan internal pada server."
        : `Permintaan gagal dengan status ${status}.`;
  }
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const fullPath = `${API_BASE}${normalizedPath}`;
  if (!query) return fullPath;

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `${fullPath}?${qs}` : fullPath;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiResult<T>> {
  const { body, query, headers, ...rest } = options;
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const mergedHeaders: HeadersInit = {
    ...(body !== undefined && !isFormData
      ? { "Content-Type": "application/json" }
      : {}),
    ...(headers ?? {}),
  };

  try {
    const response = await fetch(buildUrl(path, query), {
      ...rest,
      credentials: "include",
      headers: mergedHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });

    const contentType = response.headers.get("content-type") ?? "";
    const json = contentType.includes("application/json")
      ? ((await response.json()) as {
          success?: boolean;
          message?: string;
          data?: T | null;
          meta?: ApiMeta;
          paging?: Paging;
          errors?: string;
        })
      : null;

    if (response.ok && json?.success !== false) {
      const resolvedMeta = json?.meta ?? json?.paging ?? null;
      return {
        ok: true,
        status: response.status,
        message: json?.message,
        data: (json?.data ?? (undefined as T)),
        meta: resolvedMeta,
        paging: isPaging(resolvedMeta) ? resolvedMeta : json?.paging,
      };
    }

    return {
      ok: false,
      status: response.status,
      errors:
        json?.message ??
        json?.errors ??
        getDefaultClientErrorMessage(response.status),
    };
  } catch {
    return {
      ok: false,
      status: 0,
      errors: "Tidak dapat terhubung ke server. Periksa koneksi Anda.",
    };
  }
}
