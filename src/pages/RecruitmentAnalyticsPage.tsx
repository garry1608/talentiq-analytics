import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { useChartPalette } from '../lib/theme';
import type { OverviewAnalytics } from '../types';
import { Card, KpiCard, PageHeader } from '../components/ui/Card';
import { ChartCard, ChartTooltip } from '../components/ui/ChartCard';
import { ErrorState, LoadingGrid } from '../components/ui/States';

export function RecruitmentAnalyticsPage() {
  const palette = useChartPalette();
  const [data, setData] = useState<OverviewAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await apiFetch<OverviewAnalytics>('/api/analytics/overview'));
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
        eyebrow="Deep Dive"
        title="Recruitment analytics."
        description="Channel conversion economics, cycle velocity, and stage-to-stage throughput across functions."
      />

      {loading ? (
        <LoadingGrid />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard label="Total Throughput" value={data.kpis.totalApplications} sublabel="applications tracked" />
            <KpiCard label="Overall Hire Rate" value={`${Math.round((data.kpis.hiredCount / Math.max(1, data.kpis.totalApplications)) * 100)}%`} trend={`${data.kpis.hiredCount} hires`} />
            <KpiCard label="Offer Acceptance" value={`${data.kpis.offerAcceptanceRate}%`} sublabel="hired ÷ offered" />
            <KpiCard label="Median Time-to-Hire" value={`${data.kpis.avgTimeToHire}d`} sublabel="closed requisitions" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Sourcing Channel Effectiveness" subtitle="Hire rate (%) and average match score by source">
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.sourceEffectiveness} barGap={4}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="source" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="hireRate" name="Hire Rate %" fill={palette.colors[1]} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="avgMatch" name="Avg Match %" fill={palette.colors[0]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Time-to-Hire by Department" subtitle="Average days from application to signed hire">
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.departmentPerformance}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="department" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={30} unit="d" />
                    <Tooltip content={<ChartTooltip formatter={(v: number) => `${v} days`} />} />
                    <Bar dataKey="avgTimeToHire" name="Avg Days" fill={palette.colors[3]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard title="Monthly Conversion Trajectory" subtitle="Volume reaching Interview, Offer, and Hired milestones">
            <div className="h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyTrends}>
                  <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="applications" name="Applications" stroke={palette.colors[0]} strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="interviews" name="Interviews" stroke={palette.colors[4]} strokeWidth={1.8} strokeDasharray="4 3" dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="hired" name="Hired" stroke={palette.colors[1]} strokeWidth={2.2} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-line">
              <h3 className="font-serif text-2xl text-ink">Department Performance Ledger</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Applications</th>
                    <th className="py-3 px-4 text-right">Hired</th>
                    <th className="py-3 px-4 text-right">Conversion</th>
                    <th className="py-3 px-4 text-right">Avg Match</th>
                    <th className="py-3 px-4 text-right">Avg Time-to-Hire</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line tabular-nums">
                  {data.departmentPerformance.map((d) => (
                    <tr key={d.department} className="hover:bg-surface-2/40">
                      <td className="py-3 px-4 font-medium text-ink">{d.department}</td>
                      <td className="py-3 px-4 text-right text-ink-2">{d.applications}</td>
                      <td className="py-3 px-4 text-right text-accent-text font-medium">{d.hired}</td>
                      <td className="py-3 px-4 text-right text-ink">{d.conversionRate}%</td>
                      <td className="py-3 px-4 text-right text-ink-2">{d.avgMatch}%</td>
                      <td className="py-3 px-4 text-right text-ink-2">{d.avgTimeToHire ? `${d.avgTimeToHire} days` : '—'}</td>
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
