import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  ONEBOT_PATH: z.string().default("/onebot"),
  ONEBOT_ACCESS_TOKEN: z.string().optional().default(""),
  OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  OPENAI_API_KEY: z.string().min(1, "请在 .env 中配置 OPENAI_API_KEY"),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  GM_STYLE: z.string().default("诡秘调查"),
  MAX_REPLY_CHARS: z.coerce.number().int().positive().default(900)
});

export const config = envSchema.parse(process.env);
