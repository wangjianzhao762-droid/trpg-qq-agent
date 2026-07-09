import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { config } from "../config.js";

export interface ProviderSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  bypassPreset: string;
}

export interface ProviderSettingsInput {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  systemPrompt?: string;
  bypassPreset?: string;
}

const defaultSystemPrompt = "你是中文 TRPG 跑团创作助手。你擅长根据资料库内容扩写世界观、角色卡、地点、事件、规则和道具，并能给主持人提供可直接使用的文本。";

export class ProviderSettingsStore {
  private readonly dataDir = join(process.cwd(), "data");
  private readonly dataFile = join(this.dataDir, "provider.json");
  private settings: ProviderSettings = {
    baseUrl: config.OPENAI_BASE_URL,
    apiKey: config.OPENAI_API_KEY,
    model: config.OPENAI_MODEL,
    systemPrompt: defaultSystemPrompt,
    bypassPreset: ""
  };

  async load() {
    await mkdir(this.dataDir, { recursive: true });
    try {
      const raw = await readFile(this.dataFile, "utf-8");
      const saved = JSON.parse(raw) as Partial<ProviderSettings>;
      this.settings = { ...this.settings, ...saved };
    } catch {
      await this.save();
    }
  }

  getPublic() {
    return {
      baseUrl: this.settings.baseUrl,
      model: this.settings.model,
      systemPrompt: this.settings.systemPrompt,
      bypassPreset: this.settings.bypassPreset,
      hasApiKey: Boolean(this.settings.apiKey)
    };
  }

  getPrivate() {
    return this.settings;
  }

  async update(input: ProviderSettingsInput) {
    if (typeof input.baseUrl === "string" && input.baseUrl.trim()) {
      this.settings.baseUrl = input.baseUrl.trim();
    }
    if (typeof input.model === "string" && input.model.trim()) {
      this.settings.model = input.model.trim();
    }
    if (typeof input.systemPrompt === "string") {
      this.settings.systemPrompt = input.systemPrompt.trim() || defaultSystemPrompt;
    }
    if (typeof input.bypassPreset === "string") {
      this.settings.bypassPreset = input.bypassPreset;
    }
    if (typeof input.apiKey === "string" && input.apiKey.trim()) {
      this.settings.apiKey = input.apiKey.trim();
    }
    await this.save();
    return this.getPublic();
  }

  private async save() {
    await mkdir(this.dataDir, { recursive: true });
    await writeFile(this.dataFile, JSON.stringify(this.settings, null, 2), "utf-8");
  }
}
