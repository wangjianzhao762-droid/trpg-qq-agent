import { createServer, type IncomingMessage } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { config } from "../config.js";
import type { GameMaster } from "../game/master.js";
import { logger } from "../utils/logger.js";

interface OneBotEvent {
  post_type?: string;
  message_type?: string;
  group_id?: number;
  user_id?: number;
  raw_message?: string;
  sender?: {
    nickname?: string;
    card?: string;
  };
}

interface OneBotAction {
  action: string;
  params?: Record<string, unknown>;
  echo?: string;
}

export class OneBotServer {
  private readonly server = createServer();
  private readonly wss = new WebSocketServer({ noServer: true });
  private clients = new Set<WebSocket>();

  constructor(private readonly gm: GameMaster) {}

  start() {
    this.server.on("upgrade", (request, socket, head) => {
      const url = new URL(request.url || "/", "http://127.0.0.1");
      if (url.pathname !== config.ONEBOT_PATH) {
        socket.destroy();
        return;
      }

      if (!this.authorize(request)) {
        socket.destroy();
        return;
      }

      this.wss.handleUpgrade(request, socket, head, (ws) => {
        this.wss.emit("connection", ws, request);
      });
    });

    this.wss.on("connection", (ws) => {
      this.clients.add(ws);
      logger.info("OneBot 已连接");

      ws.on("message", (buffer) => {
        void this.handleMessage(ws, buffer.toString()).catch((error) => {
          logger.error("处理 OneBot 消息失败", { message: error.message });
        });
      });

      ws.on("close", () => {
        this.clients.delete(ws);
        logger.warn("OneBot 连接已关闭");
      });
    });

    this.server.listen(config.PORT, () => {
      logger.info(`服务已启动：ws://127.0.0.1:${config.PORT}${config.ONEBOT_PATH}`);
    });
  }

  private authorize(request: IncomingMessage) {
    if (!config.ONEBOT_ACCESS_TOKEN) return true;
    const header = request.headers.authorization || "";
    return header === `Bearer ${config.ONEBOT_ACCESS_TOKEN}`;
  }

  private async handleMessage(ws: WebSocket, raw: string) {
    const event = JSON.parse(raw) as OneBotEvent;
    if (event.post_type !== "message" || event.message_type !== "group") return;
    if (!event.group_id || !event.user_id || !event.raw_message) return;

    const nickname = event.sender?.card || event.sender?.nickname || String(event.user_id);
    const reply = await this.gm.handleGroupMessage({
      groupId: event.group_id,
      userId: event.user_id,
      nickname,
      message: event.raw_message
    });

    if (reply) this.send(ws, "send_group_msg", { group_id: event.group_id, message: reply });
  }

  private send(ws: WebSocket, action: string, params: Record<string, unknown>) {
    const payload: OneBotAction = {
      action,
      params,
      echo: `${Date.now()}-${Math.random().toString(16).slice(2)}`
    };
    ws.send(JSON.stringify(payload));
  }
}
