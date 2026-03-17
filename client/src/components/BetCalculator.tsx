import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { TrendingUp, TrendingDown, Target, Calculator } from 'lucide-react';
import { useBettingCalculations, calculateSpreadProbabilities, calculateTotalProbabilities, type TeamStats } from '../hooks/use-betting-calculations';

interface BetCalculatorProps {
  homeTeam: { name: string; stats: TeamStats | null };
  awayTeam: { name: string; stats: TeamStats | null };
}

export function BetCalculator({ homeTeam, awayTeam }: BetCalculatorProps) {
  const [spreadLine, setSpreadLine] = useState<string>('3.5');
  const [totalLine, setTotalLine] = useState<string>('227.5');

  const baseProbabilities = useBettingCalculations(homeTeam.stats, awayTeam.stats);

  const spreadProbabilities = baseProbabilities ? calculateSpreadProbabilities(
    baseProbabilities.spread.expectedMargin,
    parseFloat(spreadLine) || 3.5
  ) : null;

  const totalProbabilities = baseProbabilities ? calculateTotalProbabilities(
    baseProbabilities.total.predictedTotal,
    parseFloat(totalLine) || 227.5
  ) : null;

  if (!baseProbabilities) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Calculadora de Palpites
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Carregue os stats dos times para calcular palpites.
          </p>
        </CardContent>
      </Card>
    );
  }

  const formatProbability = (prob: number) => `${(prob * 100).toFixed(1)}%`;

  const getRecommendation = (prob: number, threshold: number = 0.55) => {
    if (prob > threshold) return { label: 'Recomendado', color: 'bg-green-500' };
    if (prob > 0.5) return { label: 'Considerar', color: 'bg-yellow-500' };
    return { label: 'Evitar', color: 'bg-red-500' };
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="w-5 h-5" />
          Calculadora de Palpites: {homeTeam.name} vs {awayTeam.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Moneyline */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Target className="w-4 h-4" />
            Moneyline (Vencedor)
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{homeTeam.name}</span>
                <Badge className={getRecommendation(baseProbabilities.moneyline.homeWinProb).color}>
                  {getRecommendation(baseProbabilities.moneyline.homeWinProb).label}
                </Badge>
              </div>
              <div className="text-2xl font-bold text-primary">
                {formatProbability(baseProbabilities.moneyline.homeWinProb)}
              </div>
              <p className="text-sm text-muted-foreground">
                Baseado em Pythagorean + Elo + Streak
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{awayTeam.name}</span>
                <Badge className={getRecommendation(baseProbabilities.moneyline.awayWinProb).color}>
                  {getRecommendation(baseProbabilities.moneyline.awayWinProb).label}
                </Badge>
              </div>
              <div className="text-2xl font-bold text-primary">
                {formatProbability(baseProbabilities.moneyline.awayWinProb)}
              </div>
              <p className="text-sm text-muted-foreground">
                Baseado em Pythagorean + Elo + Streak
              </p>
            </div>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-white to-transparent" />

        {/* Spread */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Spread (Diferença de Pontos)
          </h3>
          <div className="flex items-center gap-2">
            <Label htmlFor="spread-line">Linha:</Label>
            <Input
              id="spread-line"
              type="number"
              step="0.5"
              value={spreadLine}
              onChange={(e) => setSpreadLine(e.target.value)}
              className="w-24"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{homeTeam.name} -{spreadLine}</span>
                {spreadProbabilities && (
                  <Badge className={getRecommendation(spreadProbabilities.homeCoverProb).color}>
                    {getRecommendation(spreadProbabilities.homeCoverProb).label}
                  </Badge>
                )}
              </div>
              {spreadProbabilities && (
                <div className="text-2xl font-bold text-primary">
                  {formatProbability(spreadProbabilities.homeCoverProb)}
                </div>
              )}
              <p className="text-sm text-muted-foreground">
                Margem esperada: {baseProbabilities.spread.expectedMargin.toFixed(1)} pts
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{awayTeam.name} +{spreadLine}</span>
                {spreadProbabilities && (
                  <Badge className={getRecommendation(spreadProbabilities.awayCoverProb).color}>
                    {getRecommendation(spreadProbabilities.awayCoverProb).label}
                  </Badge>
                )}
              </div>
              {spreadProbabilities && (
                <div className="text-2xl font-bold text-primary">
                  {formatProbability(spreadProbabilities.awayCoverProb)}
                </div>
              )}
              <p className="text-sm text-muted-foreground">
                Margem esperada: {(-baseProbabilities.spread.expectedMargin).toFixed(1)} pts
              </p>
            </div>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-white to-transparent" />

        {/* Total */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <TrendingDown className="w-4 h-4" />
            Total (Pontos Totais)
          </h3>
          <div className="flex items-center gap-2">
            <Label htmlFor="total-line">Linha:</Label>
            <Input
              id="total-line"
              type="number"
              step="0.5"
              value={totalLine}
              onChange={(e) => setTotalLine(e.target.value)}
              className="w-24"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">Over {totalLine}</span>
                {totalProbabilities && (
                  <Badge className={getRecommendation(totalProbabilities.overProb).color}>
                    {getRecommendation(totalProbabilities.overProb).label}
                  </Badge>
                )}
              </div>
              {totalProbabilities && (
                <div className="text-2xl font-bold text-primary">
                  {formatProbability(totalProbabilities.overProb)}
                </div>
              )}
              <p className="text-sm text-muted-foreground">
                Total previsto: {baseProbabilities.total.predictedTotal.toFixed(1)} pts
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">Under {totalLine}</span>
                {totalProbabilities && (
                  <Badge className={getRecommendation(totalProbabilities.underProb).color}>
                    {getRecommendation(totalProbabilities.underProb).label}
                  </Badge>
                )}
              </div>
              {totalProbabilities && (
                <div className="text-2xl font-bold text-primary">
                  {formatProbability(totalProbabilities.underProb)}
                </div>
              )}
              <p className="text-sm text-muted-foreground">
                Total previsto: {baseProbabilities.total.predictedTotal.toFixed(1)} pts
              </p>
            </div>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-white to-transparent" />

        {/* Indicadores Usados */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Indicadores Utilizados (11)</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            <div>Win %: {homeTeam.stats?.winPercent.toFixed(3)} / {awayTeam.stats?.winPercent.toFixed(3)}</div>
            <div>Pts For: {homeTeam.stats?.avgPointsFor.toFixed(1)} / {awayTeam.stats?.avgPointsFor.toFixed(1)}</div>
            <div>Pts Against: {homeTeam.stats?.avgPointsAgainst.toFixed(1)} / {awayTeam.stats?.avgPointsAgainst.toFixed(1)}</div>
            <div>Differential: {homeTeam.stats?.differential.toFixed(1)} / {awayTeam.stats?.differential.toFixed(1)}</div>
            <div>Streak: {homeTeam.stats?.streak} / {awayTeam.stats?.streak}</div>
            <div>Pace: {homeTeam.stats?.pace.toFixed(1)} / {awayTeam.stats?.pace.toFixed(1)}</div>
            <div>Off Rating: {homeTeam.stats?.offensiveRating.toFixed(1)} / {awayTeam.stats?.offensiveRating.toFixed(1)}</div>
            <div>Def Rating: {homeTeam.stats?.defensiveRating.toFixed(1)} / {awayTeam.stats?.defensiveRating.toFixed(1)}</div>
            <div>Total Pts For: {homeTeam.stats?.pointsFor} / {awayTeam.stats?.pointsFor}</div>
            <div>Total Pts Against: {homeTeam.stats?.pointsAgainst} / {awayTeam.stats?.pointsAgainst}</div>
            <div>Games: {homeTeam.stats?.gamesPlayed} / {awayTeam.stats?.gamesPlayed}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}