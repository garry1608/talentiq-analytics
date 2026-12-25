import {
  computeOverviewAnalytics,
  computePredictiveAnalytics,
  computeSkillGapAnalytics,
  computeWorkforceAnalytics,
} from './analytics.js';
import { getDbDriver, queryAll, queryOne } from './db.js';

function parseArr(str) {
  try {
    const v = JSON.parse(str || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function getDriverLabel() {
  return getDbDriver() === 'postgres' ? 'Neon PostgreSQL' : 'SQLite';
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s&/+.@-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isPureGreeting(q) {
  const clean = q.replace(/[!.?,]+/g, '').trim();
  if (/^(h+i+|h+e+y+|h+e+l+l+o+|howdy|hola|namaste|yo|sup|hiya|greetings|gm|gn|good\s+(morning|afternoon|evening|day))(\s+(there|copilot|talentiq|ai|bot|agent|team|friend|everyone))?$/i.test(clean)) {
    return true;
  }
  return false;
}

function isSmallTalk(q) {
  if (/\b(how\s+(are|r)\s+(you|u)|how\s+is\s+it\s+going|what'?s\s+up|wassup)\b/.test(q)) return 'checkin';
  if (/\b(who\s+are\s+you|what\s+are\s+you|your\s+name|introduce\s+yourself|about\s+yourself)\b/.test(q)) return 'identity';
  if (/\b(what\s+can\s+you\s+do|help|capabilities|commands|how\s+to\s+use|features|guide\s+me)\b/.test(q)) return 'help';
  if (/\b(thank\s*you|thanks|thx|ty|appreciate\s+it|great\s+job|awesome|nice\s+work|cool|perfect|got\s+it)\b/.test(q)) return 'thanks';
  if (/\b(bye|goodbye|see\s+you|cya|take\s+care|exit|quit)\b/.test(q)) return 'bye';
  return null;
}

function detectDepartments(q, allDepts) {
  const found = [];
  const aliases = [
    { name: 'Data & AI', patterns: ['data & ai', 'data and ai', 'data science', 'machine learning', 'ai team', 'analytics', 'ml '] },
    { name: 'Engineering', patterns: ['engineering', 'software', 'dev team', 'backend', 'frontend', 'engineers'] },
    { name: 'Product', patterns: ['product management', 'product team', 'product', 'pm team'] },
    { name: 'Design', patterns: ['design', 'ux', 'ui team', 'designers'] },
    { name: 'Operations', patterns: ['operations', 'ops', 'people ops', 'program mgmt'] },
    { name: 'Finance', patterns: ['finance', 'fp&a', 'financial', 'risk'] },
  ];
  for (const a of aliases) {
    if (allDepts.includes(a.name) && a.patterns.some((p) => q.includes(p))) {
      if (!found.includes(a.name)) found.push(a.name);
    }
  }
  for (const d of allDepts) {
    if (q.includes(d.toLowerCase()) && !found.includes(d)) found.push(d);
  }
  return found;
}

function detectCompanies(q, companies) {
  return companies.filter((c) => {
    const full = c.name.toLowerCase();
    const firstWord = full.split(/\s+/)[0];
    return q.includes(full) || (firstWord.length >= 4 && new RegExp(`\\b${firstWord}\\b`, 'i').test(q));
  });
}

function detectSkills(q, skillNames) {
  const hits = [];
  for (const sk of skillNames) {
    const low = sk.toLowerCase();
    const escaped = low.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (re.test(q)) hits.push(sk);
  }
  return hits.sort((a, b) => b.length - a.length);
}

function detectCandidate(q, candidates) {
  for (const c of candidates) {
    const full = c.name.toLowerCase();
    if (q.includes(full)) return c;
    const parts = full.split(/\s+/);
    if (parts[0]?.length >= 4 && parts[1]?.length >= 4 && q.includes(parts[0]) && q.includes(parts[1])) {
      return c;
    }
  }
  return null;
}

function detectStage(q) {
  if (/\bhired\b|\baccepted\b|\bclosed hires?\b/.test(q)) return 'Hired';
  if (/\boffer(s|ed|ing)?\b/.test(q) && !/acceptance|forecast|predict|risk|scorer|probab/.test(q)) return 'Offer';
  if (/\binterview(s|ing)?\b/.test(q)) return 'Interview';
  if (/\bscreening\b|\bscreened\b/.test(q)) return 'Screening';
  if (/\brejected\b|\bdeclined\b/.test(q)) return 'Rejected';
  if (/\bapplied\b/.test(q)) return 'Applied';
  return null;
}

async function buildLiveContextSnapshot() {
  const [overview, skills, workforce, predictive, companies, jobs, candidates] = await Promise.all([
    computeOverviewAnalytics(),
    computeSkillGapAnalytics(),
    computeWorkforceAnalytics(),
    computePredictiveAnalytics(),
    queryAll('SELECT id, name, industry, location, size, status FROM companies ORDER BY name ASC'),
    queryAll(
      `SELECT j.id, j.title, j.department, j.location, j.salary_min, j.salary_max, j.openings, j.status, j.required_skills_json, c.name AS company_name
       FROM jobs j JOIN companies c ON c.id = j.company_id`
    ),
    queryAll(
      `SELECT id, name, department, location, "current_role" AS current_role, experience_years, expected_salary, source, skills_json, rating, status
       FROM candidates ORDER BY rating DESC LIMIT 50`
    ),
  ]);

  return {
    kpis: overview.kpis,
    funnel: overview.funnel,
    departments: overview.departmentPerformance,
    sources: overview.sourceEffectiveness,
    topSkillGaps: [...skills.skillsSummary].filter((s) => s.demand > 0).sort((a, b) => b.gap - a.gap).slice(0, 10),
    avgSkillCoverage: skills.avgCoverage,
    workforce: {
      totalTalentPool: workforce.totalTalentPool,
      totalOpenSeats: workforce.totalOpenSeats,
      avgExpectedSalary: workforce.avgExpectedSalary,
      avgExperience: workforce.avgExperience,
      departmentBreakdown: workforce.departmentBreakdown,
      locations: workforce.locations.slice(0, 8),
    },
    predictive: {
      models: predictive.models,
      nextQuarterForecast: predictive.forecast.filter((f) => f.actual === null).slice(0, 3),
      atRiskOffers: predictive.acceptancePredictions.filter((p) => p.riskLevel !== 'Low Risk').slice(0, 6),
    },
    companies: companies.map((c) => `${c.name} (${c.industry}, ${c.location}, ${c.status})`),
    openJobsSample: jobs.filter((j) => j.status === 'Open').slice(0, 18).map((j) => ({
      title: j.title,
      company: j.company_name,
      dept: j.department,
      location: j.location,
      salary: `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k`,
      skills: parseArr(j.required_skills_json),
    })),
    topCandidatesSample: candidates.slice(0, 15).map((c) => ({
      name: c.name,
      role: c.current_role,
      dept: c.department,
      exp: c.experience_years,
      rating: c.rating,
      salary: c.expected_salary,
      status: c.status,
      skills: parseArr(c.skills_json),
    })),
  };
}

async function tryGeminiAnswer(question, history, userName, driverLabel) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const model = (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim();
  const context = await buildLiveContextSnapshot();
  const firstName = String(userName || '').trim().split(/\s+/)[0] || 'there';

  const systemInstruction = [
    `You are TalentIQ Copilot, a warm, sharp, conversational AI recruitment & workforce analytics assistant inside TalentIQ Analytics.`,
    `The signed-in user's first name is "${firstName}".`,
    `ALWAYS respond naturally and concisely to greetings, small talk, follow-ups, comparisons, and analytical questions.`,
    `- For greetings ("hi", "hello", "hey"), small talk, thanks, or off-topic chat: respond warmly and briefly WITHOUT dumping KPI tables or executive snapshots.`,
    `- For analytical or data questions: answer strictly using the live database JSON below. NEVER invent, guess, or fabricate metrics.`,
    `- Return ONLY a valid JSON object matching this exact schema (no markdown fences):`,
    `{"title": "short 2-5 word heading", "answer": "natural conversational reply (1-4 sentences)", "metrics": [{"label": "...", "value": "..."}], "table": {"columns": ["..."], "rows": [["..."]]}, "suggestions": ["3 short clickable follow-up prompts"]}`,
    `Omit "metrics" and "table" (or set them to null) when they are not helpful (e.g., greetings, thanks, casual chat).`,
    `LIVE DATABASE CONTEXT (${driverLabel}):\n${JSON.stringify(context)}`,
  ].join('\n');

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && (m.text || m.answer))
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.text || m.answer).slice(0, 1200) }],
        }))
    : [];

  const contents = [
    ...safeHistory,
    { role: 'user', parts: [{ text: String(question).slice(0, 2000) }] },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    if (!res.ok) return null;
    const payload = await res.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    const parsed = JSON.parse(rawText);
    if (!parsed?.answer) return null;
    return {
      title: String(parsed.title || 'TalentIQ Copilot'),
      answer: String(parsed.answer),
      metrics: Array.isArray(parsed.metrics) && parsed.metrics.length ? parsed.metrics.slice(0, 4) : undefined,
      table: parsed.table && Array.isArray(parsed.table.columns) && Array.isArray(parsed.table.rows) && parsed.table.rows.length
        ? parsed.table
        : undefined,
      suggestions: Array.isArray(parsed.suggestions) && parsed.suggestions.length ? parsed.suggestions.slice(0, 4) : undefined,
      sourceNote: `Powered by Gemini (${model}) grounded in live ${driverLabel} data.`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function answerCopilotQuery(question, options = {}) {
  const { history = [], userName = '' } = options;
  const rawQuestion = String(question || '').trim();
  const q = normalize(rawQuestion);
  const firstName = String(userName || '').trim().split(/\s+/)[0] || '';
  const driverLabel = getDriverLabel();

  // 1. Handle pure greetings immediately with natural, friendly dialogue (no slow LLM call or static KPI dump)
  if (isPureGreeting(q)) {
    const todMatch = q.match(/good\s+(morning|afternoon|evening)/i);
    const greetWord = todMatch
      ? `Good ${todMatch[1].toLowerCase()}`
      : getTimeGreeting();
    const namePart = firstName ? `, ${firstName}` : '';
    const reply = pickRandom([
      `${greetWord}${namePart}! I'm TalentIQ Copilot — glad you're here. Ask me anything about your hiring pipeline, skill gaps, candidates, open roles, or compensation benchmarks, and I'll pull live numbers straight from ${driverLabel}.`,
      `Hey${namePart}! What can I help you explore today? I can look up specific candidates or companies, compare departments, check skill shortages, or forecast offer acceptance risk in real time.`,
      `Hi${namePart}! Ready whenever you are. You can chat naturally with me — try asking about a department like Engineering, a specific skill like SQL, or a quick funnel summary.`,
    ]);
    return {
      title: 'Hello from TalentIQ Copilot',
      answer: reply,
      suggestions: [
        'Give me an executive overview',
        'What are our biggest skill gaps?',
        'Compare Engineering vs Data & AI',
        'Who are the top candidates right now?',
      ],
      sourceNote: `Connected to live ${driverLabel} · Ready for questions.`,
    };
  }

  // 2. Handle conversational small talk / identity / help / thanks / goodbye
  const smallTalk = isSmallTalk(q);
  if (smallTalk === 'checkin') {
    return {
      title: 'Doing Great!',
      answer: `Doing well${firstName ? `, ${firstName}` : ''} — and ${driverLabel} is live and ready. What recruitment or workforce question is on your mind today?`,
      suggestions: [
        'Show pipeline funnel conversion',
        'Which sourcing channel converts best?',
        'List open remote jobs',
      ],
      sourceNote: `TalentIQ Copilot · Live ${driverLabel}`,
    };
  }
  if (smallTalk === 'identity') {
    return {
      title: 'About TalentIQ Copilot',
      answer: `I'm TalentIQ Copilot, your live recruitment and workforce analytics assistant. Instead of guessing or returning static templates, I query your active ${driverLabel} database in real time to analyze pipelines, skill shortages, compensation, candidate fit, and predictive hiring risks.${process.env.GEMINI_API_KEY ? ' I also use Gemini for richer natural-language reasoning.' : ''}`,
      suggestions: [
        'What can you do?',
        'Give me an executive overview',
        'Show top skill gaps',
      ],
      sourceNote: `TalentIQ Copilot · Connected to ${driverLabel}`,
    };
  }
  if (smallTalk === 'help') {
    return {
      title: 'How I Can Help',
      answer: `You can ask me natural questions across six live areas of your talent workspace — and even name specific departments, companies, skills, stages, or candidates directly.`,
      table: {
        columns: ['Topic', 'Example Question'],
        rows: [
          ['Executive Snapshot', 'Give me an overview of our hiring pipeline'],
          ['Department Drill-Down', 'How is Data & AI performing? / Compare Engineering vs Design'],
          ['Skill Intelligence', 'What are our biggest skill gaps? / Who knows SQL?'],
          ['Candidate & Job Lookup', 'Top candidates in Engineering / Show Kestrel Cloud roles'],
          ['Funnel & Sourcing', 'Funnel conversion rates / Best sourcing channel'],
          ['Compensation & Forecasts', 'Salary benchmarks / Offer acceptance risk'],
        ],
      },
      suggestions: [
        'How is Engineering performing?',
        'Who knows PostgreSQL?',
        'Show candidates in Offer stage',
        'What does our predictive risk look like?',
      ],
      sourceNote: `All answers are grounded in live ${driverLabel} queries.`,
    };
  }
  if (smallTalk === 'thanks') {
    return {
      title: 'Happy to Help',
      answer: pickRandom([
        `Anytime${firstName ? `, ${firstName}` : ''}! Let me know if you want to dig into another department, skill, or candidate.`,
        `You're welcome! I'm right here whenever you need another live pull from ${driverLabel}.`,
        `Glad that helped! Feel free to ask a follow-up question anytime.`,
      ]),
      suggestions: [
        'Give me a quick executive snapshot',
        'Show compensation benchmarks',
        'Who is at risk of declining an offer?',
      ],
      sourceNote: `TalentIQ Copilot · Live ${driverLabel}`,
    };
  }
  if (smallTalk === 'bye') {
    return {
      title: 'See You Soon',
      answer: `Have a great rest of your day${firstName ? `, ${firstName}` : ''}! Come back anytime you need live talent analytics.`,
      sourceNote: `TalentIQ Copilot · Live ${driverLabel}`,
    };
  }

  // 3. Try real Gemini LLM if GEMINI_API_KEY is configured (handles arbitrary multi-turn NL, reasoning & follow-ups!)
  const geminiResp = await tryGeminiAnswer(rawQuestion, history, userName, driverLabel);
  if (geminiResp) return geminiResp;

  // 4. Dynamic Local DB-Grounded Agent (multi-intent + entity lookup + follow-up context)
  const [overview, skills, workforce, companies, jobs, candidates, applications] = await Promise.all([
    computeOverviewAnalytics(),
    computeSkillGapAnalytics(),
    computeWorkforceAnalytics(),
    queryAll('SELECT * FROM companies ORDER BY name ASC'),
    queryAll(
      `SELECT j.*, c.name AS company_name,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicants_count
       FROM jobs j JOIN companies c ON c.id = j.company_id
       ORDER BY j.openings DESC, j.salary_max DESC`
    ),
    queryAll('SELECT *, "current_role" AS role_title FROM candidates ORDER BY rating DESC, experience_years DESC'),
    queryAll(
      `SELECT a.*, cand.name AS candidate_name, cand.source, cand.experience_years, cand.expected_salary,
              j.title AS job_title, j.department, c.name AS company_name
       FROM applications a
       JOIN candidates cand ON cand.id = a.candidate_id
       JOIN jobs j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       ORDER BY a.match_score DESC, a.updated_at DESC`
    ),
  ]);

  const allDepts = Array.from(new Set([...jobs.map((j) => j.department), ...candidates.map((c) => c.department)]));
  const allSkillNames = skills.skillsSummary.map((s) => s.skill);

  // Follow-up context: inherit last referenced department if user asks "what about salary?", "more", "and their hires?"
  const lastAssistantText = Array.isArray(history)
    ? [...history].reverse().find((m) => m.role === 'assistant')?.text || ''
    : '';
  let matchedDepts = detectDepartments(q, allDepts);
  const matchedCompanies = detectCompanies(q, companies);
  const matchedSkills = detectSkills(q, allSkillNames);
  const matchedCandidate = detectCandidate(q, candidates);
  const matchedStage = detectStage(q);

  if (matchedDepts.length === 0 && /\b(there|that team|this department|them|their)\b/.test(q)) {
    const inherited = detectDepartments(normalize(lastAssistantText), allDepts);
    if (inherited.length === 1) matchedDepts = inherited;
  }

  // 4a. Specific candidate lookup (e.g. "Tell me about Maya Patel")
  if (matchedCandidate) {
    const cApps = applications.filter((a) => a.candidate_id === matchedCandidate.id);
    const cSkills = parseArr(matchedCandidate.skills_json);
    return {
      title: `Candidate Profile: ${matchedCandidate.name}`,
      answer: `${matchedCandidate.name} is a ${matchedCandidate.role_title || 'candidate'} in ${matchedCandidate.department} (${matchedCandidate.location}) with ${matchedCandidate.experience_years} years of experience, rated ${Number(matchedCandidate.rating).toFixed(1)}/5. Expected compensation is $${Number(matchedCandidate.expected_salary).toLocaleString()}, and they currently hold ${cApps.length} application(s). Core skills: ${cSkills.join(', ') || 'not listed'}.`,
      metrics: [
        { label: 'Experience', value: `${matchedCandidate.experience_years} yrs` },
        { label: 'Rating', value: `${Number(matchedCandidate.rating).toFixed(1)} / 5` },
        { label: 'Expected Pay', value: `$${Math.round(matchedCandidate.expected_salary / 1000)}k` },
        { label: 'Applications', value: String(cApps.length) },
      ],
      table: cApps.length
        ? {
            columns: ['Role', 'Company', 'Stage', 'Match'],
            rows: cApps.map((a) => [a.job_title, a.company_name, a.stage, `${a.match_score}%`]),
          }
        : undefined,
      suggestions: [
        `How is ${matchedCandidate.department} performing?`,
        'Show candidates in Offer stage',
        'Who are our top candidates right now?',
      ],
      sourceNote: `Looked up live from candidates and applications in ${driverLabel}.`,
    };
  }

  // 4b. Department comparison (e.g. "Compare Engineering vs Data & AI")
  if (matchedDepts.length >= 2 || (/\bcompare|versus|\bvs\b/.test(q) && matchedDepts.length >= 2)) {
    const selected = matchedDepts.slice(0, 3);
    const rows = selected.map((dept) => {
      const perf = overview.departmentPerformance.find((d) => d.department === dept);
      const wf = workforce.departmentBreakdown.find((d) => d.department === dept);
      return [
        dept,
        String(wf?.talentPool || 0),
        String(wf?.openSeats || 0),
        String(perf?.applications || 0),
        String(perf?.hired || 0),
        perf ? `${perf.avgMatch}%` : '—',
        wf ? `$${Math.round(wf.avgSalary / 1000)}k` : '—',
      ];
    });
    const leader = [...selected].sort((a, b) => {
      const ha = overview.departmentPerformance.find((d) => d.department === a)?.hired || 0;
      const hb = overview.departmentPerformance.find((d) => d.department === b)?.hired || 0;
      return hb - ha;
    })[0];
    return {
      title: `Department Comparison: ${selected.join(' vs ')}`,
      answer: `Comparing ${selected.join(' and ')} side by side: ${leader} leads completed hires across the selected teams. The table below pulls live pool size, open seats, applications, match quality, and average expected compensation from ${driverLabel}.`,
      table: {
        columns: ['Department', 'Pool', 'Open Seats', 'Apps', 'Hired', 'Avg Match', 'Avg Pay'],
        rows,
      },
      suggestions: [
        `What are the skill gaps in ${selected[0]}?`,
        'Show sourcing channel effectiveness',
        'Which department has the fastest time-to-hire?',
      ],
      sourceNote: `Computed live across departments in ${driverLabel}.`,
    };
  }

  // 4c. Specific company lookup (e.g. "Show jobs at Kestrel Cloud Systems")
  if (matchedCompanies.length > 0) {
    const comp = matchedCompanies[0];
    const compJobs = jobs.filter((j) => j.company_id === comp.id);
    const compApps = applications.filter((a) => a.company_name === comp.name);
    const hires = compApps.filter((a) => a.stage === 'Hired').length;
    const openSeats = compJobs.filter((j) => j.status === 'Open').reduce((s, j) => s + Number(j.openings || 1), 0);
    return {
      title: `${comp.name} Snapshot`,
      answer: `${comp.name} is a ${comp.industry} partner based in ${comp.location} (${comp.size} employees, status: ${comp.status}). They currently have ${compJobs.filter((j) => j.status === 'Open').length} open requisition(s) covering ${openSeats} seat(s), with ${compApps.length} total applications and ${hires} completed hire(s).`,
      metrics: [
        { label: 'Open Roles', value: String(compJobs.filter((j) => j.status === 'Open').length) },
        { label: 'Open Seats', value: String(openSeats) },
        { label: 'Applications', value: String(compApps.length) },
        { label: 'Hires', value: String(hires) },
      ],
      table: compJobs.length
        ? {
            columns: ['Job Title', 'Department', 'Status', 'Salary Band', 'Applicants'],
            rows: compJobs.slice(0, 8).map((j) => [
              j.title,
              j.department,
              j.status,
              `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k`,
              String(j.applicants_count || 0),
            ]),
          }
        : undefined,
      suggestions: [
        'Compare all partner companies',
        'Show top candidates for open roles',
        'Give me an executive overview',
      ],
      sourceNote: `Computed live from companies, jobs, and applications in ${driverLabel}.`,
    };
  }

  // 4d. Specific skill query (e.g. "Who knows PostgreSQL?" or "SQL gap")
  if (matchedSkills.length > 0 && !/\ball skills\b|\bbiggest skill gaps?\b/.test(q)) {
    const sk = matchedSkills[0];
    const summary = skills.skillsSummary.find((s) => s.skill.toLowerCase() === sk.toLowerCase());
    const matchingCands = candidates.filter((c) =>
      parseArr(c.skills_json).some((x) => x.toLowerCase() === sk.toLowerCase())
    );
    const matchingJobs = jobs.filter(
      (j) => j.status === 'Open' && parseArr(j.required_skills_json).some((x) => x.toLowerCase() === sk.toLowerCase())
    );
    const topMatches = matchingCands.slice(0, 6);
    return {
      title: `Skill Deep Dive: ${sk}`,
      answer: `${sk} currently has ${summary?.demand || 0} open seat requirement(s) across ${matchingJobs.length} active role(s), compared with ${matchingCands.length} candidate(s) in the talent pool (${summary?.severity || 'Healthy'} status, coverage ${summary?.coverage ?? 100}%).`,
      metrics: [
        { label: 'Demand (Seats)', value: String(summary?.demand || 0) },
        { label: 'Supply (Candidates)', value: String(matchingCands.length) },
        { label: 'Coverage', value: `${summary?.coverage ?? 100}%` },
        { label: 'Status', value: summary?.severity || 'Healthy' },
      ],
      table: topMatches.length
        ? {
            columns: ['Candidate', 'Role', 'Department', 'Exp', 'Rating'],
            rows: topMatches.map((c) => [c.name, c.role_title || '—', c.department, `${c.experience_years}y`, `${Number(c.rating).toFixed(1)}`]),
          }
        : undefined,
      suggestions: [
        'What are our biggest skill gaps overall?',
        `Show open jobs requiring ${sk}`,
        'Give me an executive overview',
      ],
      sourceNote: `Computed live across candidate and job skill arrays in ${driverLabel}.`,
    };
  }

  // 4e. Stage-specific candidate list (e.g. "Who is in Offer stage?")
  if (matchedStage && /\bwho|show|list|candidates?|people|pipeline|in\s+|at\s+|stage|how many\b/.test(q)) {
    const stageApps = applications
      .filter((a) => a.stage === matchedStage && (matchedDepts.length === 0 || matchedDepts.includes(a.department)))
      .slice(0, 10);
    const avgMatch = stageApps.length
      ? Math.round(stageApps.reduce((s, a) => s + Number(a.match_score), 0) / stageApps.length)
      : 0;
    const totalInStage = applications.filter(
      (a) => a.stage === matchedStage && (matchedDepts.length === 0 || matchedDepts.includes(a.department))
    ).length;
    return {
      title: `${matchedStage} Stage${matchedDepts[0] ? ` · ${matchedDepts[0]}` : ''}`,
      answer: `There are currently ${totalInStage} application(s) in the ${matchedStage} stage${matchedDepts[0] ? ` within ${matchedDepts[0]}` : ''}${totalInStage ? `, averaging a ${avgMatch}% skill match score` : ''}.`,
      metrics: [
        { label: `${matchedStage} Count`, value: String(totalInStage) },
        { label: 'Avg Match', value: `${avgMatch}%` },
        { label: 'Share of Pipeline', value: `${Math.round((totalInStage / Math.max(1, applications.length)) * 100)}%` },
      ],
      table: stageApps.length
        ? {
            columns: ['Candidate', 'Role', 'Company', 'Match', 'Source'],
            rows: stageApps.map((a) => [a.candidate_name, a.job_title, a.company_name, `${a.match_score}%`, a.source]),
          }
        : undefined,
      suggestions: [
        'Show recruitment funnel conversion',
        'Which offers are at risk?',
        'Who are the top candidates overall?',
      ],
      sourceNote: `Filtered live from applications in ${driverLabel}.`,
    };
  }

  // 4f. Single department drill-down (when not comparing)
  if (matchedDepts.length === 1 && !/\bskill\s*gap|\bsalary|\bcompensation|\bpay|\bfunnel\b/.test(q)) {
    const dept = matchedDepts[0];
    const perf = overview.departmentPerformance.find((d) => d.department === dept);
    const wf = workforce.departmentBreakdown.find((d) => d.department === dept);
    const deptJobs = jobs.filter((j) => j.department === dept && j.status === 'Open');
    return {
      title: `${dept} Department Overview`,
      answer: `${dept} has ${wf?.talentPool || 0} candidate(s) in the talent pool, ${wf?.openSeats || 0} open seat(s) across ${deptJobs.length} active requisition(s), ${perf?.applications || 0} application(s), and ${perf?.hired || 0} completed hire(s) with an average match score of ${perf?.avgMatch || 0}%.`,
      metrics: [
        { label: 'Talent Pool', value: String(wf?.talentPool || 0) },
        { label: 'Open Seats', value: String(wf?.openSeats || 0) },
        { label: 'Hired', value: String(perf?.hired || 0) },
        { label: 'Avg Expected Pay', value: wf ? `$${Math.round(wf.avgSalary / 1000)}k` : '—' },
      ],
      table: deptJobs.length
        ? {
            columns: ['Open Role', 'Company', 'Location', 'Salary Band', 'Openings'],
            rows: deptJobs.slice(0, 6).map((j) => [
              j.title,
              j.company_name,
              j.location,
              `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k`,
              String(j.openings),
            ]),
          }
        : undefined,
      suggestions: [
        `Compare ${dept} vs Engineering`,
        `Show candidates in ${dept}`,
        'What are our biggest skill gaps?',
      ],
      sourceNote: `Computed live for ${dept} in ${driverLabel}.`,
    };
  }

  // 4g. Top candidates / talent search
  if (/\b(top|best|strongest|highest[\s-]?rated|list|show)\s+candidates?\b|\bcandidate\s+pool\b/.test(q)) {
    const filtered = matchedDepts.length
      ? candidates.filter((c) => matchedDepts.includes(c.department))
      : candidates;
    const top = filtered.slice(0, 8);
    return {
      title: `Top Candidates${matchedDepts[0] ? ` · ${matchedDepts[0]}` : ''}`,
      answer: `Here are the top ${top.length} highest-rated candidates${matchedDepts[0] ? ` in ${matchedDepts[0]}` : ''} out of ${filtered.length} tracked profile(s), sorted by rating and experience.`,
      metrics: [
        { label: 'Total in Scope', value: String(filtered.length) },
        { label: 'Avg Experience', value: `${(filtered.reduce((s, c) => s + Number(c.experience_years), 0) / Math.max(1, filtered.length)).toFixed(1)}y` },
        { label: 'Top Rating', value: top[0] ? `${Number(top[0].rating).toFixed(1)} / 5` : '—' },
      ],
      table: {
        columns: ['Candidate', 'Department', 'Role', 'Exp', 'Rating', 'Expected Pay'],
        rows: top.map((c) => [c.name, c.department, c.role_title || '—', `${c.experience_years}y`, `${Number(c.rating).toFixed(1)}`, `$${Math.round(c.expected_salary / 1000)}k`]),
      },
      suggestions: [
        'Show candidates in Offer stage',
        'Who knows Python?',
        'Give me an executive overview',
      ],
      sourceNote: `Queried live from candidates in ${driverLabel}.`,
    };
  }

  // 4h. Open jobs / remote / highest paying roles
  if (/\b(open|active|paused|closed|remote|highest[\s-]?pay\w*)\s+(jobs?|roles?|positions?|requisitions?|openings?)\b|\blist\s+jobs?\b|\bshow\s+jobs?\b/.test(q)) {
    let scoped = jobs.filter((j) =>
      /\bpaused\b/.test(q) ? j.status === 'Paused' : /\bclosed\b/.test(q) ? j.status === 'Closed' : j.status === 'Open'
    );
    if (/\bremote\b/.test(q)) scoped = scoped.filter((j) => j.location.toLowerCase().includes('remote'));
    if (/\bhighest|top\s+pay|salary\b/.test(q)) scoped = [...scoped].sort((a, b) => b.salary_max - a.salary_max);
    const totalSeats = scoped.reduce((s, j) => s + Number(j.openings || 1), 0);
    return {
      title: /\bremote\b/.test(q) ? 'Open Remote Requisitions' : /\bhighest\b/.test(q) ? 'Highest-Paying Open Roles' : 'Open Job Requisitions',
      answer: `Found ${scoped.length} matching requisition(s) representing ${totalSeats} seat(s).${scoped[0] ? ` Top listing: ${scoped[0].title} at ${scoped[0].company_name} ($${Math.round(scoped[0].salary_min / 1000)}k–$${Math.round(scoped[0].salary_max / 1000)}k).` : ''}`,
      metrics: [
        { label: 'Matching Roles', value: String(scoped.length) },
        { label: 'Total Seats', value: String(totalSeats) },
        { label: 'Max Band', value: scoped.length ? `$${Math.round(Math.max(...scoped.map((j) => j.salary_max)) / 1000)}k` : '—' },
      ],
      table: scoped.length
        ? {
            columns: ['Role', 'Company', 'Location', 'Salary Band', 'Openings'],
            rows: scoped.slice(0, 8).map((j) => [
              j.title,
              j.company_name,
              j.location,
              `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k`,
              String(j.openings),
            ]),
          }
        : undefined,
      suggestions: [
        'What are our biggest skill gaps?',
        'Show partner companies',
        'Give me an executive overview',
      ],
      sourceNote: `Queried live from jobs and companies in ${driverLabel}.`,
    };
  }

  // 4i. Skill gap summary
  if (/skill|gap|shortage|demand|supply|heatmap|competenc/.test(q)) {
    const topGaps = [...skills.skillsSummary].filter((s) => s.demand > 0).sort((a, b) => b.gap - a.gap).slice(0, 6);
    return {
      title: 'Skill Gap & Demand Summary',
      answer: `Across active requisitions, average skill coverage stands at ${skills.avgCoverage}%. The sharpest supply pressure is on ${topGaps[0]?.skill || 'core skills'} (${topGaps[0]?.demand || 0} open requirements vs. ${topGaps[0]?.supply || 0} available candidates). Focusing sourcing campaigns and internal upskilling on the critical gaps below will reduce screening bottlenecks.`,
      metrics: [
        { label: 'Avg Coverage', value: `${skills.avgCoverage}%` },
        { label: 'Critical Gaps', value: String(skills.skillsSummary.filter((s) => s.severity === 'Critical').length) },
        { label: 'Tracked Skills', value: String(skills.skillsSummary.length) },
      ],
      table: {
        columns: ['Skill', 'Demand', 'Supply', 'Gap', 'Status'],
        rows: topGaps.map((g) => [g.skill, String(g.demand), String(g.supply), String(g.gap), g.severity]),
      },
      suggestions: [
        topGaps[0] ? `Who knows ${topGaps[0].skill}?` : 'Show top candidates',
        'Compare Engineering vs Data & AI',
        'Which sourcing channel converts best?',
      ],
      sourceNote: `Computed live from active jobs and non-archived candidates in ${driverLabel}.`,
    };
  }

  // 4j. Time-to-hire / velocity
  if (/time[\s-]?to[\s-]?hire|tth|speed|fast|slow|cycle|duration|days/.test(q)) {
    const ranked = [...overview.departmentPerformance].filter((d) => d.avgTimeToHire > 0).sort((a, b) => a.avgTimeToHire - b.avgTimeToHire);
    return {
      title: 'Hiring Velocity & Time-to-Hire',
      answer: `Average time-to-hire across closed roles is ${overview.kpis.avgTimeToHire} days.${ranked[0] ? ` ${ranked[0].department} is fastest at ${ranked[0].avgTimeToHire} days, while ${ranked[ranked.length - 1].department} takes the longest at ${ranked[ranked.length - 1].avgTimeToHire} days.` : ''}`,
      metrics: [
        { label: 'Overall Avg', value: `${overview.kpis.avgTimeToHire}d` },
        { label: 'Fastest Dept', value: ranked[0] ? `${ranked[0].avgTimeToHire}d` : '—' },
        { label: 'Total Hires', value: String(overview.kpis.hiredCount) },
      ],
      table: {
        columns: ['Department', 'Avg Time-to-Hire', 'Hired', 'Conversion'],
        rows: ranked.map((d) => [d.department, `${d.avgTimeToHire} days`, String(d.hired), `${d.conversionRate}%`]),
      },
      suggestions: [
        'Show funnel conversion rates',
        'What are our biggest skill gaps?',
        'What does our predictive risk look like?',
      ],
      sourceNote: `Computed live from closed hires in ${driverLabel}.`,
    };
  }

  // 4k. Funnel / conversion / pipeline
  if (/funnel|conversion|stage|pipeline|throughput|drop[\s-]?off/.test(q)) {
    const hired = overview.funnel.find((f) => f.stage === 'Hired');
    const offer = overview.funnel.find((f) => f.stage === 'Offer');
    return {
      title: 'Recruitment Funnel Analysis',
      answer: `Out of ${overview.kpis.totalApplications} total applications, ${offer?.count || 0} reached Offer (${offer?.pct || 0}%) and ${hired?.count || 0} converted to Hired (${hired?.pct || 0}%). Offer acceptance currently stands at ${overview.kpis.offerAcceptanceRate}%, with an average match score of ${overview.kpis.avgMatch}%.`,
      metrics: [
        { label: 'Applications', value: String(overview.kpis.totalApplications) },
        { label: 'Offer Acceptance', value: `${overview.kpis.offerAcceptanceRate}%` },
        { label: 'Median TTH', value: `${overview.kpis.avgTimeToHire}d` },
      ],
      table: {
        columns: ['Stage', 'Count', 'Share of Funnel'],
        rows: overview.funnel.map((f) => [f.stage, String(f.count), `${f.pct}%`]),
      },
      suggestions: [
        'Show candidates in Offer stage',
        'Which sourcing channel converts best?',
        'Which department hires fastest?',
      ],
      sourceNote: `Computed live from applications in ${driverLabel}.`,
    };
  }

  // 4l. Compensation / salary benchmarks
  if (/salary|salaries|compensation|pay|budget|wage|earning/.test(q)) {
    return {
      title: 'Compensation Benchmarks',
      answer: `Average expected compensation across the ${workforce.totalTalentPool}-candidate talent pool is $${workforce.avgExpectedSalary.toLocaleString()}. Senior technical tracks command the highest pay bands.`,
      metrics: [
        { label: 'Avg Expected Salary', value: `$${workforce.avgExpectedSalary.toLocaleString()}` },
        { label: 'Avg Experience', value: `${workforce.avgExperience} yrs` },
        { label: 'Open Seats', value: String(workforce.totalOpenSeats) },
      ],
      table: {
        columns: ['Department', 'Avg Salary', 'Avg Exp', 'Open Seats'],
        rows: workforce.departmentBreakdown.map((d) => [d.department, `$${d.avgSalary.toLocaleString()}`, `${d.avgExp}y`, String(d.openSeats)]),
      },
      suggestions: [
        'Show highest paying open roles',
        'Compare Engineering vs Data & AI',
        'Where are our candidates located?',
      ],
      sourceNote: `Computed live from candidate expectations and open roles in ${driverLabel}.`,
    };
  }

  // 4m. Sourcing channels
  if (/source|channel|referral|linkedin|github|agency|campus|direct/.test(q)) {
    const top = overview.sourceEffectiveness[0];
    return {
      title: 'Sourcing Channel Effectiveness',
      answer: `${top?.source || 'Direct'} leads hiring efficiency with a ${top?.hireRate || 0}% hire rate and ${top?.avgMatch || 0}% average match score. Diversifying outreach beyond top volume channels helps protect pipeline resilience.`,
      metrics: [
        { label: 'Top Channel', value: top?.source || '—' },
        { label: 'Top Hire Rate', value: `${top?.hireRate || 0}%` },
        { label: 'Channels Tracked', value: String(overview.sourceEffectiveness.length) },
      ],
      table: {
        columns: ['Source', 'Applications', 'Hired', 'Hire Rate', 'Avg Match'],
        rows: overview.sourceEffectiveness.map((s) => [s.source, String(s.applications), String(s.hired), `${s.hireRate}%`, `${s.avgMatch}%`]),
      },
      suggestions: [
        'Show funnel conversion rates',
        'Who are the top candidates?',
        'Give me an executive overview',
      ],
      sourceNote: `Computed live from applications joined with candidate sources in ${driverLabel}.`,
    };
  }

  // 4n. Geography / locations
  if (/location|where|city|cities|hub|geograph|remote/.test(q)) {
    return {
      title: 'Talent Geographic Distribution',
      answer: `Your ${workforce.totalTalentPool}-candidate pool spans ${workforce.locations.length} locations, led by ${workforce.locations[0]?.location || 'Remote (US)'} (${workforce.locations[0]?.count || 0} candidates).`,
      table: {
        columns: ['Location', 'Candidates', 'Share'],
        rows: workforce.locations.slice(0, 8).map((l) => [
          l.location,
          String(l.count),
          `${Math.round((l.count / Math.max(1, workforce.totalTalentPool)) * 100)}%`,
        ]),
      },
      suggestions: [
        'Show open remote jobs',
        'Show compensation benchmarks',
        'Give me an executive overview',
      ],
      sourceNote: `Computed live from candidate locations in ${driverLabel}.`,
    };
  }

  // 4o. Predictive / forecast / risk
  if (/predict|forecast|risk|accept|model|regression|decline|watchlist/.test(q)) {
    const pred = await computePredictiveAnalytics();
    const atRisk = pred.acceptancePredictions.filter((x) => x.riskLevel === 'At Risk' || x.riskLevel === 'Moderate').slice(0, 5);
    const nextQuarter = pred.forecast.filter((f) => f.actual === null).slice(0, 3);
    const projTotal = nextQuarter.reduce((s, f) => s + f.predicted, 0);
    return {
      title: 'Forecast & Offer Acceptance Risk',
      answer: `Based on OLS regression over the 2026 cohort, projected application volume for the next three months totals approximately ${projTotal} applications. ${atRisk.length} active pipeline candidate(s) currently flag as Moderate or At Risk for offer acceptance.`,
      metrics: [
        { label: '3-Mo Projection', value: String(projTotal) },
        { label: 'Model R²', value: pred.models[0].metricValue.split('/')[0].trim() },
        { label: 'Watchlist Count', value: String(atRisk.length) },
      ],
      table: {
        columns: ['Candidate', 'Role', 'Acceptance Prob.', 'Risk'],
        rows: (atRisk.length ? atRisk : pred.acceptancePredictions.slice(0, 5)).map((p) => [p.candidate_name, p.job_title, `${p.probability}%`, p.riskLevel]),
      },
      suggestions: [
        'Show candidates in Offer stage',
        'Which sourcing channel converts best?',
        'What are our biggest skill gaps?',
      ],
      sourceNote: `Statistical estimate on seeded 2026 cohort in ${driverLabel}.`,
    };
  }

  // 4p. Companies / partners list
  if (/compan|partner|firm|client|organization/.test(q)) {
    const rows = companies.map((c) => {
      const cJobs = jobs.filter((j) => j.company_id === c.id && j.status === 'Open').length;
      const cApps = applications.filter((a) => a.company_name === c.name).length;
      const cHires = applications.filter((a) => a.company_name === c.name && a.stage === 'Hired').length;
      return [c.name, c.industry, String(cJobs), String(cApps), String(cHires), c.status];
    });
    return {
      title: 'Partner Companies Summary',
      answer: `TalentIQ tracks ${companies.length} partner organizations with ${overview.kpis.openJobs} open requisitions and ${overview.kpis.hiredCount} completed hires overall.`,
      metrics: [
        { label: 'Partner Firms', value: String(companies.length) },
        { label: 'Open Roles', value: String(overview.kpis.openJobs) },
        { label: 'Total Hires', value: String(overview.kpis.hiredCount) },
      ],
      table: {
        columns: ['Company', 'Industry', 'Open Jobs', 'Apps', 'Hires', 'Status'],
        rows,
      },
      suggestions: [
        companies[0] ? `Tell me about ${companies[0].name}` : 'Give me an executive overview',
        'Show open job requisitions',
        'Show funnel conversion rates',
      ],
      sourceNote: `Computed live from companies, jobs, and applications in ${driverLabel}.`,
    };
  }

  // 4q. Explicit executive overview / summary / kpi / metrics
  if (/overview|summary|snapshot|dashboard|kpi|metric|report|status|how many|total|stats?/.test(q)) {
    return {
      title: 'Executive Talent Snapshot',
      answer: `TalentIQ currently tracks ${overview.kpis.totalCandidates} candidates, ${overview.kpis.openJobs} open requisitions across ${overview.kpis.totalCompanies} partner companies, and ${overview.kpis.totalApplications} applications. Average match score is ${overview.kpis.avgMatch}% with a ${overview.kpis.offerAcceptanceRate}% offer acceptance rate and ${overview.kpis.avgTimeToHire}-day average time-to-hire.`,
      metrics: [
        { label: 'Candidates', value: String(overview.kpis.totalCandidates) },
        { label: 'Open Roles', value: String(overview.kpis.openJobs) },
        { label: 'Hires', value: String(overview.kpis.hiredCount) },
        { label: 'Avg Match', value: `${overview.kpis.avgMatch}%` },
      ],
      table: {
        columns: ['Department', 'Apps', 'Hired', 'Match Score'],
        rows: overview.departmentPerformance.slice(0, 6).map((d) => [d.department, String(d.applications), String(d.hired), `${d.avgMatch}%`]),
      },
      suggestions: [
        'What are our biggest skill gaps?',
        'Compare Engineering vs Data & AI',
        'Show funnel conversion rates',
        'What does our predictive risk look like?',
      ],
      sourceNote: `All figures queried live from ${driverLabel}.`,
    };
  }

  // 5. Friendly conversational clarification (never dump static KPIs when intent is unclear!)
  return {
    title: 'Let Me Make Sure I Got That',
    answer: `I didn't quite catch which recruitment or workforce metric you'd like to explore for "${rawQuestion.slice(0, 80)}"${firstName ? `, ${firstName}` : ''}. Try asking about a specific department, candidate, company, or skill — or pick one of these quick topics below.`,
    suggestions: [
      'Give me an executive overview',
      'What are our biggest skill gaps?',
      'Show top candidates right now',
      'What can you do?',
    ],
    sourceNote: `TalentIQ Copilot · Live ${driverLabel}${process.env.GEMINI_API_KEY ? '' : ' (add GEMINI_API_KEY for full open-ended LLM chat)'}`,
  };
}
