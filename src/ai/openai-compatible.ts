import type { ProviderSettings } from "./settings.js";

export interface AiMessage {
  role: string;
  content: string;
}

export interface ProviderModel {
  id: string;
  owned_by?: string;
}

export async function chatWithProvider(settings: ProviderSettings, messages: AiMessage[], temperature = 0.75) {
  const response = await fetch(`${settings.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${settings.apiKey}`
    },
    body: JSON.stringify({
      model: settings.model,
      messages,
      temperature
    })
  });

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(data.error?.message || `AI 请求失败：HTTP ${response.status}`);
  }
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("AI 返回内容为空");
  return content;
}

export async function listProviderModels(settings: ProviderSettings): Promise<ProviderModel[]> {
  const response = await fetch(`${settings.baseUrl.replace(/\/$/, "")}/models`, {
    method: "GET",
    headers: {
      authorization: `Bearer ${settings.apiKey}`
    }
  });

  const data = (await response.json()) as {
    data?: ProviderModel[];
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(data.error?.message || `模型列表请求失败：HTTP ${response.status}`);
  }
  return data.data || [];
}
