import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GameSession } from "./types.js";

const rootDir = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const dataDir = join(rootDir, "data");
const dataFile = join(dataDir, "sessions.json");

export class SessionStore {
  private sessions = new Map<number, GameSession>();

  async load() {
    await mkdir(dataDir, { recursive: true });
    try {
      const raw = await readFile(dataFile, "utf-8");
      const list = JSON.parse(raw) as GameSession[];
      this.sessions = new Map(list.map((session) => [session.groupId, session]));
    } catch {
      this.sessions = new Map();
    }
  }

  get(groupId: number) {
    return this.sessions.get(groupId);
  }

  list() {
    return [...this.sessions.values()];
  }

  upsert(session: GameSession) {
    session.updatedAt = new Date().toISOString();
    this.sessions.set(session.groupId, session);
  }

  async save() {
    await mkdir(dataDir, { recursive: true });
    await writeFile(dataFile, JSON.stringify(this.list(), null, 2), "utf-8");
  }
}

export function createSession(groupId: number, style: string): GameSession {
  const now = new Date().toISOString();
  return {
    groupId,
    title: "未命名跑团",
    status: "idle",
    style,
    players: {},
    history: [],
    createdAt: now,
    updatedAt: now
  };
}
