type Level = "info" | "warn" | "error";

function log(level: Level, message: string, meta?: unknown) {
  const time = new Date().toISOString();
  const suffix = meta ? ` ${JSON.stringify(meta)}` : "";
  console[level](`[${time}] ${level.toUpperCase()} ${message}${suffix}`);
}

export const logger = {
  info: (message: string, meta?: unknown) => log("info", message, meta),
  warn: (message: string, meta?: unknown) => log("warn", message, meta),
  error: (message: string, meta?: unknown) => log("error", message, meta)
};
