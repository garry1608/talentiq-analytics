import {
  computeOverviewAnalytics,
  computeSkillGapAnalytics,
  computePredictiveAnalytics,
  computeWorkforceAnalytics,
} from './analytics.js';
import { getDbDriver, queryOne } from './db.js';

export async function answerCopilotQuery(question) {
  const q = String(question || '').toLowerCase();
  const [overview, skills, workforce] = await Promise.all([
    computeOverviewAnalytics(),
    computeSkillGapAnalytics(),
    computeWorkforceAnalytics(),
  ]);
  const driverLabel = getDbDriver() === 'postgres' ? 'Neon PostgreSQL' : 'SQLite';

  if (q.includes('skill') || q.includes('gap') || q.includes('shortage') || q.includes('demand')) {
    const topGaps = [...skills.skillsSummary].filter((s) => s.demand > 0).sort((a, b) => b.gap - a.gap).slice(0, 5);
    return {
      title: 'Skill Gap & Demand Summary',
      answer: `Across active requisitions, average skill coverage stands at ${skills.avgCoverage}%. The sharpest supply pressure is on ${topGaps[0]?.skill || 'core technical skills'} (${topGaps[0]?.demand || 0} open requirements vs. ${topGaps[0]?.supply || 0} available candidates). Focusing sourcing campaigns and internal upskilling on the top three gaps below will reduce screening bottlenecks.`,
      metrics: [
        { label: 'Avg Skill Coverage', value: `${skills.avgCoverage}%` },
        { label: 'Critical Gaps', value: String(skills.skillsSummary.filter((s) => s.severity === 'Critical').length) },
        { label: 'Tracked Skills', value: String(skills.skillsSummary.length) },
      ],
      table: {
        columns: ['Skill', 'Demand', 'Supply', 'Status'],
        rows: topGaps.map((g) => [g.skill, String(g.demand), String(g.supply), g.severity]),
      },
      sourceNote: `Computed live from active jobs and non-archived candidate skill arrays in ${driverLabel}.`,
    };
  }

  if (q.includes('funnel') || q.includes('conversion') || q.includes('stage') || q.includes('pipeline')) {
    const hired = overview.funnel.find((f) => f.stage === 'Hired');
    const offer = overview.funnel.find((f) => f.stage === 'Offer');
    return {
      title: 'Recruitment Funnel Analysis',
      answer: `Out of ${overview.kpis.totalApplications} total applications, ${offer?.count || 0} reached the Offer stage (${offer?.pct || 0}%) and ${hired?.count || 0} converted to Hired (${hired?.pct || 0}%). Your offer acceptance rate currently measures ${overview.kpis.offerAcceptanceRate}%, with an average candidate match score of ${overview.kpis.avgMatch}%.`,
      metrics: [
        { label: 'Applications', value: String(overview.kpis.totalApplications) },
        { label: 'Offer Acceptance', value: `${overview.kpis.offerAcceptanceRate}%` },
        { label: 'Median Time-to-Hire', value: `${overview.kpis.avgTimeToHire}d` },
      ],
      table: {
        columns: ['Stage', 'Count', 'Share of Funnel'],
        rows: overview.funnel.map((f) => [f.stage, String(f.count), `${f.pct}%`]),
      },
      sourceNote: `Computed live from the applications table in ${driverLabel}.`,
    };
  }

  if (q.includes('salary') || q.includes('compensation') || q.includes('pay') || q.includes('budget')) {
    return {
      title: 'Compensation Benchmarks',
      answer: `Average expected compensation across the ${workforce.totalTalentPool}-candidate talent pool is $${workforce.avgExpectedSalary.toLocaleString()}. Senior technical tracks (Engineering and Data & AI) command the upper quartile bands.`,
      metrics: [
        { label: 'Avg Expected Salary', value: `$${workforce.avgExpectedSalary.toLocaleString()}` },
        { label: 'Avg Experience', value: `${workforce.avgExperience} yrs` },
        { label: 'Open Seats', value: String(workforce.totalOpenSeats) },
      ],
      table: {
        columns: ['Department', 'Avg Salary', 'Avg Exp', 'Open Seats'],
        rows: workforce.departmentBreakdown.map((d) => [d.department, `$${d.avgSalary.toLocaleString()}`, `${d.avgExp}y`, String(d.openSeats)]),
      },
      sourceNote: `Computed live from candidate expectations and open requisitions in ${driverLabel}.`,
    };
  }

  if (q.includes('source') || q.includes('channel') || q.includes('referral') || q.includes('linkedin')) {
    const top = overview.sourceEffectiveness[0];
    return {
      title: 'Sourcing Channel Effectiveness',
      answer: `${top?.source || 'Direct'} leads hiring efficiency with a ${top?.hireRate || 0}% hire rate and ${top?.avgMatch || 0}% average match score. Diversifying outreach beyond top volume channels helps preserve pipeline resilience.`,
      metrics: [
        { label: 'Top Channel', value: top?.source || '—' },
        { label: 'Top Hire Rate', value: `${top?.hireRate || 0}%` },
        { label: 'Active Channels', value: String(overview.sourceEffectiveness.length) },
      ],
      table: {
        columns: ['Source', 'Applications', 'Hired', 'Hire Rate'],
        rows: overview.sourceEffectiveness.map((s) => [s.source, String(s.applications), String(s.hired), `${s.hireRate}%`]),
      },
      sourceNote: `Computed live by joining applications with candidate sourcing metadata in ${driverLabel}.`,
    };
  }

  if (q.includes('predict') || q.includes('forecast') || q.includes('risk') || q.includes('offer')) {
    const pred = await computePredictiveAnalytics();
    const atRisk = pred.acceptancePredictions.filter((x) => x.riskLevel === 'At Risk' || x.riskLevel === 'Moderate').slice(0, 4);
    const nextQuarter = pred.forecast.filter((f) => f.actual === null).slice(0, 3);
    const projTotal = nextQuarter.reduce((s, f) => s + f.predicted, 0);
    return {
      title: 'Forecast & Offer Acceptance Risk',
      answer: `Based on the ordinary least squares regression over the 2026 cohort, projected application volume for the next three months totals approximately ${projTotal} applications. ${atRisk.length} active pipeline candidates currently score as Moderate or At Risk for offer acceptance.`,
      metrics: [
        { label: '3-Mo Projection', value: String(projTotal) },
        { label: 'Model R²', value: pred.models[0].metricValue.split('/')[0].trim() },
        { label: 'Watchlist Count', value: String(atRisk.length) },
      ],
      table: {
        columns: ['Candidate', 'Role', 'Acceptance Prob.', 'Risk'],
        rows: (atRisk.length ? atRisk : pred.acceptancePredictions.slice(0, 4)).map((p) => [p.candidate_name, p.job_title, `${p.probability}%`, p.riskLevel]),
      },
      sourceNote: 'Statistical estimate on seeded 2026 demonstration dataset.',
    };
  }

  if (q.includes('company') || q.includes('companies') || q.includes('partner') || q.includes('department')) {
    return {
      title: 'Department & Partner Overview',
      answer: `${overview.kpis.totalCompanies} partner organizations currently hold ${overview.kpis.openJobs} open requisitions. ${overview.departmentPerformance[0]?.department || 'Engineering'} represents the highest application throughput.`,
      metrics: [
        { label: 'Partner Companies', value: String(overview.kpis.totalCompanies) },
        { label: 'Open Roles', value: String(overview.kpis.openJobs) },
        { label: 'Total Hires', value: String(overview.kpis.hiredCount) },
      ],
      table: {
        columns: ['Department', 'Applications', 'Hired', 'Avg TTH'],
        rows: overview.departmentPerformance.map((d) => [d.department, String(d.applications), String(d.hired), d.avgTimeToHire ? `${d.avgTimeToHire}d` : '—']),
      },
      sourceNote: `Computed live from department and partner company joins in ${driverLabel}.`,
    };
  }

  const recentJobs = Number((await queryOne(`SELECT COUNT(*) as cnt FROM jobs WHERE status = 'Open'`))?.cnt || 0);
  return {
    title: 'Executive Talent Snapshot',
    answer: `TalentIQ currently tracks ${overview.kpis.totalCandidates} candidates, ${recentJobs} open requisitions across ${overview.kpis.totalCompanies} partner companies, and ${overview.kpis.totalApplications} applications. Overall average match score is ${overview.kpis.avgMatch}% with a ${overview.kpis.offerAcceptanceRate}% offer acceptance rate and ${overview.kpis.avgTimeToHire}-day average time-to-hire. Ask me about skill gaps, funnel conversion, compensation benchmarks, sourcing channels, or predictive risk.`,
    metrics: [
      { label: 'Candidates', value: String(overview.kpis.totalCandidates) },
      { label: 'Open Roles', value: String(recentJobs) },
      { label: 'Hires', value: String(overview.kpis.hiredCount) },
      { label: 'Avg Match', value: `${overview.kpis.avgMatch}%` },
    ],
    table: {
      columns: ['Department', 'Apps', 'Hired', 'Match Score'],
      rows: overview.departmentPerformance.slice(0, 5).map((d) => [d.department, String(d.applications), String(d.hired), `${d.avgMatch}%`]),
    },
    sourceNote: `All figures queried live from the TalentIQ ${driverLabel} database.`,
  };
}
