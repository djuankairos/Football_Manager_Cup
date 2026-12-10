import assert from "node:assert/strict";
import test from "node:test";
import { generateRoundRobinFixtures } from "../src/lib/competition/round-robin.ts";
import { drawBalancedGroups } from "../src/lib/competition/group-draw.ts";

function competitors(count) {
  return Array.from({ length: count }, (_, index) => ({
    entryId: `entry-${index + 1}`,
    name: `Competidor ${index + 1}`,
  }));
}

test("una vuelta enfrenta cada pareja una sola vez", () => {
  const fixtures = generateRoundRobinFixtures(competitors(6), 1);
  const pairs = fixtures.map((fixture) => [fixture.home.entryId, fixture.away.entryId].sort().join(":"));

  assert.equal(fixtures.length, 15);
  assert.equal(new Set(pairs).size, 15);
  assert.equal(Math.max(...fixtures.map((fixture) => fixture.round)), 5);
});

test("dos vueltas alterna la localía de cada pareja", () => {
  const fixtures = generateRoundRobinFixtures(competitors(4), 2);
  const meetings = new Map();

  for (const fixture of fixtures) {
    const key = [fixture.home.entryId, fixture.away.entryId].sort().join(":");
    const pair = meetings.get(key) ?? [];
    pair.push(fixture);
    meetings.set(key, pair);
  }

  assert.equal(fixtures.length, 12);
  assert.equal(meetings.size, 6);
  for (const pair of meetings.values()) {
    assert.equal(pair.length, 2);
    assert.equal(pair[0].home.entryId, pair[1].away.entryId);
    assert.equal(pair[0].away.entryId, pair[1].home.entryId);
  }
});

test("una cantidad impar da un descanso por participante", () => {
  const entrants = competitors(5);
  const fixtures = generateRoundRobinFixtures(entrants, 1);
  const gamesByEntry = new Map(entrants.map(({ entryId }) => [entryId, 0]));

  for (const fixture of fixtures) {
    gamesByEntry.set(fixture.home.entryId, gamesByEntry.get(fixture.home.entryId) + 1);
    gamesByEntry.set(fixture.away.entryId, gamesByEntry.get(fixture.away.entryId) + 1);
  }

  assert.equal(fixtures.length, 10);
  assert.equal(Math.max(...fixtures.map((fixture) => fixture.round)), 5);
  assert.deepEqual([...gamesByEntry.values()], [4, 4, 4, 4, 4]);
});

test("rechaza torneos sin suficientes participantes", () => {
  assert.throws(() => generateRoundRobinFixtures(competitors(1), 1), /al menos dos participantes/);
});

test("reparte el sorteo aleatorio en grupos equilibrados sin repetir participantes", () => {
  const entrants = competitors(10);
  const groups = drawBalancedGroups(entrants, 3, () => 0.5);
  const assigned = groups.flatMap((group) => group.competitors.map(({ entryId }) => entryId));

  assert.deepEqual(groups.map((group) => group.label), ["Grupo A", "Grupo B", "Grupo C"]);
  assert.deepEqual(groups.map((group) => group.competitors.length), [4, 3, 3]);
  assert.equal(new Set(assigned).size, entrants.length);
  assert.deepEqual(new Set(assigned), new Set(entrants.map(({ entryId }) => entryId)));
});

test("rechaza más grupos que participantes", () => {
  assert.throws(() => drawBalancedGroups(competitors(2), 3), /al menos un participante/);
});
