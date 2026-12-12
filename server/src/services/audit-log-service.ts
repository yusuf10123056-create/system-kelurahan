import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "../application/database";
import type { AuditLogQuery, AuditLogResponse } from "../models/audit-log-model";
import type { Pageable } from "../models/page-model";
import { auditLog } from "../schema";

export class AuditLogService {
  static async list(
    query: AuditLogQuery
  ): Promise<Pageable<AuditLogResponse> | { data: AuditLogResponse[] }> {
    const filters: SQL[] = [];
    if (query.aksi && query.aksi !== "ALL") {
      filters.push(eq(auditLog.aksi, query.aksi));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(
        or(
          ilike(auditLog.pengguna, term),
          ilike(auditLog.role_kode, term),
          ilike(auditLog.entitas, term),
          ilike(auditLog.keterangan, term)
        )!
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const rows = await db
      .select()
      .from(auditLog)
      .where(whereClause)
      .orderBy(desc(auditLog.waktu));

    const mapped: AuditLogResponse[] = rows.map((row) => ({
      id: row.id,
      waktu: row.waktu,
      user_id: row.user_id,
      pengguna: row.pengguna,
      role: row.role_kode,
      aksi: row.aksi,
      entitas: row.entitas,
      entitas_id: row.entitas_id,
      keterangan: row.keterangan,
    }));

    if (query.all === "true") {
      return { data: mapped };
    }

    const page = query.page ?? 1;
    const size = query.size ?? 10;
    const total = mapped.length;
    const start = (page - 1) * size;

    return {
      data: mapped.slice(start, start + size),
      paging: {
        current_page: page,
        size,
        total_page: Math.max(1, Math.ceil(total / size)),
        total,
      },
    };
  }
}
