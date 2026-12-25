import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Compass,
  FileSearch,
  Layers,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BrandWordmark } from '../components/Brand';
import { Button } from '../components/ui/Button';
import { ChartTooltip } from '../components/ui/ChartCard';
import { apiUrl } from '../lib/api';

interface PreviewData {
  kpis: {
    totalCandidates: number;
    openJobs: number;
    totalCompanies: number;
    totalApplications: number;
    hiredCount: number;
    avgMatch: number;
    avgTimeToHire: number;
    offerAcceptanceRate: number;
  };
  funnel: { stage: string; count: number; pct: number }[];
  monthlyTrends: { month: string; applications: number; hired: number }[];
  skillDemand: { skill: string; demand: number; supply: number }[];
  insight: { headline: string; summary: string; tags: string[] };
}

export function LandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(apiUrl('/api/public/preview'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setPreview(data);
      })
      .catch(() => {});
  }, []);

  const navLinks = [
    { label: 'Platform', href: '#platform' },
    { label: 'Features', href: '#capabilities' },
    { label: 'Analytics', href: '#preview' },
    { label: 'About', href: '#methodology' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#252628] overflow-x-hidden">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-40 bg-[#F6F5F0]/95 backdrop-blur-sm border-b border-[#D8D8D0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="TalentIQ Analytics Home">
            <BrandWordmark variant="dark" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-sm text-[#656560] hover:text-[#252628] transition-colors font-medium"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Sign In
              </Button>
            </Link>
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/login?mode=demo')}
            >
              Explore Platform
            </Button>
          </div>

          <button
            className="md:hidden p-2 text-[#252628]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#D8D8D0] bg-[#F6F5F0] px-5 py-4 space-y-3">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-1.5 text-sm font-medium text-[#252628]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 border-t border-[#D8D8D0] flex flex-col gap-2">
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="secondary" className="w-full bg-white text-[#252628] border-[#D8D8D0]">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section — Charcoal + Subtle Grain + Organic Edge */}
      <section className="grain-surface text-[#F6F5F0] pt-20 pb-28 sm:pt-28 sm:pb-36 relative overflow-hidden">
        {/* Restrained geometric line artwork */}
        <svg
          className="absolute right-0 top-12 w-[520px] h-[520px] opacity-[0.18] pointer-events-none hidden lg:block"
          viewBox="0 0 500 500"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="310" cy="210" r="145" stroke="#F6F5F0" strokeWidth="0.9" strokeDasharray="4 6" />
          <circle cx="310" cy="210" r="95" stroke="#83BD99" strokeWidth="1" />
          <path d="M90 360 C180 340, 220 260, 310 210 C385 168, 430 140, 465 95" stroke="#F6F5F0" strokeWidth="1.1" />
          <path d="M160 120 L215 165 L310 210 L265 320" stroke="#83BD99" strokeWidth="0.9" strokeOpacity="0.8" />
          <circle cx="160" cy="120" r="3.5" fill="#F6F5F0" />
          <circle cx="215" cy="165" r="3.5" fill="#83BD99" />
          <circle cx="310" cy="210" r="5" fill="#83BD99" />
          <circle cx="265" cy="320" r="3.5" fill="#F6F5F0" />
          <path d="M445 92 L467 93 L463 114" stroke="#83BD99" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#83BD99] mb-6">
              <span className="w-6 h-px bg-[#83BD99]" />
              Recruitment &amp; Workforce Intelligence
            </div>

            <h1 className="font-serif text-[48px] sm:text-[64px] lg:text-[74px] leading-[1.02] font-normal tracking-[-0.025em] text-[#F6F5F0]">
              Hire intelligently.
              <br />
              <span className="italic text-[#E8E6DC]">Grow confidently.</span>
            </h1>

            <p className="mt-7 text-base sm:text-lg text-[#C0C0B9] max-w-xl leading-relaxed font-light">
              Transform recruitment data into actionable insights, identify skill gaps and build a smarter talent pipeline.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Button
                size="lg"
                variant="ivory"
                onClick={() => navigate('/login')}
              >
                Explore Platform
                <ArrowRight className="w-4 h-4" />
              </Button>
              <a href="#preview">
                <Button
                  size="lg"
                  variant="ghostLight"
                >
                  View Demo
                </Button>
              </a>
            </div>

            {/* Quiet structural anchors — no fabricated metrics */}
            <div className="mt-14 pt-7 border-t border-[#F6F5F0]/15 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-2xl">
              {[
                { label: 'Core Engine', value: 'SQLite + REST API' },
                { label: 'Modules', value: '12 Workspaces' },
                { label: 'Forecasting', value: 'OLS & Heuristic ML' },
                { label: 'Interface', value: 'Light & Dark Modes' },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#A0A09A]">{item.label}</p>
                  <p className="text-sm text-[#F6F5F0] mt-1 font-medium">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Subtle Organic Lower Edge */}
        <svg
          className="absolute bottom-[-1px] left-0 w-full h-10 sm:h-14 text-[#F6F5F0]"
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M0,44 C260,78 520,12 810,36 C1080,58 1280,22 1440,34 L1440,72 L0,72 Z" />
        </svg>
      </section>

      {/* Platform Capabilities — Ivory Editorial Band */}
      <section id="platform" className="py-20 sm:py-24 border-b border-[#D8D8D0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#24543A] mb-3">
                01 / Platform Philosophy
              </p>
              <h2 className="font-serif text-[36px] sm:text-[42px] leading-[1.08] tracking-[-0.02em] text-[#252628]">
                Turning talent data into meaningful decisions.
              </h2>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8 border-t lg:border-t-0 lg:border-l border-[#D8D8D0] pt-8 lg:pt-0 lg:pl-12">
              {[
                {
                  icon: Layers,
                  title: 'Unified Pipeline Architecture',
                  desc: 'Manage partner companies, requisitions, candidates, and multi-stage applications inside a single structured data model with audit trails.',
                },
                {
                  icon: Compass,
                  title: 'Editorial Clarity',
                  desc: 'Replace cluttered enterprise widgets with serene typographic hierarchy, readable charts, and high-contrast decision surfaces.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Authenticated Operations',
                  desc: 'Password-hashed sessions, role-labeled access tiers, validated CSV imports, and structured report exports backed by live SQL persistence.',
                },
                {
                  icon: MessageSquareText,
                  title: 'Grounded Intelligence',
                  desc: 'Query live hiring metrics through TalentIQ Copilot, parse resumes into structured skill profiles, and inspect transparent scoring weights.',
                },
              ].map((item) => (
                <div key={item.title} className="space-y-2.5">
                  <item.icon className="w-4 h-4 text-[#43865E]" strokeWidth={1.6} />
                  <h3 className="font-sans text-[16px] font-semibold text-[#252628]">{item.title}</h3>
                  <p className="text-sm text-[#656560] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Trio — Recruitment / Skill Gap / Predictive */}
      <section id="capabilities" className="py-20 sm:py-24 bg-[#EFEFE9] border-b border-[#D8D8D0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#24543A] mb-3">
              02 / Core Intelligence
            </p>
            <h2 className="font-serif text-[36px] sm:text-[44px] leading-[1.06] text-[#252628]">
              Three analytical lenses, one coherent workspace.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: 'I',
                icon: BarChart3,
                title: 'Recruitment Intelligence',
                desc: 'Monitor funnel drop-off, department velocity, sourcing channel effectiveness, compensation distributions, and drag-and-drop Kanban stage movement.',
                points: ['Funnel conversion tracking', 'Time-to-hire medians', 'Interactive stage management'],
              },
              {
                num: 'II',
                icon: Target,
                title: 'Skill Gap Intelligence',
                desc: 'Compare required role skills against active candidate supply using department heatmaps, demand-versus-supply bars, and prioritized gap recommendations.',
                points: ['Department × skill heatmap', 'Critical shortage alerts', 'Resume skill matching'],
              },
              {
                num: 'III',
                icon: BrainCircuit,
                title: 'Predictive Analytics',
                desc: 'Run transparent ordinary least squares forecasts and offer-acceptance propensity models with clear synthetic-data labeling and feature-weight explanations.',
                points: ['6-month pipeline forecast', 'Acceptance risk ranking', 'Explainable feature weights'],
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-[#FFFFFF] border border-[#D8D8D0] rounded-[6px] p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="font-serif italic text-xl text-[#858580]">{card.num}.</span>
                    <card.icon className="w-4 h-4 text-[#252628]" strokeWidth={1.6} />
                  </div>
                  <h3 className="font-serif text-[26px] leading-tight text-[#252628] mb-3">{card.title}</h3>
                  <p className="text-sm text-[#656560] leading-relaxed mb-6">{card.desc}</p>
                </div>
                <ul className="space-y-2 pt-5 border-t border-[#D8D8D0]">
                  {card.points.map((pt) => (
                    <li key={pt} className="text-xs text-[#252628] flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#83BD99]" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Product Dashboard Preview */}
      <section id="preview" className="py-20 sm:py-24 border-b border-[#D8D8D0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#24543A] mb-2">
                03 / Live Workspace Preview
              </p>
              <h2 className="font-serif text-[36px] sm:text-[42px] leading-[1.08] text-[#252628]">
                A calm view of your hiring pipeline.
              </h2>
            </div>
            <p className="text-xs text-[#656560] max-w-sm">
              Values below are queried directly from the running TalentIQ SQLite demonstration database.
            </p>
          </div>

          <div className="rounded-[8px] border border-[#D8D8D0] bg-[#FFFFFF] overflow-hidden shadow-card">
            {/* Mock chrome strip */}
            <div className="px-5 py-3 bg-[#EFEFE9] border-b border-[#D8D8D0] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D8D8D0]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D8D8D0]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#83BD99]" />
                <span className="ml-3 text-[11px] uppercase tracking-[0.12em] text-[#656560]">
                  Recruitment overview — seeded cohort
                </span>
              </div>
              <Link to="/login" className="text-xs font-medium text-[#252628] hover:text-[#24543A] inline-flex items-center gap-1">
                Open workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-6 sm:p-8 bg-[#F6F5F0]">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Candidate Pool', value: preview?.kpis.totalCandidates ?? '—' },
                  { label: 'Open Requisitions', value: preview?.kpis.openJobs ?? '—' },
                  { label: 'Avg Match Score', value: preview ? `${preview.kpis.avgMatch}%` : '—' },
                  { label: 'Offer Acceptance', value: preview ? `${preview.kpis.offerAcceptanceRate}%` : '—' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-[#FFFFFF] border border-[#D8D8D0] rounded-[6px] p-4">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#656560]">{kpi.label}</p>
                    <p className="text-2xl font-semibold text-[#252628] tabular-nums mt-1.5">{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#FFFFFF] border border-[#D8D8D0] rounded-[6px] p-5">
                  <h3 className="text-sm font-semibold text-[#252628] mb-1">Hiring Trend (H2)</h3>
                  <p className="text-xs text-[#858580] mb-4">Applications vs. completed hires</p>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={preview?.monthlyTrends || []}>
                        <CartesianGrid stroke="#E4E4DC" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: '#656560', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#656560', fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                        <Tooltip content={<ChartTooltip />} />
                        <Area type="monotone" dataKey="applications" name="Applications" stroke="#252628" fill="#252628" fillOpacity={0.07} strokeWidth={1.8} />
                        <Area type="monotone" dataKey="hired" name="Hired" stroke="#83BD99" fill="#83BD99" fillOpacity={0.22} strokeWidth={1.8} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#FFFFFF] border border-[#D8D8D0] rounded-[6px] p-5">
                  <h3 className="text-sm font-semibold text-[#252628] mb-1">Top Skill Demand vs. Supply</h3>
                  <p className="text-xs text-[#858580] mb-4">Open seat requirements compared with candidate pool</p>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={preview?.skillDemand || []} barGap={4}>
                        <CartesianGrid stroke="#E4E4DC" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="skill" tick={{ fill: '#656560', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#656560', fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar dataKey="demand" name="Demand" fill="#252628" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="supply" name="Supply" fill="#83BD99" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — Charcoal Band */}
      <section id="methodology" className="grain-surface text-[#F6F5F0] py-20 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#83BD99] mb-3">
                04 / How It Works
              </p>
              <h2 className="font-serif text-[36px] sm:text-[42px] leading-[1.08] text-[#F6F5F0]">
                From raw resumes to boardroom clarity.
              </h2>
              <p className="text-sm text-[#C0C0B9] mt-4 leading-relaxed">
                Every metric inside TalentIQ traces directly back to relational records stored in SQLite, paired with transparent statistical methods.
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                { step: '01', icon: FileSearch, title: 'Ingest & Parse', desc: 'Upload CSV batches or paste resume text to extract structured skills, experience bands, and match scores.' },
                { step: '02', icon: Sparkles, title: 'Track & Collaborate', desc: 'Advance candidates across a minimalist Kanban pipeline while logging audit events and offer compensation.' },
                { step: '03', icon: TrendingUp, title: 'Analyze & Forecast', desc: 'Inspect department performance, skill gap heatmaps, OLS hiring forecasts, and offer acceptance risk tiers.' },
                { step: '04', icon: MessageSquareText, title: 'Query & Export', desc: 'Ask plain-language questions via TalentIQ Copilot and export CSV or JSON briefings with full history logs.' },
              ].map((s) => (
                <div key={s.step} className="border border-[#414244] bg-[#252628]/80 rounded-[6px] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] tracking-[0.14em] text-[#83BD99] tabular-nums">{s.step}</span>
                    <s.icon className="w-4 h-4 text-[#C0C0B9]" strokeWidth={1.6} />
                  </div>
                  <h3 className="font-serif text-2xl text-[#F6F5F0] mb-2">{s.title}</h3>
                  <p className="text-sm text-[#C0C0B9] leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 sm:py-24 border-b border-[#D8D8D0] bg-[#F6F5F0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 text-center">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#24543A] mb-3">
            Begin with TalentIQ
          </p>
          <h2 className="font-serif text-[40px] sm:text-[54px] leading-[1.05] text-[#252628] max-w-2xl mx-auto">
            Ready to bring editorial precision to workforce intelligence?
          </h2>
          <p className="text-sm sm:text-base text-[#656560] mt-4 max-w-lg mx-auto">
            Sign in with a seeded workspace role or create a new analyst account to inspect every module live.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
            <Button
              size="lg"
              variant="primary"
              onClick={() => navigate('/login')}
            >
              Sign In to Workspace
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="py-10 bg-[#F6F5F0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandWordmark variant="dark" size="sm" />
          <p className="text-xs text-[#656560]">
            TalentIQ Analytics — Recruitment &amp; Workforce Intelligence
          </p>
          <div className="flex items-center gap-5 text-xs text-[#656560]">
            <a href="#platform" className="hover:text-[#252628]">Platform</a>
            <a href="#capabilities" className="hover:text-[#252628]">Capabilities</a>
            <Link to="/login" className="hover:text-[#252628]">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
