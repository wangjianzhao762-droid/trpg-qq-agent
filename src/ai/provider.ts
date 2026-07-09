import { config } from "../config.js";
import type { ChatMessage, ScenarioElementSet } from "../game/types.js";
import { scenarioPrompt } from "./prompts.js";

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
}

export class AiProvider {
  async chat(messages: ChatMessage[], temperature = 0.8): Promise<string> {
    const response = await fetch(`${config.OPENAI_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: config.OPENAI_MODEL,
        messages,
        temperature
      })
    });

    const data = (await response.json()) as ChatCompletionResponse;
    if (!response.ok) {
      throw new Error(data.error?.message || `AI 请求失败：HTTP ${response.status}`);
    }

    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error("AI 返回内容为空");
    return content;
  }

  async generateScenario(topic: string, style: string): Promise<ScenarioElementSet> {
    const content = await this.chat([{ role: "user", content: scenarioPrompt(topic, style) }], 0.9);
    const jsonText = extractJson(content);
    return JSON.parse(jsonText) as ScenarioElementSet;
  }
}

function extractJson(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();

  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start >= 0 && end > start) return content.slice(start, end + 1);

  return content;
}
