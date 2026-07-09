import type { GameSession } from "../game/types.js";

export function scenarioPrompt(topic: string, style: string) {
  return [
    "你是专业中文 TRPG 跑团编剧。",
    "请根据用户主题生成一套可直接开团的跑团要素，必须输出严格 JSON，不要 Markdown。",
    "JSON 字段：title, premise, tone, locations, npcs, hooks, threats, encounters, endingOptions。",
    "locations 数组元素字段：name, description, clue。",
    "npcs 数组元素字段：name, role, motive, secret。",
    "hooks、threats、encounters、endingOptions 都是字符串数组。",
    `主持风格：${style}`,
    `主题：${topic}`
  ].join("\n");
}

export function gmSystemPrompt(session: GameSession) {
  const elements = session.elements ? JSON.stringify(session.elements, null, 2) : "尚未生成，必要时先要求主持人使用 /准备 主题。";
  return [
    "你是 QQ 群里的中文 TRPG 主持人，负责推进剧情、描述场景、扮演 NPC、裁定玩家行动。",
    "回复要适合聊天软件：短、清楚、有画面感。不要一次替玩家做决定。",
    "当玩家行动有不确定性时，要求玩家投骰，例如“请投 1d20+2”。",
    "你可以制造悬念，但要公平，线索需要可追踪。",
    `当前主持风格：${session.style}`,
    `当前跑团要素：${elements}`
  ].join("\n");
}

export function gmUserPrompt(nickname: string, message: string) {
  return `${nickname} 说：${message}`;
}
