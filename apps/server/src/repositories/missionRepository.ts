import type { Mission, MissionStatus } from "@daas/shared";
import type { AppDatabase } from "../db/database.js";

export class MissionRepository {
  constructor(private readonly database: AppDatabase) {}

  create(mission: Mission): void {
    this.database.db.run(
      `INSERT INTO missions (id, field_columns, field_rows, status, created_at, started_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        mission.id,
        mission.fieldColumns,
        mission.fieldRows,
        mission.status,
        mission.createdAt,
        mission.startedAt ?? null,
        mission.completedAt ?? null
      ]
    );
    this.database.persist();
  }

  updateStatus(id: string, status: MissionStatus, timestamp = Date.now()): void {
    const field = status === "completed" ? "completed_at" : "started_at";
    this.database.db.run(`UPDATE missions SET status = ?, ${field} = ? WHERE id = ?`, [
      status,
      timestamp,
      id
    ]);
    this.database.persist();
  }

  latest(limit = 10): Mission[] {
    const result = this.database.db.exec(
      `SELECT id, field_columns, field_rows, status, created_at, started_at, completed_at
       FROM missions ORDER BY created_at DESC LIMIT ?`,
      [limit]
    );

    if (!result.length) return [];
    return result[0].values.map((row: import("sql.js").SqlValue[]) => ({
      id: String(row[0]),
      fieldColumns: Number(row[1]),
      fieldRows: Number(row[2]),
      status: row[3] as MissionStatus,
      createdAt: Number(row[4]),
      startedAt: row[5] ? Number(row[5]) : undefined,
      completedAt: row[6] ? Number(row[6]) : undefined
    }));
  }

  all(limit = 50): Mission[] {
    return this.latest(limit);
  }

  clear(): void {
    this.database.db.run("DELETE FROM missions");
    this.database.persist();
  }
}
