// analytics.ts
export function calculateBayesianEstimate(
  playerAverage: number,
  priorAverage: number,
  gamesPlayed: number,
  kFactor: number = 15, // Ajuste esse peso conforme a variância da métrica
): number {
  const weightPlayer = gamesPlayed / (gamesPlayed + kFactor);
  const weightPrior = kFactor / (gamesPlayed + kFactor);

  return weightPlayer * playerAverage + weightPrior * priorAverage;
}
