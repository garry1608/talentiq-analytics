import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AlertTriangle, BrainCircuit } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useChartPalette } from '../lib/theme';
import type { PredictiveAnalytics } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { ChartCard, ChartTooltip } from '../components/ui/ChartCard';
import { Badge, stageTone } from '../components/ui/Badge';
import { ErrorState, LoadingGrid } from '../components/ui/States';

export function PredictiveAnalyticsPage() {
  const palette = useChartPalette();
  const [data, setData] = useState<PredictiveAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await apiFetch<PredictiveAnalytics>('/api/analytics/predictive'));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Statistical Modeling"
        title="Predictive analytics."
        description="Transparent regression forecasts, offer acceptance propensity scores, and model diagnostics computed directly from SQLite."
      />

      {loading ? (
        <LoadingGrid />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load models'} onRetry={load} />
      ) : (
        <>
          {/* Explicit Synthetic Data Notice */}
          <div className="rounded-[6px] border border-warning/40 bg-warning/10 p-4 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-ink uppercase tracking-[0.08em]">Synthetic Demonstration Dataset Notice</p>
              <p className="text-ink-2 mt-1">{data.noticeText}</p>
            </div>
          </div>

          {/* Model Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.models.map((m) => (
              <Card key={m.name} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <BrainCircuit className="w-4 h-4 text-accent-text" strokeWidth={1.6} />
                    <Badge tone="sage">{m.status}</Badge>
                  </div>
                  <h3 className="font-serif text-2xl leading-tight text-ink">{m.name}</h3>
                  <p className="text-[11px] text-ink-muted mt-1">{m.algorithm}</p>
                  <p className="text-xs text-ink-2 mt-3 leading-relaxed">{m.description}</p>
                </div>
                <div className="pt-3 border-t border-line flex items-end justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">{m.metricLabel}</p>
                    <p className="text-xl font-semibold tabular-nums text-ink">{m.metricValue}</p>
                  </div>
                  <span className="text-[11px] text-ink-muted tabular-nums">n = {m.sampleSize}</span>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <ChartCard
              title="6-Month Application Volume Forecast"
              subtitle="Historical actuals (H2 2026) and OLS projection with residual band (H1 2027)"
              className="lg:col-span-8"
            >
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data.forecast}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="period" tick={{ fill: palette.axis, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area type="monotone" dataKey="upper" name="Upper Band" stroke="none" fill={palette.colors[1]} fillOpacity={0.14} />
                    <Line type="monotone" dataKey="actual" name="Actual Apps" stroke={palette.colors[0]} strokeWidth={2.2} dot={{ r: 3.5 }} connectNulls={false} />
                    <Line type="monotone" dataKey="predicted" name="OLS Forecast" stroke={palette.colors[1]} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Feature Importance"
              subtitle="Relative weights in Offer Acceptance Scorer"
              className="lg:col-span-4"
            >
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.featureImportance} layout="vertical" margin={{ left: 6 }}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fill: palette.axis, fontSize: 10 }} axisLine={false} tickLine={false} unit="%" />
                    <YAxis type="category" dataKey="feature" tick={{ fill: palette.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={118} />
                    <Tooltip content={<ChartTooltip formatter={(v: number) => `${v}%`} />} />
                    <Bar dataKey="weight" name="Weight" fill={palette.colors[0]} radius={[0, 3, 3, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-line">
              <h3 className="font-serif text-2xl text-ink">Active Offer Acceptance Propensity</h3>
              <p className="text-xs text-ink-muted mt-0.5">Candidates currently in Interview or Offer stage</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4 text-right">Match</th>
                    <th className="py-3 px-4 text-right">Est. Probability</th>
                    <th className="py-3 px-4">Risk Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.acceptancePredictions.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-2/40">
                      <td className="py-3 px-4 font-medium text-ink">{p.candidate_name}</td>
                      <td className="py-3 px-4 text-xs text-ink-2">{p.job_title}</td>
                      <td className="py-3 px-4"><Badge tone={stageTone(p.stage)}>{p.stage}</Badge></td>
                      <td className="py-3 px-4 text-xs text-ink-2">{p.source}</td>
                      <td className="py-3 px-4 text-right text-xs tabular-nums">{p.match_score}%</td>
                      <td className="py-3 px-4 text-right text-xs tabular-nums font-semibold text-ink">{p.probability}%</td>
                      <td className="py-3 px-4"><Badge tone={stageTone(p.riskLevel)}>{p.riskLevel}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
