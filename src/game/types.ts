export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ScenarioElementSet {
  title: string;
  premise: string;
  tone: string;
  locations: Array<{ name: string; description: string; clue?: string }>;
  npcs: Array<{ name: string; role: string; motive: string; secret?: string }>;
  hooks: string[];
  threats: string[];
  encounters: string[];
  endingOptions: string[];
}

export interface Player {
  userId: number;
  nickname: string;
  characterName?: string;
}

export interface GameSession {
  groupId: number;
  title: string;
  status: "idle" | "preparing" | "running";
  style: string;
  elements?: ScenarioElementSet;
  players: Record<string, Player>;
  history: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface IncomingGroupMessage {
  groupId: number;
  userId: number;
  nickname: string;
  message: string;
}
