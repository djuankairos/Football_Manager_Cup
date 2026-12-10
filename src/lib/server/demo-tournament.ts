const demoMatches = [
  { round: 1, date: "JUE 10 DIC · 18:00", home: "Atlético Norte", away: "Real Cantera", homeGoals: 2, awayGoals: 1 },
  { round: 1, date: "JUE 10 DIC · 19:00", home: "Deportivo Sol", away: "Unión Central", homeGoals: 0, awayGoals: 0 },
  { round: 2, date: "SÁB 12 DIC · 17:00", home: "Real Cantera", away: "Deportivo Sol", homeGoals: 1, awayGoals: 3 },
  { round: 2, date: "SÁB 12 DIC · 18:00", home: "Unión Central", away: "Atlético Norte", homeGoals: null, awayGoals: null },
  { round: 3, date: "LUN 14 DIC · 19:00", home: "Atlético Norte", away: "Deportivo Sol", homeGoals: null, awayGoals: null },
  { round: 3, date: "LUN 14 DIC · 20:00", home: "Real Cantera", away: "Unión Central", homeGoals: null, awayGoals: null },
];

export type DemoMatch = {
  id: string;
  round: number;
  date: string;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
};

export function getDemoMatches(): DemoMatch[] {
  return demoMatches.map((match, index) => ({ ...match, id: `demo-${index + 1}` }));
}

export function getDemoMatchWithScore(id: string, homeGoals: number, awayGoals: number): DemoMatch | null {
  const match = getDemoMatches().find((item) => item.id === id);
  return match ? { ...match, homeGoals, awayGoals } : null;
}
