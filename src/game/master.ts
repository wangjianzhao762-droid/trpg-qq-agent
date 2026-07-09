import { config } from "../config.js";
import { AiProvider } from "../ai/provider.js";
import { gmSystemPrompt, gmUserPrompt } from "../ai/prompts.js";
import { formatDiceRoll, rollDice } from "./dice.js";
import { createSession, SessionStore } from "./store.js";
import type { IncomingGroupMessage } from "./types.js";

export class GameMaster {
  constructor(
    private readonly store: SessionStore,
    private readonly ai: AiProvider
  ) {}

  async handleGroupMessage(input: IncomingGroupMessage): Promise<string | null> {
    const text = input.message.trim();
    if (!text) return null;

    let session = this.store.get(input.groupId);
    if (!session) {
      session = createSession(input.groupId, config.GM_STYLE);
      this.store.upsert(session);
    }

    session.players[String(input.userId)] = {
      userId: input.userId,
      nickname: input.nickname
    };

    if (text === "/帮助" || text === "/help") return helpText();
    if (text.startsWith("/风格 ")) {
      session.style = text.slice(4).trim() || config.GM_STYLE;
      this.store.upsert(session);
      await this.store.save();
      return `主持风格已切换为：${session.style}`;
    }

    if (text.startsWith("/准备 ")) {
      const topic = text.slice(4).trim();
      if (!topic) return "请提供跑团主题，例如：/准备 民国旧宅里的失踪案";
      session.status = "preparing";
      this.store.upsert(session);
      await this.store.save();

      const elements = await this.ai.generateScenario(topic, session.style);
      session.elements = elements;
      session.title = elements.title;
      session.status = "idle";
      session.history = [];
      this.store.upsert(session);
      await this.store.save();
      return formatScenarioSummary(elements.title, elements.premise, elements.hooks);
    }

    if (text === "/开始") {
      if (!session.elements) return "还没有跑团要素。请先使用：/准备 主题";
      session.status = "running";
      session.history = [];
      this.store.upsert(session);
      await this.store.save();
      return `《${session.title}》开团。\n${session.elements.premise}\n\n玩家可以直接描述行动，我会继续主持。`;
    }

    if (text === "/状态") {
      const playerNames = Object.values(session.players).map((p) => p.nickname).join("、") || "暂无";
      return `团名：${session.title}\n状态：${session.status}\n风格：${session.style}\n玩家：${playerNames}`;
    }

    const roll = parseRollCommand(text);
    if (roll) {
      const result = rollDice(roll);
      return result ? formatDiceRoll(result) : "骰子格式不正确。示例：/r 1d20+2 或 /roll 2d6";
    }

    if (text.startsWith("/")) return null;
    if (session.status !== "running") return null;

    const reply = await this.ai.chat(
      [
        { role: "system", content: gmSystemPrompt(session) },
        ...session.history.slice(-12),
        { role: "user", content: gmUserPrompt(input.nickname, text) }
      ],
      0.85
    );

    const clipped = clipReply(reply);
    session.history.push({ role: "user", content: gmUserPrompt(input.nickname, text) });
    session.history.push({ role: "assistant", content: clipped });
    this.store.upsert(session);
    await this.store.save();
    return clipped;
  }
}

function parseRollCommand(text: string) {
  const match = text.match(/^\/(?:r|roll)\s+(.+)$/i);
  return match?.[1]?.trim();
}

function clipReply(reply: string) {
  if (reply.length <= config.MAX_REPLY_CHARS) return reply;
  return `${reply.slice(0, config.MAX_REPLY_CHARS - 12)}\n……`;
}

function formatScenarioSummary(title: string, premise: string, hooks: string[]) {
  return [
    `跑团要素已生成：《${title}》`,
    premise,
    "",
    "可用导入钩子：",
    ...hooks.slice(0, 3).map((hook, index) => `${index + 1}. ${hook}`),
    "",
    "发送 /开始 即可开团。"
  ].join("\n");
}

function helpText() {
  return [
    "跑团主持人指令：",
    "/准备 主题：生成跑团要素",
    "/开始：开始当前跑团",
    "/状态：查看当前群跑团状态",
    "/风格 风格名：切换主持风格",
    "/r 1d20+2：投骰",
    "开团后，玩家直接发行动描述即可。"
  ].join("\n");
}
