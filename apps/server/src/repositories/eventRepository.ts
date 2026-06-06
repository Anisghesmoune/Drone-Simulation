import type { ArchitectureEvent, MqttTopic } from "@daas/shared";
import type { AppDatabase } from "../db/database.js";

type EventTable = "telemetry_events" | "alerts" | "sync_batches";

export class EventRepository {
  constructor(private readonly database: AppDatabase) {}

  insert(table: EventTable, topic: MqttTopic, event: ArchitectureEvent): boolean {
    const result = this.database.db.exec(`SELECT id FROM ${table} WHERE id = ?`, [event.id]);
    if (result.length > 0 && result[0]?.values.length) {
      return false;
    }

    this.database.db.run(
      `INSERT INTO ${table} (id, type, timestamp, source, target, priority, payload, topic)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        event.id,
        event.type,
        event.timestamp,
        event.source,
        event.target ?? null,
        event.priority,
        JSON.stringify(event.payload),
        topic
      ]
    );
    this.database.persist();
    return true;
  }

  latest(table: EventTable, limit = 25): ArchitectureEvent[] {
    const result = this.database.db.exec(
      `SELECT id, type, timestamp, source, target, priority, payload FROM ${table}
       ORDER BY timestamp DESC LIMIT ?`,
      [limit]
    );

    return rowsToEvents(result);
  }

  count(table: EventTable): number {
    const result = this.database.db.exec(`SELECT COUNT(*) as count FROM ${table}`);
    return Number(result[0]?.values[0]?.[0] ?? 0);
  }

  clear(table?: EventTable): void {
    const tables: EventTable[] = table ? [table] : ["telemetry_events", "alerts", "sync_batches"];
    tables.forEach((target) => this.database.db.run(`DELETE FROM ${target}`));
    this.database.persist();
  }
}

function rowsToEvents(result: import("sql.js").QueryExecResult[]): ArchitectureEvent[] {
  if (!result.length) return [];
  return result[0].values.map((row: import("sql.js").SqlValue[]) => ({
    id: String(row[0]),
    type: row[1] as ArchitectureEvent["type"],
    timestamp: Number(row[2]),
    source: row[3] as ArchitectureEvent["source"],
    target: row[4] ? String(row[4]) : undefined,
    priority: row[5] as ArchitectureEvent["priority"],
    payload: JSON.parse(String(row[6])) as Record<string, unknown>
  }));
}
