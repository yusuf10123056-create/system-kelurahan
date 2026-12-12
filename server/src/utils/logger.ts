import type { Logger as DrizzleLogger } from "drizzle-orm/logger";

export interface HttpLogEntry {
  method: string;
  url: string;
  status: number;
  durationMs: number;
  message?: string;
  error?: unknown;
}

const ANSI = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
} as const;

function colorEnabled(): boolean {
  return !Bun.env.NO_COLOR && Bun.env.LOG_FORMAT !== "json";
}

function paint(text: string, code: string, useColor: boolean): string {
  return useColor ? `${code}${text}${ANSI.reset}` : text;
}

export function formatTimeJakarta(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0ms";
  if (ms < 1) return "<1ms";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function extractPathWithQuery(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return rawUrl;
  }
}

function truncateMiddleOrEnd(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, Math.max(1, maxLen - 1))}…`;
}

function resolveLevel(status: number): "INFO" | "WARN" | "ERROR" {
  if (status >= 500) return "ERROR";
  if (status >= 400) return "WARN";
  return "INFO";
}

function methodColor(method: string): string {
  switch (method.toUpperCase()) {
    case "GET":
      return ANSI.blue;
    case "POST":
      return ANSI.green;
    case "PUT":
    case "PATCH":
      return ANSI.yellow;
    case "DELETE":
      return ANSI.red;
    default:
      return ANSI.gray;
  }
}

function statusColor(status: number): string {
  if (status >= 500) return ANSI.red;
  if (status >= 400) return ANSI.yellow;
  if (status >= 300) return ANSI.cyan;
  return ANSI.green;
}

export function formatHttpLogLine(
  entry: HttpLogEntry,
  useColor: boolean = colorEnabled()
): string {
  const time = formatTimeJakarta();
  const level = resolveLevel(entry.status);
  const method = entry.method.toUpperCase();
  const path = extractPathWithQuery(entry.url);
  const durationMs = Math.max(0, Math.round(entry.durationMs));
  const cleanMsg =
    entry.status >= 400 && entry.message
      ? entry.message.replace(/\s+/g, " ").trim()
      : undefined;

  if (Bun.env.LOG_FORMAT === "json") {
    return JSON.stringify({
      time,
      level,
      method,
      path,
      status: entry.status,
      duration_ms: durationMs,
      ...(cleanMsg ? { message: cleanMsg } : {}),
    });
  }

  const timeCol = paint(time, ANSI.gray, useColor);
  const levelCol = paint(
    level.padEnd(5),
    level === "ERROR"
      ? `${ANSI.bold}${ANSI.red}`
      : level === "WARN"
        ? ANSI.yellow
        : ANSI.cyan,
    useColor
  );
  const methodCol = paint(method.padEnd(6), methodColor(method), useColor);
  const pathCol = truncateMiddleOrEnd(path, 46).padEnd(34);
  const statusCol = paint(
    String(entry.status),
    `${ANSI.bold}${statusColor(entry.status)}`,
    useColor
  );
  const durationCol = paint(
    formatDuration(entry.durationMs).padStart(6),
    ANSI.gray,
    useColor
  );
  const noteCol = cleanMsg
    ? `  ${paint("·", ANSI.gray, useColor)} ${paint(
        truncateMiddleOrEnd(cleanMsg, 90),
        level === "ERROR" ? ANSI.red : ANSI.yellow,
        useColor
      )}`
    : "";

  return `${timeCol}  ${levelCol}  ${methodCol}  ${pathCol}  ${statusCol}  ${durationCol}${noteCol}`;
}

function formatSqlLine(query: string, paramsCount: number, useColor: boolean): string {
  const time = formatTimeJakarta();
  const collapsed = query.replace(/\s+/g, " ").trim();
  const shortQuery = truncateMiddleOrEnd(collapsed, 120);
  const paramsSuffix = paramsCount > 0 ? ` [${paramsCount} params]` : "";

  if (Bun.env.LOG_FORMAT === "json") {
    return JSON.stringify({
      time,
      level: "SQL",
      query: shortQuery,
      params_count: paramsCount,
    });
  }

  return `${paint(time, ANSI.gray, useColor)}  ${paint("SQL  ", ANSI.magenta, useColor)}  ${paint(shortQuery, ANSI.gray, useColor)}${paint(paramsSuffix, ANSI.dim, useColor)}`;
}

export function createDrizzleLogger(): DrizzleLogger {
  return {
    logQuery(query: string, params: unknown[]) {
      if (Bun.env.NODE_ENV === "test") return;
      console.log(formatSqlLine(query, params.length, colorEnabled()));
    },
  };
}

function formatErrorDetail(error: unknown, useColor: boolean): string | null {
  if (!error) return null;
  if (error instanceof Error) {
    const firstStack = error.stack
      ?.split("\n")
      .slice(1, 3)
      .map((l) => l.trim())
      .join(" | ");
    const detail = `${error.name}: ${error.message}${firstStack ? ` (${firstStack})` : ""}`;
    return paint(`           └─ ${truncateMiddleOrEnd(detail, 140)}`, ANSI.red, useColor);
  }
  return paint(
    `           └─ ${truncateMiddleOrEnd(String(error), 140)}`,
    ANSI.red,
    useColor
  );
}

export const serverLogger = {
  banner({
    url,
    env,
    sqlEnabled,
  }: {
    url: string;
    env: string;
    sqlEnabled: boolean;
  }) {
    if (Bun.env.NODE_ENV === "test") return;
    const useColor = colorEnabled();
    if (Bun.env.LOG_FORMAT === "json") {
      console.log(
        JSON.stringify({
          time: formatTimeJakarta(),
          level: "INFO",
          event: "server_started",
          url,
          env,
          sql_log: sqlEnabled,
        })
      );
      return;
    }

    const rule = paint("─".repeat(62), ANSI.gray, useColor);
    console.log("");
    console.log(rule);
    console.log(
      `${paint("Satu Data Lebakgede · API Server", `${ANSI.bold}${ANSI.cyan}`, useColor)}`
    );
    console.log(`${paint("URL     :", ANSI.gray, useColor)} ${paint(url, ANSI.green, useColor)}`);
    console.log(`${paint("Mode    :", ANSI.gray, useColor)} ${env}`);
    console.log(
      `${paint("SQL Log :", ANSI.gray, useColor)} ${sqlEnabled ? "aktif (set LOG_SQL=false untuk menonaktifkan)" : "nonaktif (set LOG_SQL=true untuk mengaktifkan)"}`
    );
    console.log(rule);
  },

  http(entry: HttpLogEntry) {
    if (Bun.env.NODE_ENV === "test") return;
    const useColor = colorEnabled();
    const line = formatHttpLogLine(entry, useColor);

    if (entry.status >= 500) {
      console.error(line);
      const detail = formatErrorDetail(entry.error, useColor);
      if (detail) console.error(detail);
      return;
    }
    if (entry.status >= 400) {
      console.warn(line);
      return;
    }
    console.log(line);
  },

  info(message: string) {
    if (Bun.env.NODE_ENV === "test") return;
    const useColor = colorEnabled();
    console.log(
      `${paint(formatTimeJakarta(), ANSI.gray, useColor)}  ${paint("INFO ", ANSI.cyan, useColor)}  ${message}`
    );
  },

  warn(message: string) {
    if (Bun.env.NODE_ENV === "test") return;
    const useColor = colorEnabled();
    console.warn(
      `${paint(formatTimeJakarta(), ANSI.gray, useColor)}  ${paint("WARN ", ANSI.yellow, useColor)}  ${message}`
    );
  },

  error(message: string, err?: unknown) {
    if (Bun.env.NODE_ENV === "test") return;
    const useColor = colorEnabled();
    console.error(
      `${paint(formatTimeJakarta(), ANSI.gray, useColor)}  ${paint("ERROR", `${ANSI.bold}${ANSI.red}`, useColor)}  ${message}`
    );
    const detail = formatErrorDetail(err, useColor);
    if (detail) console.error(detail);
  },
};
