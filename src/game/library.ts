import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const libraryTypes = ["worlds", "characters", "events", "locations", "rules", "items", "npcs"] as const;
export type LibraryType = (typeof libraryTypes)[number];
export const writingOrder: LibraryType[] = ["worlds", "events", "locations", "items", "npcs", "characters"];

export interface LibraryProject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryEntry {
  id: string;
  type: LibraryType;
  title: string;
  summary: string;
  content: string;
  tags: string[];
  projectId?: string;
  stats?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export type LibraryData = Record<LibraryType, LibraryEntry[]>;

export interface LibraryInput {
  title?: string;
  summary?: string;
  content?: string;
  tags?: string[] | string;
  projectId?: string;
  stats?: Record<string, unknown>;
}

const emptyLibrary = (): LibraryData => ({
  worlds: [],
  characters: [],
  events: [],
  locations: [],
  rules: [],
  items: [],
  npcs: []
});

export class LibraryStore {
  private data: LibraryData = emptyLibrary();
  private projects: LibraryProject[] = [];
  private readonly dataDir = join(process.cwd(), "data");
  private readonly dataFile = join(this.dataDir, "library.json");
  private readonly projectFile = join(this.dataDir, "projects.json");

  async load() {
    await mkdir(this.dataDir, { recursive: true });
    try {
      const raw = await readFile(this.dataFile, "utf-8");
      this.data = { ...emptyLibrary(), ...(JSON.parse(raw) as Partial<LibraryData>) };
    } catch {
      this.data = emptyLibrary();
      await this.save();
    }
    try {
      const rawProjects = await readFile(this.projectFile, "utf-8");
      this.projects = JSON.parse(rawProjects) as LibraryProject[];
    } catch {
      this.projects = [];
      await this.saveProjects();
    }
  }

  all() {
    return this.data;
  }

  list(type: LibraryType, projectId?: string) {
    return this.data[type]
      .filter((entry) => !projectId || entry.projectId === projectId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  listProjects() {
    return [...this.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async createProject(name: string, description = "") {
    const now = new Date().toISOString();
    const project: LibraryProject = {
      id: randomUUID(),
      name: cleanText(name) || "未命名项目",
      description: cleanText(description),
      createdAt: now,
      updatedAt: now
    };
    this.projects.push(project);
    await this.saveProjects();
    return project;
  }

  findProject(keyword: string) {
    const query = keyword.trim().toLowerCase();
    return this.projects.find((project) => project.id === keyword || project.name.toLowerCase().includes(query)) || null;
  }

  getProject(id?: string) {
    if (!id) return null;
    return this.projects.find((project) => project.id === id) || null;
  }

  getNextWritingType(projectId: string): LibraryType {
    return writingOrder.find((type) => this.list(type, projectId).length === 0) || "characters";
  }

  async create(type: LibraryType, input: LibraryInput) {
    const now = new Date().toISOString();
    const entry: LibraryEntry = {
      id: randomUUID(),
      type,
      title: cleanText(input.title) || "未命名条目",
      summary: cleanText(input.summary),
      content: cleanText(input.content),
      tags: normalizeTags(input.tags),
      projectId: cleanText(input.projectId),
      stats: typeof input.stats === "object" && input.stats !== null ? input.stats : undefined,
      createdAt: now,
      updatedAt: now
    };
    this.data[type].push(entry);
    await this.save();
    return entry;
  }

  async update(type: LibraryType, id: string, input: LibraryInput) {
    const entry = this.data[type].find((item) => item.id === id);
    if (!entry) return null;

    if (input.title !== undefined) entry.title = cleanText(input.title) || "未命名条目";
    if (input.summary !== undefined) entry.summary = cleanText(input.summary);
    if (input.content !== undefined) entry.content = cleanText(input.content);
    if (input.tags !== undefined) entry.tags = normalizeTags(input.tags);
    if (input.projectId !== undefined) entry.projectId = cleanText(input.projectId);
    if (input.stats !== undefined) entry.stats = typeof input.stats === "object" && input.stats !== null ? input.stats : undefined;
    entry.updatedAt = new Date().toISOString();

    await this.save();
    return entry;
  }

  async remove(type: LibraryType, id: string) {
    const before = this.data[type].length;
    this.data[type] = this.data[type].filter((item) => item.id !== id);
    const deleted = this.data[type].length !== before;
    if (deleted) await this.save();
    return deleted;
  }

  private async save() {
    await mkdir(this.dataDir, { recursive: true });
    await writeFile(this.dataFile, JSON.stringify(this.data, null, 2), "utf-8");
  }

  private async saveProjects() {
    await mkdir(this.dataDir, { recursive: true });
    await writeFile(this.projectFile, JSON.stringify(this.projects, null, 2), "utf-8");
  }
}

export function isLibraryType(value: string): value is LibraryType {
  return libraryTypes.includes(value as LibraryType);
}

export function parseLibraryType(value: string): LibraryType | null {
  const normalized = value.trim().toLowerCase();
  const aliases: Record<string, LibraryType> = {
    worlds: "worlds",
    world: "worlds",
    世界观: "worlds",
    背景: "worlds",
    characters: "characters",
    character: "characters",
    角色卡: "characters",
    角色: "characters",
    events: "events",
    event: "events",
    事件: "events",
    剧情: "events",
    locations: "locations",
    location: "locations",
    地点: "locations",
    场景: "locations",
    rules: "rules",
    rule: "rules",
    规则: "rules",
    items: "items",
    item: "items",
    道具: "items",
    物品: "items",
    npcs: "npcs",
    npc: "npcs",
    人物: "npcs"
  };
  return aliases[normalized] || null;
}

export const libraryTypeLabels: Record<LibraryType, string> = {
  worlds: "世界观",
  characters: "角色卡",
  events: "事件",
  locations: "地点",
  rules: "规则",
  items: "道具",
  npcs: "NPC"
};

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeTags(value: LibraryInput["tags"]) {
  if (Array.isArray(value)) return value.map(cleanText).filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(/[，,\s]+/)
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return [];
}
