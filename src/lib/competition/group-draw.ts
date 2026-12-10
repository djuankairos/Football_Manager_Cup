import type { RoundRobinCompetitor } from "@/lib/competition/round-robin";

export type DrawGroup = {
  label: string;
  competitors: RoundRobinCompetitor[];
};

export function drawBalancedGroups(
  competitors: RoundRobinCompetitor[],
  groupCount: number,
  random: () => number = Math.random,
): DrawGroup[] {
  if (!Number.isInteger(groupCount) || groupCount < 2 || groupCount > 16) {
    throw new Error("El número de grupos debe estar entre 2 y 16.");
  }
  if (competitors.length < groupCount) {
    throw new Error("Cada grupo necesita al menos un participante.");
  }
  if (competitors.length > 64) {
    throw new Error("El sorteo automático admite hasta 64 participantes.");
  }

  const shuffled = [...competitors];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const sample = random();
    if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
      throw new Error("La fuente aleatoria debe entregar números entre 0 y 1.");
    }
    const swapIndex = Math.floor(sample * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  const groups = Array.from({ length: groupCount }, (_, index) => ({
    label: `Grupo ${String.fromCharCode(65 + index)}`,
    competitors: [] as RoundRobinCompetitor[],
  }));
  shuffled.forEach((competitor, index) => groups[index % groupCount].competitors.push(competitor));
  return groups;
}
