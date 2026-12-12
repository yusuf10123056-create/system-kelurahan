import { afterEach, describe, expect, it } from "bun:test";
import { formatDuration, formatHttpLogLine } from "../src/utils/logger";

describe("Server Terminal Logger Formatter", () => {
  const prevFormat = Bun.env.LOG_FORMAT;

  afterEach(() => {
    if (prevFormat === undefined) {
      delete Bun.env.LOG_FORMAT;
    } else {
      Bun.env.LOG_FORMAT = prevFormat;
    }
  });

  it("Memformat durasi secara ringkas (<1ms, ms, detik)", () => {
    expect(formatDuration(0.3)).toBe("<1ms");
    expect(formatDuration(14.6)).toBe("15ms");
    expect(formatDuration(1250)).toBe("1.25s");
  });

  it("Memformat log HTTP 200, 404, dan 500 dalam satu baris rapi tanpa karakter baris baru", () => {
    delete Bun.env.LOG_FORMAT;

    const okLine = formatHttpLogLine(
      {
        method: "GET",
        url: "http://localhost:3001/api/penduduk?all=true",
        status: 200,
        durationMs: 12.2,
      },
      false
    );
    expect(okLine).not.toContain("\n");
    expect(okLine).toContain("INFO ");
    expect(okLine).toContain("GET   ");
    expect(okLine).toContain("/api/penduduk?all=true");
    expect(okLine).toContain("200");
    expect(okLine).toContain("12ms");

    const warnLine = formatHttpLogLine(
      {
        method: "POST",
        url: "http://localhost:3001/api/endpoint-tidak-ada",
        status: 404,
        durationMs: 4,
        message: "Endpoint tidak ditemukan.",
      },
      false
    );
    expect(warnLine).not.toContain("\n");
    expect(warnLine).toContain("WARN ");
    expect(warnLine).toContain("404");
    expect(warnLine).toContain("· Endpoint tidak ditemukan.");

    const errLine = formatHttpLogLine(
      {
        method: "DELETE",
        url: "http://localhost:3001/api/master/agama/123",
        status: 500,
        durationMs: 25,
        message: "Terjadi kesalahan internal pada server.",
      },
      false
    );
    expect(errLine).not.toContain("\n");
    expect(errLine).toContain("ERROR");
    expect(errLine).toContain("500");
  });

  it("Mendukung output JSON 1 baris ringkas saat LOG_FORMAT=json", () => {
    Bun.env.LOG_FORMAT = "json";
    const jsonLine = formatHttpLogLine(
      {
        method: "PUT",
        url: "http://localhost:3001/api/proyek/abc",
        status: 422,
        durationMs: 8.7,
        message: "Data tidak valid.",
      },
      false
    );

    const parsed = JSON.parse(jsonLine) as Record<string, unknown>;
    expect(parsed.level).toBe("WARN");
    expect(parsed.method).toBe("PUT");
    expect(parsed.path).toBe("/api/proyek/abc");
    expect(parsed.status).toBe(422);
    expect(parsed.duration_ms).toBe(9);
    expect(parsed.message).toBe("Data tidak valid.");
  });
});
