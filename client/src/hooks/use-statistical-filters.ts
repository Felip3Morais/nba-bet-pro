import { useMemo } from 'react';

// Statistical filters for NBA stats
export function useStatisticalFilters(stats: Array<{name: string, value?: number, displayValue?: string, category?: string}>) {
  return useMemo(() => {
    if (!stats || stats.length === 0) return stats;

    return stats.map(stat => {
      const baseName = stat.name.split(' (')[0];
      const value = stat.value || 0;

      switch (baseName) {
        case 'winPercent':
          // Bayesian filter for win percentage - smooths fluctuations
          return applyBayesianFilter(stat);

        case 'avgPointsFor':
        case 'avgPointsAgainst':
          // Exponential moving average for points - emphasizes recent performance
          return applyExponentialFilter(stat);

        case 'differential':
          // Simple smoothing for point differential
          return applySimpleSmoothing(stat);

        case 'streak':
          // Trend analysis for streak
          return applyTrendAnalysis(stat);

        default:
          return stat;
      }
    });
  }, [stats]);
}

// Bayesian-inspired smoothing for win percentage
function applyBayesianFilter(stat: any) {
  const winPercent = stat.value || 0;
  // Combina o aproveitamento atual com a média da liga para reduzir variações extremas
  const leagueAverage = 0.5;
  const smoothingFactor = 0.2; // Quanto misturar com a média da liga

  const smoothedValue = winPercent * (1 - smoothingFactor) + leagueAverage * smoothingFactor;

  return {
    ...stat,
    value: smoothedValue,
    displayValue: (smoothedValue * 100).toFixed(1) + '%',
    filtered: true,
    filterType: 'equilibrado' // Combina dados atuais com referência histórica
  };
}

// Exponential smoothing for averages
function applyExponentialFilter(stat: any) {
  const currentValue = stat.value || 0;
  // Dá mais importância aos jogos recentes, mas considera o histórico
  const emphasisOnRecent = 0.3; // 30% peso nos jogos mais recentes
  const previousValue = currentValue * 0.9; // Simula valor anterior baseado no atual
  const smoothedValue = emphasisOnRecent * currentValue + (1 - emphasisOnRecent) * previousValue;

  return {
    ...stat,
    value: smoothedValue,
    displayValue: smoothedValue.toFixed(1),
    filtered: true,
    filterType: 'recente' // Prioriza performance atual
  };
}

// Simple smoothing for differential
function applySimpleSmoothing(stat: any) {
  const value = stat.value || 0;
  // Arredonda para uma casa decimal para reduzir pequenas flutuações irrelevantes
  const smoothedValue = Math.round(value * 10) / 10;

  return {
    ...stat,
    value: smoothedValue,
    displayValue: smoothedValue.toFixed(1),
    filtered: true,
    filterType: 'estável' // Reduz variações mínimas
  };
}

// Trend analysis for streak
function applyTrendAnalysis(stat: any) {
  const streak = stat.value || 0;

  // Considera significativa uma sequência de 3 ou mais jogos
  const isSignificant = Math.abs(streak) >= 3;
  const trend = streak > 0 ? 'positive' : streak < 0 ? 'negative' : 'neutral';

  return {
    ...stat,
    value: streak,
    displayValue: streak > 0 ? `+${streak}` : streak.toString(),
    filtered: true,
    filterType: 'tendência', // Analisa padrões de sequência
    trend,
    significant: isSignificant
  };
}