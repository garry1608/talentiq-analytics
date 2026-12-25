import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Briefcase, Clock, Sparkles, TrendingUp, Users, Award, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useChartPalette } from '../lib/theme';
import { DEPARTMENTS, PIPELINE_STAGES } from '../lib/utils';
import type { Company, OverviewAnalytics } from '../types';
import { Card, KpiCard, PageHeader } from '../components/ui/Card';
import { ChartCard, ChartTooltip } from '../components/ui/ChartCard';
import { Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ErrorState, LoadingGrid } from '../components/ui/States';

export function DashboardPage() {
  const palette = useChartPalette();
  const [data, setData] = useState<OverviewAnalytics | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [department, setDepartment] = useState('All');
  const [companyId, setCompanyId] = useState('All');
  const [stage, setStage] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (department !== 'All') qs.set('department', department);
      if (companyId !== 'All') qs.set('companyId', companyId);
      if (stage !== 'All') qs.set('stage', stage);
      const [overview, comps] = await Promise.all([
        apiFetch<OverviewAnalytics>(`/api/analytics/overview?${qs.toString()}`),
        companies.length ? Promise.resolve(companies) : apiFetch<Company[]>('/api/companies'),
      ]);
      setData(overview);
      if (!companies.length) setCompanies(comps);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [department, companyId, stage]);

  const sparkApps = data?.monthlyTrends.map((m) => m.applications) || [];
  const sparkHires = data?.monthlyTrends.map((m) => m.hired) || [];
  const sparkOffers = data?.monthlyTrends.map((m) => m.offers) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Executive Overview"
        title="Recruitment overview."
        description="A clear perspective on your talent pipeline and hiring performance."
        actions={
          <Link to="/app/reports">
            <Button variant="secondary" size="sm">
              <Download className="w-3.5 h-3.5" />
              Export Report
            </Button>
          </Link>
        }
      />

      {/* Filter Bar */}
      <Card className="p-3.5 flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-44">
          <Select
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            options={DEPARTMENTS.map((d) => ({ label: d === 'All' ? 'All departments' : d, value: d }))}
          />
        </div>
        <div className="w-full sm:w-52">
          <Select
            label="Partner Company"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            options={[
              { label: 'All companies', value: 'All' },
              ...companies.map((c) => ({ label: c.name, value: c.id })),
            ]}
          />
        </div>
        <div className="w-full sm:w-40">
          <Select
            label="Pipeline Stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            options={[
              { label: 'All stages', value: 'All' },
              ...PIPELINE_STAGES.map((s) => ({ label: s, value: s })),
            ]}
          />
        </div>
        {(department !== 'All' || companyId !== 'All' || stage !== 'All') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setDepartment('All'); setCompanyId('All'); setStage('All'); }}
          >
            Reset filters
          </Button>
        )}
      </Card>

      {loading ? (
        <LoadingGrid />
      ) : error || !data ? (
        <ErrorState message={error || 'No analytics data returned.'} onRetry={loadData} />
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="Total Applications"
              value={data.kpis.totalApplications}
              trend={`${data.kpis.hiredCount} hired`}
              sublabel="in selection"
              icon={<Users className="w-4 h-4" strokeWidth={1.6} />}
              sparkData={sparkApps}
            />
            <KpiCard
              label="Active Candidate Pool"
              value={data.kpis.totalCandidates}
              trend={`${data.kpis.openJobs} open roles`}
              sublabel={`across ${data.kpis.totalCompanies} firms`}
              icon={<Briefcase className="w-4 h-4" strokeWidth={1.6} />}
              sparkData={sparkOffers}
            />
            <KpiCard
              label="Average Match Score"
              value={`${data.kpis.avgMatch}%`}
              trend={`${data.kpis.offerAcceptanceRate}% offer accept`}
              trendPositive={data.kpis.offerAcceptanceRate >= 55}
              icon={<Award className="w-4 h-4" strokeWidth={1.6} />}
              sparkData={sparkHires}
            />
            <KpiCard
              label="Median Time-to-Hire"
              value={data.kpis.avgTimeToHire ? `${data.kpis.avgTimeToHire}d` : '—'}
              trend="Target ≤ 30d"
              trendPositive={data.kpis.avgTimeToHire <= 32}
              sublabel="from application"
              icon={<Clock className="w-4 h-4" strokeWidth={1.6} />}
            />
          </div>

          {/* Editorial Feature Insight Panel */}
          <div className="grain-surface rounded-[6px] border border-[#3A3B3D] text-[#F6F5F0] p-6 sm:p-7">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#83BD99] mb-2.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Dynamic Pipeline Insight
                </div>
                <h2 className="font-serif text-[26px] sm:text-[30px] leading-[1.15] font-normal text-[#F6F5F0]">
                  {data.insight.headline}
                </h2>
                <p className="text-sm text-[#C0C0B9] mt-2.5 leading-relaxed">
                  {data.insight.summary}
                </p>
                <div className="flex flex-wrap gap-2 mt-4">
                  {data.insight.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[4px] border border-[#4A4C4F] bg-[#303133] px-2.5 py-1 text-[11px] text-[#E6E4DA]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="shrink-0 flex lg:flex-col gap-2">
                <Link to="/app/copilot">
                  <Button variant="accent" size="sm" className="w-full">Ask Copilot</Button>
                </Link>
                <Link to="/app/skill-gaps">
                  <Button variant="ghostLight" size="sm" className="w-full">
                    Inspect Gaps
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Primary Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <ChartCard
              title="Hiring Trends"
              subtitle="Monthly applications, interviews, and completed hires (2026)"
              className="lg:col-span-8"
              action={<Badge tone="sage">Live SQLite</Badge>}
            >
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.monthlyTrends}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                    <Area type="monotone" dataKey="applications" name="Applications" stroke={palette.colors[0]} fill={palette.colors[0]} fillOpacity={0.07} strokeWidth={2} />
                    <Area type="monotone" dataKey="interviews" name="Interviews" stroke={palette.colors[3]} fill={palette.colors[3]} fillOpacity={0.12} strokeWidth={1.6} strokeDasharray="4 3" />
                    <Area type="monotone" dataKey="hired" name="Hired" stroke={palette.colors[1]} fill={palette.colors[1]} fillOpacity={0.22} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Application Statuses"
              subtitle="Distribution across current pipeline stages"
              className="lg:col-span-4"
            >
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.statusCounts.filter((s) => s.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {data.statusCounts.filter((s) => s.value > 0).map((_, i) => (
                        <Cell key={i} fill={palette.colors[i % palette.colors.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Secondary Charts Row: Funnel + Department Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard
              title="Recruitment Funnel"
              subtitle="Cumulative conversion reaching each milestone"
            >
              <div className="space-y-3.5 pt-2">
                {data.funnel.map((step, i) => (
                  <div key={step.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{step.stage}</span>
                      <span className="tabular-nums text-ink-2">
                        <strong className="text-ink">{step.count}</strong> · {step.pct}%
                      </span>
                    </div>
                    <div className="h-6 w-full rounded-[4px] bg-surface-2 overflow-hidden border border-line/60">
                      <div
                        className="h-full transition-all duration-500 rounded-[3px]"
                        style={{
                          width: `${Math.max(step.pct, step.count > 0 ? 4 : 0)}%`,
                          backgroundColor: i === 4 ? palette.colors[1] : i === 0 ? palette.colors[0] : palette.colors[4],
                          opacity: i === 0 ? 0.92 : 0.85,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard
              title="Department Performance"
              subtitle="Application volume vs. completed hires by function"
            >
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.departmentPerformance} barGap={4}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="department" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="applications" name="Applications" fill={palette.colors[0]} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="hired" name="Hired" fill={palette.colors[1]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Tertiary Row: Company Performance, Skill Demand, Salary Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <ChartCard
              title="Company Performance"
              subtitle="Applications across partner organizations"
            >
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.companyPerformance} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="company" tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={82} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="applications" name="Apps" fill={palette.colors[0]} radius={[0, 3, 3, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Skill Demand vs. Supply"
              subtitle="Top requested capabilities"
            >
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.skillDemand.slice(0, 6)} barGap={3}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="skill" tick={{ fill: palette.axis, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={42} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={24} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="demand" name="Demand" fill={palette.colors[5]} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="supply" name="Supply" fill={palette.colors[1]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Salary Distribution"
              subtitle="Compensation bands across pipeline"
            >
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.salaryDistribution}>
                    <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="range" tick={{ fill: palette.axis, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-16} textAnchor="end" height={40} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={24} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Candidates" fill={palette.colors[3]} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
