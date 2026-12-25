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
import { formatCurrency } from '../lib/utils';
import type { WorkforceAnalytics } from '../types';
import { Card, KpiCard, PageHeader } from '../components/ui/Card';
import { ChartCard, ChartTooltip } from '../components/ui/ChartCard';
import { ErrorState, LoadingGrid } from '../components/ui/States';

export function WorkforceAnalyticsPage() {
  const palette = useChartPalette();
  const [data, setData] = useState<WorkforceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await apiFetch<WorkforceAnalytics>('/api/analytics/workforce'));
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
        eyebrow="Workforce Composition"
        title="Workforce analytics."
        description="Distribution of talent supply, open headcount allocation, tenure bands, and geographic footprint."
      />

      {loading ? (
        <LoadingGrid />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard label="Total Talent Pool" value={data.totalTalentPool} sublabel="active & archived" />
            <KpiCard label="Open Seats" value={data.totalOpenSeats} sublabel="requisition demand" />
            <KpiCard label="Avg Expected Pay" value={formatCurrency(data.avgExpectedSalary)} sublabel="annual USD" />
            <KpiCard label="Avg Experience" value={`${data.avgExperience} yrs`} sublabel="seniority baseline" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Talent Pool vs. Open Seats" subtitle="Department capacity comparison">
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.departmentBreakdown} barGap={4}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="department" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="talentPool" name="Talent Pool" fill={palette.colors[0]} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="openSeats" name="Open Seats" fill={palette.colors[1]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Experience Distribution" subtitle="Candidate count by tenure band">
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.experienceBands}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="band" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Candidates" fill={palette.colors[3]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-7 overflow-hidden">
              <div className="px-5 py-4 border-b border-line">
                <h3 className="font-serif text-2xl text-ink">Compensation Benchmarks by Department</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4 text-right">Pool</th>
                      <th className="py-3 px-4 text-right">Open Seats</th>
                      <th className="py-3 px-4 text-right">Avg Exp</th>
                      <th className="py-3 px-4 text-right">Avg Expected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line tabular-nums">
                    {data.departmentBreakdown.map((d) => (
                      <tr key={d.department} className="hover:bg-surface-2/40">
                        <td className="py-3 px-4 font-medium text-ink">{d.department}</td>
                        <td className="py-3 px-4 text-right text-ink-2">{d.talentPool}</td>
                        <td className="py-3 px-4 text-right text-ink-2">{d.openSeats}</td>
                        <td className="py-3 px-4 text-right text-ink-2">{d.avgExp} yrs</td>
                        <td className="py-3 px-4 text-right font-medium text-ink">{formatCurrency(d.avgSalary)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-5">
              <h3 className="font-serif text-2xl text-ink mb-4">Geographic Hubs</h3>
              <div className="space-y-3">
                {data.locations.map((loc) => {
                  const pct = Math.round((loc.count / Math.max(1, data.totalTalentPool)) * 100);
                  return (
                    <div key={loc.location} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-ink font-medium">{loc.location}</span>
                        <span className="text-ink-muted tabular-nums">{loc.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-[2px] bg-surface-2 overflow-hidden">
                        <div className="h-full bg-[#83BD99]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
