import React, { useState } from 'react';
import { FileText, Sparkles, Upload, UserPlus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Textarea } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

const SAMPLE_RESUME = `Jordan Alvarez — Senior Full-Stack Engineer
Email: jordan.alvarez@example.com | Phone: +1 (415) 555-0192
Education: M.S. Computer Science, University of Washington
Experience: 6 years

Summary:
Experienced software engineer specializing in distributed TypeScript, Node.js, and React systems. Deployed production services on AWS using Docker, Kubernetes, and PostgreSQL with strong focus on Design Systems, Accessibility, and automated Testing.`;

interface ResumeResult {
  extracted: {
    name: string;
    email: string;
    phone: string;
    experience_years: number;
    education: string;
    department: string;
    skills: string[];
    word_count: number;
  };
  matches: {
    job_id: number;
    title: string;
    company_name: string;
    department: string;
    location: string;
    salary_range: string;
    score: number;
    matched_skills: string[];
    missing_skills: string[];
    exp_status: string;
  }[];
}

export function ResumeIntelligencePage() {
  const { notify } = useToast();
  const [text, setText] = useState(SAMPLE_RESUME);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<ResumeResult | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    setText(content);
    notify('File loaded', `Loaded ${file.name} into parser preview.`);
  };

  const analyze = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ResumeResult>('/api/resumes/analyze', {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setResult(res);
      notify('Resume analyzed', `Extracted ${res.extracted.skills.length} skills and matched ${res.matches.length} roles.`);
    } catch (err: any) {
      notify('Analysis failed', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const saveAsCandidate = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const safeEmail =
        result.extracted.email ||
        `${result.extracted.name.toLowerCase().replace(/[^a-z]+/g, '.')}.${Date.now()}@talentmail.example`;
      await apiFetch('/api/candidates', {
        method: 'POST',
        body: JSON.stringify({
          name: result.extracted.name,
          email: safeEmail,
          phone: result.extracted.phone,
          location: 'Remote (US)',
          current_role: result.matches[0]?.title || 'Specialist',
          department: result.extracted.department,
          experience_years: result.extracted.experience_years,
          education: result.extracted.education,
          skills: result.extracted.skills,
          resume_text: text,
          source: 'Direct',
          expected_salary: 140000,
        }),
      });
      notify('Candidate saved', `${result.extracted.name} was added to the database.`);
    } catch (err: any) {
      notify('Could not save', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Document Parsing"
        title="Resume intelligence."
        description="Upload a plain-text resume or paste candidate content to extract structured skills and match open requisitions."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Document input */}
        <Card className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-2xl text-ink flex items-center gap-2">
              <FileText className="w-4 h-4 text-ink-muted" /> Source Document
            </h3>
            <label className="cursor-pointer">
              <input type="file" accept=".txt,.md,.csv" onChange={handleFile} className="hidden" />
              <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink hover:border-ink-muted transition-colors">
                <Upload className="w-3.5 h-3.5" /> Load .txt / .md
              </span>
            </label>
          </div>

          <Textarea
            rows={14}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste resume text here…"
            className="font-sans text-xs leading-relaxed"
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-ink-muted tabular-nums">
              {text.trim() ? text.trim().split(/\s+/).length : 0} words
            </span>
            <Button onClick={analyze} loading={loading}>
              <Sparkles className="w-4 h-4" /> Analyze Resume
            </Button>
          </div>
        </Card>

        {/* Extracted output */}
        <div className="lg:col-span-6 space-y-4">
          {!result ? (
            <Card className="p-10 text-center border-dashed h-full flex flex-col items-center justify-center">
              <Sparkles className="w-5 h-5 text-ink-muted mb-3" />
              <h3 className="font-serif text-2xl text-ink">Awaiting analysis</h3>
              <p className="text-sm text-ink-2 mt-1 max-w-xs">
                Click “Analyze Resume” to extract skills, experience bands, and live fit rankings against open jobs.
              </p>
            </Card>
          ) : (
            <>
              <Card className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-accent-text">Extracted Profile</p>
                    <h3 className="font-serif text-[26px] text-ink leading-tight mt-0.5">{result.extracted.name}</h3>
                    <p className="text-xs text-ink-2 mt-1">{result.extracted.email || 'No email detected'} · {result.extracted.experience_years} yrs est.</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={saveAsCandidate} loading={saving}>
                    <UserPlus className="w-3.5 h-3.5" /> Save Candidate
                  </Button>
                </div>

                <div className="text-xs text-ink-2 border-y border-line py-3">
                  <span className="font-medium text-ink">Education:</span> {result.extracted.education}
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-ink-muted mb-2">
                    Detected Skills ({result.extracted.skills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.extracted.skills.length > 0 ? (
                      result.extracted.skills.map((s) => <Badge key={s} tone="sage">{s}</Badge>)
                    ) : (
                      <span className="text-xs text-ink-muted">No catalog skills matched.</span>
                    )}
                  </div>
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <h3 className="font-serif text-2xl text-ink">Matched Open Requisitions</h3>
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {result.matches.map((m) => (
                    <div key={m.job_id} className="rounded-[5px] border border-line bg-bg p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-ink">{m.title}</p>
                          <p className="text-[11px] text-ink-muted">{m.company_name} · {m.salary_range}</p>
                        </div>
                        <Badge tone={m.score >= 70 ? 'sage' : 'neutral'} className="tabular-nums">
                          {m.score}% Fit
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        {m.matched_skills.map((s) => (
                          <span key={s} className="px-1.5 py-0.5 rounded-[3px] bg-[#83BD99]/18 text-accent-text">{s}</span>
                        ))}
                        {m.missing_skills.map((s) => (
                          <span key={s} className="px-1.5 py-0.5 rounded-[3px] bg-surface-2 text-ink-muted line-through">{s}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
