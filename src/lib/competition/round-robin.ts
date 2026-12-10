export type RoundRobinCompetitor = {
  entryId: string;
  name: string;
};

export type RoundRobinFixture = {
  round: number;
  home: RoundRobinCompetitor;
  away: RoundRobinCompetitor;
};

export type RoundRobinLegs = 1 | 2;

/** Build a circle-method schedule. Odd fields receive one bye per round. */
export function generateRoundRobinFixtures(
  competitors: RoundRobinCompetitor[],
  legs: RoundRobinLegs,
): RoundRobinFixture[] {
  if (competitors.length < 2) {
    throw new Error("Se necesitan al menos dos participantes para generar el calendario.");
  }
  if (competitors.length > 64) {
    throw new Error("El calendario automático admite hasta 64 participantes.");
  }

  const rotating: (RoundRobinCompetitor | null)[] = [...competitors];
  if (rotating.length % 2 === 1) rotating.push(null);

  const roundsPerLeg = rotating.length - 1;
  const matchesPerRound = rotating.length / 2;
  const fixtures: RoundRobinFixture[] = [];

  for (let leg = 0; leg < legs; leg += 1) {
    const roundOrder = rotating.slice();
    for (let round = 0; round < roundsPerLeg; round += 1) {
      for (let slot = 0; slot < matchesPerRound; slot += 1) {
        const first = roundOrder[slot];
        const second = roundOrder[roundOrder.length - 1 - slot];
        if (!first || !second) continue;

        const firstHosts = (round + slot) % 2 === 0;
        const firstLegHome = firstHosts ? first : second;
        const firstLegAway = firstHosts ? second : first;
        fixtures.push({
          round: leg * roundsPerLeg + round + 1,
          home: leg === 0 ? firstLegHome : firstLegAway,
          away: leg === 0 ? firstLegAway : firstLegHome,
        });
      }

      const fixed = roundOrder[0];
      if (!fixed) throw new Error("No se pudo generar la rotación del calendario.");
      const remainder = roundOrder.slice(1);
      remainder.unshift(remainder.pop()!);
      roundOrder.splice(0, roundOrder.length, fixed, ...remainder);
    }
  }

  return fixtures;
}
