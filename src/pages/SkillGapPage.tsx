import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { useChartPalette } from '../lib/theme';
import type { SkillGapAnalytics } from '../types';
import { Card, KpiCard, PageHeader } from '../components/ui/Card';
import { ChartCard, ChartTooltip } from '../components/ui/ChartCard';
import { Badge, stageTone } from '../components/ui/Badge';
import { ErrorState, LoadingGrid } from '../components/ui/States';

export function SkillGapPage() {
  const palette = useChartPalette();
  const [data, setData] = useState<SkillGapAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await apiFetch<SkillGapAnalytics>('/api/analytics/skill-gaps'));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const heatColor = (demand: number, supply: number) => {
    if (demand === 0 && supply === 0) return 'bg-surface-2/40 text-ink-muted';
    if (demand === 0) return 'bg-[#83BD99]/10 text-ink-2';
    const ratio = supply / demand;
    if (ratio < 0.8) return 'bg-[#B96F59]/25 text-ink font-semibold';
    if (ratio < 1.5) return 'bg-[#A97A3F]/20 text-ink';
    return 'bg-[#83BD99]/28 text-ink';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Capability Intelligence"
        title="Skill gap analytics."
        description="Compare active requisition requirements against non-archived candidate supply across every department."
      />

      {loading ? (
        <LoadingGrid />
      ) : error || !data ? (
        <ErrorState message={error || 'No skill data'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard label="Average Coverage" value={`${data.avgCoverage}%`} sublabel="bench readiness" />
            <KpiCard label="Tracked Skills" value={data.skillsSummary.length} sublabel="across roles & pool" />
            <KpiCard label="Critical Gaps" value={data.skillsSummary.filter((s) => s.severity === 'Critical').length} trendPositive={false} trend="Needs sourcing" />
            <KpiCard label="Healthy Bench" value={data.skillsSummary.filter((s) => s.severity === 'Healthy').length} sublabel="well-covered skills" />
          </div>

          <ChartCard title="Demand vs. Supply (Top 12 Skills)" subtitle="Seat demand from active requisitions vs. available candidate profiles">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.skillsSummary.slice(0, 12)} barGap={3}>
                  <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="skill" tick={{ fill: palette.axis, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={48} />
                  <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="demand" name="Role Demand" fill={palette.colors[0]} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="supply" name="Candidate Supply" fill={palette.colors[1]} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Department x Skill Heatmap */}
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-sans text-[15px] font-semibold text-ink">Department × Skill Coverage Heatmap</h3>
                <p className="text-xs text-ink-muted">Each cell shows Supply / Demand ratio</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-ink-2">
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-[2px] bg-[#B96F59]/30" /> Deficit</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-[2px] bg-[#A97A3F]/25" /> Tight</span>
                <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-[2px] bg-[#83BD99]/30" /> Healthy</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-[11px] tabular-nums">
                <thead>
                  <tr>
                    <th className="py-2 px-3 text-left font-medium uppercase tracking-[0.08em] text-ink-2 bg-surface-2/60 border border-line">Dept</th>
                    {data.heatmapColumns.map((col) => (
                      <th key={col} className="py-2 px-2 font-medium text-ink-2 bg-surface-2/60 border border-line whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.heatmap.map((row) => (
                    <tr key={row.department}>
                      <td className="py-2.5 px-3 text-left font-medium text-ink border border-line whitespace-nowrap bg-surface">
                        {row.department}
                      </td>
                      {row.cells.map((cell) => (
                        <td key={cell.skill} className={`py-2.5 px-2 border border-line ${heatColor(cell.demand, cell.supply)}`}>
                          {cell.demand === 0 && cell.supply === 0 ? '—' : `${cell.supply}/${cell.demand}`}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recommendations.map((rec) => (
              <Card key={rec.skill} className="p-5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-2xl text-ink">{rec.skill}</h4>
                  <Badge tone={stageTone(rec.severity)}>{rec.severity}</Badge>
                </div>
                <p className="text-sm text-ink-2 leading-relaxed">{rec.action}</p>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
