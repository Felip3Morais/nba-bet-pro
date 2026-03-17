import { useMemo } from 'react';

export interface TeamStats {
  winPercent: number;
  avgPointsFor: number;
  avgPointsAgainst: number;
  differential: number;
  streak: number;
  pace: number;
  offensiveRating: number;
  defensiveRating: number;
  pointsFor: number;
  pointsAgainst: number;
  gamesPlayed: number;
}

export interface BettingProbabilities {
  moneyline: {
    homeWinProb: number;
    awayWinProb: number;
  };
  spread: {
    homeCoverProb: number;
    awayCoverProb: number;
    expectedMargin: number;
  };
  total: {
    overProb: number;
    underProb: number;
    predictedTotal: number;
  };
}

export function useBettingCalculations(homeStats: TeamStats | null, awayStats: TeamStats | null) {
  return useMemo(() => {
    if (!homeStats || !awayStats) {
      return null;
    }

    // Pythagorean Expectation for win probability
    const pythagoreanWinProb = (pointsFor: number, pointsAgainst: number): number => {
      const exponent = 13.91; // NBA-specific coefficient
      return Math.pow(pointsFor, exponent) / (Math.pow(pointsFor, exponent) + Math.pow(pointsAgainst, exponent));
    };

    // Elo rating calculation
    const calculateElo = (winPercent: number): number => {
      return 1500 + 400 * Math.log(winPercent / (1 - winPercent));
    };

    // Elo-based win probability
    const eloWinProb = (eloA: number, eloB: number): number => {
      return 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
    };

    // Normal CDF for spread and total calculations
    const normalCdf = (x: number): number => {
      const t = 1 / (1 + 0.2316419 * Math.abs(x));
      const d = 0.3989423 * Math.exp(-x * x / 2);
      const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
      return x > 0 ? 1 - p : p;
    };

    // Streak adjustment factor
    const streakAdjustment = (streak: number): number => {
      return 1 + 0.1 * Math.tanh(streak / 5);
    };

    // Calculate base probabilities
    const homePythagorean = pythagoreanWinProb(homeStats.avgPointsFor, homeStats.avgPointsAgainst);
    const awayPythagorean = pythagoreanWinProb(awayStats.avgPointsFor, awayStats.avgPointsAgainst);

    const homeElo = calculateElo(homeStats.winPercent);
    const awayElo = calculateElo(awayStats.winPercent);

    const homeEloProb = eloWinProb(homeElo, awayElo);
    const awayEloProb = 1 - homeEloProb;

    // Combine Pythagorean and Elo (weighted average)
    const homeWinProb = (homePythagorean * 0.6 + homeEloProb * 0.4) * streakAdjustment(homeStats.streak);
    const awayWinProb = (awayPythagorean * 0.6 + awayEloProb * 0.4) * streakAdjustment(awayStats.streak);

    // Normalize probabilities
    const totalProb = homeWinProb + awayWinProb;
    const normalizedHomeWinProb = homeWinProb / totalProb;
    const normalizedAwayWinProb = awayWinProb / totalProb;

    // Spread calculation
    const expectedMargin = (homeStats.offensiveRating - homeStats.defensiveRating) * 0.1 +
                          (awayStats.defensiveRating - awayStats.offensiveRating) * 0.1 +
                          homeStats.differential * 0.5 - awayStats.differential * 0.5;

    // Total points calculation
    const predictedTotal = (homeStats.avgPointsFor + awayStats.avgPointsFor +
                           homeStats.avgPointsAgainst + awayStats.avgPointsAgainst) / 2 +
                          (homeStats.pace + awayStats.pace) / 2 * 0.05;

    const probabilities: BettingProbabilities = {
      moneyline: {
        homeWinProb: normalizedHomeWinProb,
        awayWinProb: normalizedAwayWinProb,
      },
      spread: {
        homeCoverProb: 0, // Will be calculated when spread is provided
        awayCoverProb: 0,
        expectedMargin,
      },
      total: {
        overProb: 0, // Will be calculated when total line is provided
        underProb: 0,
        predictedTotal,
      },
    };

    return probabilities;
  }, [homeStats, awayStats]);
}

export function calculateSpreadProbabilities(
  expectedMargin: number,
  spread: number,
  sd: number = 10
): { homeCoverProb: number; awayCoverProb: number } {
  const normalCdf = (x: number): number => {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  };

  const z = (expectedMargin - spread) / sd;
  const homeCoverProb = normalCdf(z);
  const awayCoverProb = 1 - homeCoverProb;

  return { homeCoverProb, awayCoverProb };
}

export function calculateTotalProbabilities(
  predictedTotal: number,
  line: number,
  sd: number = 12
): { overProb: number; underProb: number } {
  const normalCdf = (x: number): number => {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  };

  const z = (predictedTotal - line) / sd;
  const overProb = normalCdf(z);
  const underProb = 1 - overProb;

  return { overProb, underProb };
}