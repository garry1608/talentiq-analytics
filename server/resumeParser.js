import { queryAll } from './db.js';

const KNOWN_SKILLS = [
  'TypeScript', 'JavaScript', 'React', 'Node.js', 'PostgreSQL', 'SQL', 'Python',
  'PyTorch', 'TensorFlow', 'MLOps', 'AWS', 'Docker', 'Kubernetes', 'Terraform',
  'GraphQL', 'dbt', 'Snowflake', 'Tableau', 'Excel', 'Figma', 'Design Systems',
  'User Research', 'Usability Testing', 'Prototyping', 'Accessibility', 'Testing',
  'Data Pipelines', 'Forecasting', 'Statistics', 'Financial Modeling',
  'Product Strategy', 'A/B Testing', 'Roadmapping', 'Stakeholder Mgmt',
  'Program Mgmt', 'Process Design', 'Compliance', 'Risk Assessment', 'Git',
];

export async function analyzeResumeText(rawText) {
  const text = String(rawText || '').slice(0, 50000);
  const lower = text.toLowerCase();

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] || '';
  const nameMatch = firstLine.split(/[—–\-|]/)[0]?.trim();
  const extractedName =
    nameMatch && nameMatch.split(/\s+/).length <= 4 && !nameMatch.includes('@')
      ? nameMatch
      : 'Candidate Profile';

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+?\d[\d\s\-()]{7,}\d)/);
  const expMatch = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)/i);
  const experienceYears = expMatch ? parseFloat(expMatch[1]) : 3;

  const eduLine = lines.find((l) => /\b(b\.?s\.?|m\.?s\.?|ph\.?d\.?|mba|b\.?f\.?a\.?|b\.?a\.?|bachelor|master|university|institute)\b/i.test(l));
  const education = eduLine ? eduLine.replace(/^education\s*:\s*/i, '').trim() : 'Not specified';

  const extractedSkills = KNOWN_SKILLS.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i').test(text);
  });

  if (lower.includes('postgres') && !extractedSkills.includes('PostgreSQL')) extractedSkills.push('PostgreSQL');
  if (lower.includes('stakeholder') && !extractedSkills.includes('Stakeholder Mgmt')) extractedSkills.push('Stakeholder Mgmt');
  if (lower.includes('a/b') && !extractedSkills.includes('A/B Testing')) extractedSkills.push('A/B Testing');
  if (lower.includes('machine learning') && !extractedSkills.includes('MLOps')) extractedSkills.push('MLOps');

  const jobs = await queryAll(
    `SELECT j.*, c.name as company_name
     FROM jobs j
     JOIN companies c ON c.id = j.company_id
     WHERE j.status = 'Open'`
  );

  const matches = jobs
    .map((j) => {
      const req = JSON.parse(j.required_skills_json || '[]');
      const matched = req.filter((s) => extractedSkills.some((es) => es.toLowerCase() === s.toLowerCase()));
      const missing = req.filter((s) => !extractedSkills.some((es) => es.toLowerCase() === s.toLowerCase()));
      const skillRatio = req.length ? matched.length / req.length : 0;
      const expFit = experienceYears >= j.experience_min ? 1 : experienceYears / Math.max(1, j.experience_min);
      const score = Math.round(Math.min(99, skillRatio * 78 + expFit * 22));
      return {
        job_id: j.id,
        title: j.title,
        company_name: j.company_name,
        department: j.department,
        location: j.location,
        salary_range: `$${(Number(j.salary_min) / 1000).toFixed(0)}k–$${(Number(j.salary_max) / 1000).toFixed(0)}k`,
        score,
        matched_skills: matched,
        missing_skills: missing,
        exp_status: experienceYears >= j.experience_min ? 'Meets requirement' : `Below ${j.experience_min} yr minimum`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return {
    extracted: {
      name: extractedName,
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      experience_years: experienceYears,
      education,
      department: matches[0]?.department || 'Engineering',
      skills: extractedSkills,
      word_count: text.trim() ? text.trim().split(/\s+/).length : 0,
    },
    matches,
  };
}
