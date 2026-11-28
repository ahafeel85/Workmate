import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const MAX_WORKSPACE_BYTES = 4_500_000;

export class WorkspaceStore {
  constructor(filename) {
    const path = filename === ":memory:" ? filename : resolve(filename);
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS workspace_state (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL);");
  }

  get(userId) {
    const row = this.db.prepare("SELECT data, updated_at FROM workspace_state WHERE user_id = ?").get(userId);
    return row ? { workspace: JSON.parse(row.data), updatedAt: row.updated_at } : { workspace: null, updatedAt: null };
  }

  save(userId, workspace) {
    if (!userId) throw new Error("A signed-in account is required to save workspace data.");
    if (!workspace || typeof workspace !== "object" || !Array.isArray(workspace.documents) || !Array.isArray(workspace.conversations) || !Array.isArray(workspace.reviewItems)) {
      throw new Error("Workspace data is incomplete.");
    }
    const data = JSON.stringify({ documents: workspace.documents.slice(0, 20), conversations: workspace.conversations.slice(0, 30), reviewItems: workspace.reviewItems.slice(0, 30) });
    if (Buffer.byteLength(data) > MAX_WORKSPACE_BYTES) throw new Error("Your saved workspace is too large. Remove some old documents or conversations.");
    const updatedAt = new Date().toISOString();
    this.db.prepare("INSERT INTO workspace_state(user_id, data, updated_at) VALUES(?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at").run(userId, data, updatedAt);
    return updatedAt;
  }

  close() { this.db.close(); }
}
