# AI 跑团 QQ 主持人

这是一个跑团项目骨架，主要由两部分构成：

1. AI Agent：根据主题生成跑团要素，并在开团后根据玩家发言继续主持。
2. QQ 接入：通过 OneBot v11 反向 WebSocket 接入 QQ 机器人框架，在群聊中充当主持人。

项目默认使用 OpenAI 兼容接口，因此可以接 OpenAI、兼容 OpenAI API 的云模型，或本地模型网关。

## 功能

- 根据主题生成跑团标题、背景、地点、NPC、线索、威胁、遭遇和结局方向。
- 每个 QQ 群维护独立跑团会话。
- 群内指令控制准备、开团、查看状态、切换主持风格和投骰。
- 开团后玩家直接描述行动，AI 会以主持人身份继续推进剧情。
- 会话数据保存在 `data/sessions.json`。

## 快速开始

安装依赖：

```bash
npm install
```

复制环境变量：

```bash
copy .env.example .env
```

编辑 `.env`：

```env
PORT=3001
ONEBOT_PATH=/onebot
ONEBOT_ACCESS_TOKEN=
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=你的模型密钥
OPENAI_MODEL=gpt-4o-mini
GM_STYLE=诡秘调查
MAX_REPLY_CHARS=900
```

开发启动：

```bash
npm run dev
```

生产构建：

```bash
npm run build
npm start
```

## QQ 接入方式

在 NapCat、Lagrange、go-cqhttp 或其他 OneBot v11 兼容实现中，配置反向 WebSocket：

```text
ws://127.0.0.1:3001/onebot
```

如果你在 `.env` 里设置了 `ONEBOT_ACCESS_TOKEN`，OneBot 客户端需要在连接时携带：

```text
Authorization: Bearer 你的 token
```

## 群内指令

```text
/帮助
```

查看指令。

```text
/准备 民国旧宅里的失踪案
```

生成跑团要素。

```text
/开始
```

开始当前跑团。

```text
/状态
```

查看当前群的跑团状态。

```text
/风格 热血冒险
```

切换主持风格。

```text
/r 1d20+2
/roll 2d6
```

投骰。

开团后，玩家直接发送行动描述即可，例如：

```text
我检查书房里的旧照片，看看有没有隐藏信息。
```

## 项目结构

```text
src/
  ai/
    provider.ts     OpenAI 兼容模型调用
    prompts.ts      跑团要素生成与主持提示词
  bot/
    onebot.ts       OneBot v11 反向 WebSocket 服务端
  game/
    dice.ts         骰子表达式
    master.ts       指令解析与主持流程
    store.ts        群会话持久化
    types.ts        类型定义
  utils/
    logger.ts       日志
  index.ts          启动入口
```

## 后续扩展

- 加角色卡：增加 `/角色 姓名 职业 特长`，把玩家角色写入会话。
- 加规则系统：在 `gmSystemPrompt` 中加入 COC、DND 或自定义规则裁定。
- 加剧情看板：把 `data/sessions.json` 换成 SQLite，并增加 Web 管理页。
- 加记忆摘要：当历史过长时用模型压缩为章节摘要，降低 token 消耗。
- 加图片或地图：生成场景图后通过 OneBot 图片消息发到群里。
