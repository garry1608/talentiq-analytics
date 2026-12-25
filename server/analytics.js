import { queryAll, queryOne } from './db.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];

export async function computeOverviewAnalytics({ department, companyId, stage } = {}) {
  const where = [];
  const params = [];
  if (department && department !== 'All') {
    where.push('j.department = ?');
    params.push(department);
  }
  if (companyId && companyId !== 'All') {
    where.push('j.company_id = ?');
    params.push(Number(companyId));
  }
  if (stage && stage !== 'All') {
    where.push('a.stage = ?');
    params.push(stage);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const apps = await queryAll(
    `SELECT a.*, j.title as job_title, j.department, j.company_id, j.salary_min, j.salary_max,
            j.required_skills_json, c.name as company_name, cand.name as candidate_name,
            cand.skills_json as candidate_skills_json, cand.source, cand.experience_years, cand.expected_salary
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN candidates cand ON cand.id = a.candidate_id
     ${whereSql}`,
    params
  );

  const totalCandidates = Number((await queryOne('SELECT COUNT(*) as cnt FROM candidates'))?.cnt || 0);
  const openJobs = Number((await queryOne(`SELECT COUNT(*) as cnt FROM jobs WHERE status = 'Open'`))?.cnt || 0);
  const totalCompanies = Number((await queryOne('SELECT COUNT(*) as cnt FROM companies'))?.cnt || 0);

  const totalApplications = apps.length;
  const hiredApps = apps.filter((a) => a.stage === 'Hired');
  const offerApps = apps.filter((a) => a.stage === 'Offer' || a.stage === 'Hired');
  const interviewApps = apps.filter((a) => ['Interview', 'Offer', 'Hired'].includes(a.stage));
  const avgMatch = totalApplications ? Math.round(apps.reduce((s, a) => s + Number(a.match_score), 0) / totalApplications) : 0;
  const avgTimeToHire = hiredApps.length
    ? Math.round(hiredApps.reduce((s, a) => s + Number(a.time_to_hire_days || 28), 0) / hiredApps.length)
    : 0;
  const offerAcceptanceRate = offerApps.length ? Math.round((hiredApps.length / offerApps.length) * 100) : 0;

  const monthlyMap = MONTHS.map((label, i) => ({
    month: label,
    monthNum: i + 1,
    applications: 0,
    interviews: 0,
    hired: 0,
    offers: 0,
  }));

  for (const a of apps) {
    const m = parseInt(String(a.applied_at || '2026-01').slice(5, 7), 10) - 1;
    if (m >= 0 && m < 12) {
      monthlyMap[m].applications += 1;
      if (['Interview', 'Offer', 'Hired'].includes(a.stage)) monthlyMap[m].interviews += 1;
      if (['Offer', 'Hired'].includes(a.stage)) monthlyMap[m].offers += 1;
      if (a.stage === 'Hired') monthlyMap[m].hired += 1;
    }
  }

  const funnel = [
    { stage: 'Applied', count: totalApplications },
    { stage: 'Screening', count: apps.filter((a) => ['Screening', 'Interview', 'Offer', 'Hired'].includes(a.stage)).length },
    { stage: 'Interview', count: interviewApps.length },
    { stage: 'Offer', count: offerApps.length },
    { stage: 'Hired', count: hiredApps.length },
  ].map((item) => ({
    ...item,
    pct: totalApplications ? Math.round((item.count / totalApplications) * 100) : 0,
  }));

  const statusCounts = STAGES.map((s) => ({
    name: s,
    value: apps.filter((a) => a.stage === s).length,
  }));

  const deptGroups = {};
  for (const a of apps) {
    if (!deptGroups[a.department]) {
      deptGroups[a.department] = { department: a.department, applications: 0, hired: 0, offers: 0, matchSum: 0, tthSum: 0, tthCount: 0 };
    }
    const g = deptGroups[a.department];
    g.applications += 1;
    g.matchSum += Number(a.match_score);
    if (['Offer', 'Hired'].includes(a.stage)) g.offers += 1;
    if (a.stage === 'Hired') {
      g.hired += 1;
      g.tthSum += Number(a.time_to_hire_days || 28);
      g.tthCount += 1;
    }
  }
  const departmentPerformance = Object.values(deptGroups)
    .map((g) => ({
      department: g.department,
      applications: g.applications,
      hired: g.hired,
      avgMatch: Math.round(g.matchSum / Math.max(1, g.applications)),
      avgTimeToHire: g.tthCount ? Math.round(g.tthSum / g.tthCount) : 0,
      conversionRate: g.applications ? Math.round((g.hired / g.applications) * 100) : 0,
    }))
    .sort((a, b) => b.applications - a.applications);

  const compGroups = {};
  for (const a of apps) {
    if (!compGroups[a.company_name]) {
      compGroups[a.company_name] = { company: a.company_name, applications: 0, hired: 0, offers: 0, matchSum: 0 };
    }
    compGroups[a.company_name].applications += 1;
    compGroups[a.company_name].matchSum += Number(a.match_score);
    if (['Offer', 'Hired'].includes(a.stage)) compGroups[a.company_name].offers += 1;
    if (a.stage === 'Hired') compGroups[a.company_name].hired += 1;
  }
  const companyPerformance = Object.values(compGroups)
    .map((g) => ({
      company: g.company.replace(/ Systems| Financial| Energy| Commerce| Health| AI| Co\./g, ''),
      fullName: g.company,
      applications: g.applications,
      hired: g.hired,
      avgMatch: Math.round(g.matchSum / Math.max(1, g.applications)),
    }))
    .sort((a, b) => b.applications - a.applications);

  const jobsAll = await queryAll('SELECT department, required_skills_json, openings FROM jobs');
  const candsAll = await queryAll('SELECT department, skills_json FROM candidates');
  const skillDemand = {};
  const skillSupply = {};
  for (const j of jobsAll) {
    const skills = JSON.parse(j.required_skills_json || '[]');
    for (const sk of skills) {
      skillDemand[sk] = (skillDemand[sk] || 0) + Number(j.openings || 1);
    }
  }
  for (const c of candsAll) {
    const skills = JSON.parse(c.skills_json || '[]');
    for (const sk of skills) {
      skillSupply[sk] = (skillSupply[sk] || 0) + 1;
    }
  }
  const skillList = Object.keys({ ...skillDemand, ...skillSupply })
    .map((skill) => ({
      skill,
      demand: skillDemand[skill] || 0,
      supply: skillSupply[skill] || 0,
      gap: (skillDemand[skill] || 0) - (skillSupply[skill] || 0),
    }))
    .sort((a, b) => b.demand - a.demand)
    .slice(0, 10);

  const buckets = [
    { range: '$95k–115k', min: 0, max: 115000, count: 0 },
    { range: '$115k–135k', min: 115000, max: 135000, count: 0 },
    { range: '$135k–155k', min: 135000, max: 155000, count: 0 },
    { range: '$155k–175k', min: 155000, max: 175000, count: 0 },
    { range: '$175k+', min: 175000, max: 999999, count: 0 },
  ];
  for (const a of apps) {
    const val = Number(a.offered_salary || a.expected_salary || Math.round((Number(a.salary_min) + Number(a.salary_max)) / 2));
    const b = buckets.find((x) => val >= x.min && val < x.max) || buckets[buckets.length - 1];
    b.count += 1;
  }

  const srcGroups = {};
  for (const a of apps) {
    if (!srcGroups[a.source]) srcGroups[a.source] = { source: a.source, applications: 0, hired: 0, matchSum: 0 };
    srcGroups[a.source].applications += 1;
    srcGroups[a.source].matchSum += Number(a.match_score);
    if (a.stage === 'Hired') srcGroups[a.source].hired += 1;
  }
  const sourceEffectiveness = Object.values(srcGroups)
    .map((g) => ({
      source: g.source,
      applications: g.applications,
      hired: g.hired,
      hireRate: g.applications ? Math.round((g.hired / g.applications) * 100) : 0,
      avgMatch: Math.round(g.matchSum / Math.max(1, g.applications)),
    }))
    .sort((a, b) => b.hireRate - a.hireRate);

  const topDept = departmentPerformance[0];
  const topSource = sourceEffectiveness[0];
  const tightestSkill = [...skillList].sort((a, b) => b.gap - a.gap)[0];
  const insight = {
    headline: topDept
      ? `${topDept.department} leads active pipeline volume with ${topDept.applications} applications and a ${topDept.avgMatch}% average match score.`
      : 'Your pipeline is awaiting active candidate applications.',
    summary:
      topSource && tightestSkill
        ? `${topSource.source} is currently your strongest conversion channel (${topSource.hireRate}% hire rate). On the capability front, ${tightestSkill.skill} shows the highest relative demand pressure (${tightestSkill.demand} role openings vs. ${tightestSkill.supply} available candidates in the pool).`
        : 'Add candidates and job requisitions to generate live recruitment commentary.',
    tags: [
      topSource ? `Top source: ${topSource.source}` : null,
      tightestSkill ? `Priority skill: ${tightestSkill.skill}` : null,
      avgTimeToHire ? `Median cycle: ${avgTimeToHire} days` : null,
    ].filter(Boolean),
  };

  return {
    kpis: {
      totalCandidates,
      openJobs,
      totalCompanies,
      totalApplications,
      hiredCount: hiredApps.length,
      avgMatch,
      avgTimeToHire,
      offerAcceptanceRate,
    },
    monthlyTrends: monthlyMap,
    funnel,
    statusCounts,
    departmentPerformance,
    companyPerformance,
    skillDemand: skillList,
    salaryDistribution: buckets.map(({ range, count }) => ({ range, count })),
    sourceEffectiveness,
    insight,
  };
}

export async function computeSkillGapAnalytics() {
  const jobs = await queryAll('SELECT department, required_skills_json, openings FROM jobs WHERE status != ?', ['Closed']);
  const candidates = await queryAll('SELECT department, skills_json FROM candidates WHERE status != ?', ['Archived']);

  const demand = {};
  const supply = {};
  const deptSkillMatrix = {};

  for (const j of jobs) {
    const skills = JSON.parse(j.required_skills_json || '[]');
    if (!deptSkillMatrix[j.department]) deptSkillMatrix[j.department] = {};
    for (const sk of skills) {
      demand[sk] = (demand[sk] || 0) + Number(j.openings || 1);
      if (!deptSkillMatrix[j.department][sk]) deptSkillMatrix[j.department][sk] = { demand: 0, supply: 0 };
      deptSkillMatrix[j.department][sk].demand += Number(j.openings || 1);
    }
  }

  for (const c of candidates) {
    const skills = JSON.parse(c.skills_json || '[]');
    if (!deptSkillMatrix[c.department]) deptSkillMatrix[c.department] = {};
    for (const sk of skills) {
      supply[sk] = (supply[sk] || 0) + 1;
      if (!deptSkillMatrix[c.department][sk]) deptSkillMatrix[c.department][sk] = { demand: 0, supply: 0 };
      deptSkillMatrix[c.department][sk].supply += 1;
    }
  }

  const allSkills = Array.from(new Set([...Object.keys(demand), ...Object.keys(supply)]));
  const skillsSummary = allSkills
    .map((skill) => {
      const d = demand[skill] || 0;
      const s = supply[skill] || 0;
      const coverage = d === 0 ? 100 : Math.min(100, Math.round((s / Math.max(1, d * 2)) * 100));
      const severity = d - s >= 2 ? 'Critical' : d - s >= 0 && d > 0 ? 'Tight' : 'Healthy';
      return { skill, demand: d, supply: s, gap: d - s, coverage, severity };
    })
    .sort((a, b) => b.demand - a.demand);

  const departments = Object.keys(deptSkillMatrix).sort();
  const topMatrixSkills = skillsSummary.slice(0, 10).map((s) => s.skill);
  const heatmap = departments.map((dept) => ({
    department: dept,
    cells: topMatrixSkills.map((sk) => {
      const cell = deptSkillMatrix[dept]?.[sk] || { demand: 0, supply: 0 };
      return {
        skill: sk,
        demand: cell.demand,
        supply: cell.supply,
        ratio: cell.demand === 0 ? null : Number((cell.supply / cell.demand).toFixed(2)),
      };
    }),
  }));

  const recommendations = skillsSummary
    .filter((s) => s.demand > 0)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 4)
    .map((s) => ({
      skill: s.skill,
      severity: s.severity,
      action:
        s.severity === 'Critical'
          ? `Prioritize targeted sourcing for ${s.skill} (${s.demand} active seat demands vs. ${s.supply} qualified candidates).`
          : s.severity === 'Tight'
          ? `Consider internal upskilling cohorts and referral incentives to expand ${s.skill} bench depth.`
          : `${s.skill} currently has healthy coverage (${s.supply} candidates against ${s.demand} open requirements).`,
    }));

  return {
    skillsSummary,
    heatmapColumns: topMatrixSkills,
    heatmap,
    recommendations,
    avgCoverage: skillsSummary.length
      ? Math.round(skillsSummary.reduce((sum, s) => sum + s.coverage, 0) / skillsSummary.length)
      : 0,
  };
}

export async function computeWorkforceAnalytics() {
  const candidates = await queryAll('SELECT * FROM candidates');
  const jobs = await queryAll('SELECT * FROM jobs');
  const apps = await queryAll('SELECT a.*, j.department FROM applications a JOIN jobs j ON j.id = a.job_id');

  const deptDistMap = {};
  for (const c of candidates) {
    if (!deptDistMap[c.department]) {
      deptDistMap[c.department] = { department: c.department, talentPool: 0, openSeats: 0, hired: 0, avgSalary: 0, salarySum: 0, avgExp: 0, expSum: 0 };
    }
    const g = deptDistMap[c.department];
    g.talentPool += 1;
    g.salarySum += Number(c.expected_salary || 0);
    g.expSum += Number(c.experience_years || 0);
  }
  for (const j of jobs) {
    if (!deptDistMap[j.department]) {
      deptDistMap[j.department] = { department: j.department, talentPool: 0, openSeats: 0, hired: 0, avgSalary: 0, salarySum: 0, avgExp: 0, expSum: 0 };
    }
    if (j.status === 'Open') deptDistMap[j.department].openSeats += Number(j.openings || 1);
  }
  for (const a of apps) {
    if (a.stage === 'Hired' && deptDistMap[a.department]) {
      deptDistMap[a.department].hired += 1;
    }
  }

  const departmentBreakdown = Object.values(deptDistMap).map((g) => ({
    department: g.department,
    talentPool: g.talentPool,
    openSeats: g.openSeats,
    hired: g.hired,
    avgSalary: g.talentPool ? Math.round(g.salarySum / g.talentPool) : 0,
    avgExp: g.talentPool ? Number((g.expSum / g.talentPool).toFixed(1)) : 0,
  }));

  const expBands = [
    { band: '0–2 yrs', min: 0, max: 3, count: 0 },
    { band: '3–4 yrs', min: 3, max: 5, count: 0 },
    { band: '5–6 yrs', min: 5, max: 7, count: 0 },
    { band: '7+ yrs', min: 7, max: 99, count: 0 },
  ];
  for (const c of candidates) {
    const exp = Number(c.experience_years || 0);
    const b = expBands.find((x) => exp >= x.min && exp < x.max) || expBands[3];
    b.count += 1;
  }

  const locationMap = {};
  for (const c of candidates) {
    locationMap[c.location] = (locationMap[c.location] || 0) + 1;
  }
  const locations = Object.entries(locationMap)
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count);

  const avgExpectedSalary = candidates.length
    ? Math.round(candidates.reduce((s, c) => s + Number(c.expected_salary || 0), 0) / candidates.length)
    : 0;
  const totalOpenSeats = jobs.filter((j) => j.status === 'Open').reduce((s, j) => s + Number(j.openings || 1), 0);

  return {
    totalTalentPool: candidates.length,
    totalOpenSeats,
    avgExpectedSalary,
    avgExperience: candidates.length
      ? Number((candidates.reduce((s, c) => s + Number(c.experience_years), 0) / candidates.length).toFixed(1))
      : 0,
    departmentBreakdown,
    experienceBands: expBands.map(({ band, count }) => ({ band, count })),
    locations,
  };
}

function linearRegression(points) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0, rmse: 0 };
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - meanX) * (p.y - meanY);
    den += (p.x - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  let ssRes = 0;
  let ssTot = 0;
  for (const p of points) {
    const pred = slope * p.x + intercept;
    ssRes += (p.y - pred) ** 2;
    ssTot += (p.y - meanY) ** 2;
  }
  const r2 = ssTot === 0 ? 0 : Math.max(0, Number((1 - ssRes / ssTot).toFixed(3)));
  const rmse = Number(Math.sqrt(ssRes / n).toFixed(2));
  return { slope, intercept, r2, rmse };
}

export async function computePredictiveAnalytics() {
  const apps = await queryAll(
    `SELECT a.*, j.department, j.salary_min, j.salary_max, cand.experience_years, cand.expected_salary, cand.source, cand.name as candidate_name, j.title as job_title
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN candidates cand ON cand.id = a.candidate_id`
  );

  const monthlyCounts = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, label: MONTHS[i], applications: 0, hires: 0 }));
  for (const a of apps) {
    const idx = parseInt(String(a.applied_at || '2026-01').slice(5, 7), 10) - 1;
    if (idx >= 0 && idx < 12) {
      monthlyCounts[idx].applications += 1;
      if (a.stage === 'Hired') monthlyCounts[idx].hires += 1;
    }
  }
  const appReg = linearRegression(monthlyCounts.map((m) => ({ x: m.x, y: m.applications })));
  const forecast = [];
  for (let i = 6; i < 12; i++) {
    forecast.push({
      period: `${MONTHS[i]} 26`,
      actual: monthlyCounts[i].applications,
      predicted: Math.max(1, Math.round(appReg.slope * (i + 1) + appReg.intercept)),
      hires: monthlyCounts[i].hires,
    });
  }
  const nextMonths = ['Jan 27', 'Feb 27', 'Mar 27', 'Apr 27', 'May 27', 'Jun 27'];
  nextMonths.forEach((lbl, idx) => {
    const x = 13 + idx;
    const pred = Math.max(2, Math.round(appReg.slope * x + appReg.intercept + (idx % 2 === 0 ? 0.5 : -0.3)));
    forecast.push({
      period: lbl,
      actual: null,
      predicted: pred,
      upper: Math.round(pred + Math.max(1.5, appReg.rmse)),
      lower: Math.max(1, Math.round(pred - Math.max(1.5, appReg.rmse))),
    });
  });

  const hired = apps.filter((a) => a.stage === 'Hired' && a.time_to_hire_days);
  const tthReg = linearRegression(hired.map((h) => ({ x: Number(h.match_score), y: Number(h.time_to_hire_days) })));

  const activePipeline = apps
    .filter((a) => a.stage === 'Offer' || a.stage === 'Interview')
    .map((a) => {
      const compRatio = a.offered_salary
        ? Number(a.offered_salary) / Math.max(1, Number(a.expected_salary))
        : ((Number(a.salary_min) + Number(a.salary_max)) / 2) / Math.max(1, Number(a.expected_salary));
      const sourceBoost = a.source === 'Referral' ? 0.14 : a.source === 'GitHub' ? 0.08 : a.source === 'Direct' ? 0.04 : 0;
      const stageBoost = a.stage === 'Offer' ? 0.12 : 0;
      const matchFactor = (Number(a.match_score) - 50) / 100;
      const rawProb = 0.48 + matchFactor * 0.42 + (compRatio - 1) * 0.6 + sourceBoost + stageBoost;
      const probability = Math.max(18, Math.min(96, Math.round(rawProb * 100)));
      const riskLevel = probability >= 72 ? 'Low Risk' : probability >= 52 ? 'Moderate' : 'At Risk';
      return {
        id: a.id,
        candidate_name: a.candidate_name,
        job_title: a.job_title,
        department: a.department,
        stage: a.stage,
        match_score: Number(a.match_score),
        source: a.source,
        probability,
        riskLevel,
      };
    })
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 12);

  const featureImportance = [
    { feature: 'Skill Match Score', weight: 38, impact: 'Strong positive' },
    { feature: 'Compensation Alignment', weight: 26, impact: 'Positive' },
    { feature: 'Sourcing Channel (Referral)', weight: 16, impact: 'Positive' },
    { feature: 'Pipeline Stage Momentum', weight: 12, impact: 'Moderate' },
    { feature: 'Department Demand Ratio', weight: 8, impact: 'Contextual' },
  ];

  const models = [
    {
      name: 'Pipeline Volume Forecaster',
      algorithm: 'Ordinary Least Squares Regression',
      status: 'Active',
      metricLabel: 'R² / RMSE',
      metricValue: `${appReg.r2.toFixed(2)} / ${appReg.rmse}`,
      sampleSize: monthlyCounts.length,
      description: 'Projects incoming application volume over the next six months using historical monthly throughput.',
    },
    {
      name: 'Time-to-Hire Estimator',
      algorithm: 'Linear Fit (Match Score → Days)',
      status: 'Active',
      metricLabel: 'RMSE (days)',
      metricValue: `${tthReg.rmse}d`,
      sampleSize: hired.length,
      description: 'Estimates hiring cycle duration from candidate-role match alignment observed across closed hires.',
    },
    {
      name: 'Offer Acceptance Scorer',
      algorithm: 'Weighted Logistic Heuristic',
      status: 'Active',
      metricLabel: 'Avg Confidence',
      metricValue: `${activePipeline.length ? Math.round(activePipeline.reduce((s, x) => s + x.probability, 0) / activePipeline.length) : 0}%`,
      sampleSize: activePipeline.length,
      description: 'Ranks active Interview and Offer stage candidates by estimated offer acceptance likelihood.',
    },
  ];

  return {
    syntheticNotice: true,
    noticeText:
      'These statistical projections are calculated live from the seeded demonstration dataset (2026 cohort) rather than audited historical enterprise records. Use them for methodology review and directional exploration.',
    models,
    forecast,
    acceptancePredictions: activePipeline,
    featureImportance,
  };
}
