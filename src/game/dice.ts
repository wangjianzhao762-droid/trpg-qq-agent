export interface DiceRoll {
  expression: string;
  rolls: number[];
  modifier: number;
  total: number;
}

const dicePattern = /^(\d*)d(\d+)([+-]\d+)?$/i;

export function rollDice(expression: string): DiceRoll | null {
  const match = expression.trim().match(dicePattern);
  if (!match) return null;

  const count = Number(match[1] || "1");
  const sides = Number(match[2]);
  const modifier = Number(match[3] || "0");

  if (count < 1 || count > 100 || sides < 2 || sides > 1000) return null;

  const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
  const total = rolls.reduce((sum, value) => sum + value, 0) + modifier;

  return { expression, rolls, modifier, total };
}

export function formatDiceRoll(roll: DiceRoll): string {
  const modifier = roll.modifier === 0 ? "" : roll.modifier > 0 ? ` + ${roll.modifier}` : ` - ${Math.abs(roll.modifier)}`;
  return `投掷 ${roll.expression}: [${roll.rolls.join(", ")}]${modifier} = ${roll.total}`;
}
