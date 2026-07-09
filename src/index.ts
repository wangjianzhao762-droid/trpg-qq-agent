import { AiProvider } from "./ai/provider.js";
import { OneBotServer } from "./bot/onebot.js";
import { GameMaster } from "./game/master.js";
import { SessionStore } from "./game/store.js";
import { logger } from "./utils/logger.js";

async function main() {
  const store = new SessionStore();
  await store.load();

  const ai = new AiProvider();
  const gm = new GameMaster(store, ai);
  const bot = new OneBotServer(gm);

  bot.start();
}

main().catch((error) => {
  logger.error("启动失败", { message: error.message });
  process.exit(1);
});
