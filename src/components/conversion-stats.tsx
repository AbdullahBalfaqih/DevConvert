
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ArrowDown } from 'lucide-react';

type ConversionStatsProps = {
  inputTokens: number;
  outputTokens: number;
};

export function ConversionStats({ inputTokens, outputTokens }: ConversionStatsProps) {
    if (inputTokens === 0) {
        return null;
    }
  const tokensSaved = inputTokens - outputTokens;
  const tokenReduction = inputTokens > 0 ? (tokensSaved / inputTokens) * 100 : 0;

  const stats = [
    {
      title: 'Token Reduction',
      value: `${tokenReduction.toFixed(0)}%`,
      isPrimary: true,
    },
    {
      title: 'Tokens Saved',
      value: tokensSaved,
    },
    {
      title: 'Final Tokens',
      value: outputTokens,
       isGreen: true,
    },
  ];

  return (
    <Card className="shadow-lg border-2 border-foreground/10 my-4">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl text-center">Conversion Statistics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-center">
          {stats.map((stat) => (
            <div key={stat.title} className="flex flex-col gap-1 p-4 rounded-lg bg-secondary/50">
              <h4 className="text-sm font-medium text-muted-foreground">{stat.title}</h4>
              <p
                className={`text-4xl font-bold tracking-tighter ${
                  stat.isPrimary ? 'text-primary' : ''
                } ${
                    stat.isGreen ? 'text-green-500' : ''
                }`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
