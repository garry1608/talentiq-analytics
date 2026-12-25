export interface User {
  id: number;
  name: string;
  email: string;
  role: 'Admin' | 'Recruiter' | 'Analyst' | string;
  title: string;
  avatar_initials: string;
  status: string;
  created_at: string;
}

export interface Company {
  id: number;
  name: string;
  industry: string;
  location: string;
  size: string;
  website?: string;
  contact_name?: string;
  contact_email?: string;
  status: string;
  created_at: string;
  total_jobs?: number;
  open_jobs?: number;
  applications_count?: number;
  hires_count?: number;
}

export interface Job {
  id: number;
  title: string;
  company_id: number;
  company_name?: string;
  department: string;
  location: string;
  employment_type: string;
  experience_min: number;
  experience_max: number;
  salary_min: number;
  salary_max: number;
  required_skills: string[];
  openings: number;
  status: 'Open' | 'Paused' | 'Closed' | string;
  eligibility?: string;
  description?: string;
  posted_at: string;
  applicants_count?: number;
  hired_count?: number;
}

export interface Candidate {
  id: number;
  name: string;
  email: string;
  phone?: string;
  location: string;
  current_role: string;
  department: string;
  experience_years: number;
  education?: string;
  skills: string[];
  resume_text?: string;
  source: string;
  expected_salary: number;
  rating: number;
  status: string;
  created_at: string;
  latest_stage?: string;
  best_match?: number;
  applications_count?: number;
}

export interface Application {
  id: number;
  candidate_id: number;
  job_id: number;
  stage: 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Hired' | 'Rejected';
  match_score: number;
  applied_at: string;
  updated_at: string;
  offered_salary?: number | null;
  time_to_hire_days?: number | null;
  notes?: string;
  candidate_name: string;
  candidate_email: string;
  current_role?: string;
  experience_years?: number;
  source?: string;
  candidate_skills?: string[];
  job_title: string;
  department: string;
  company_id: number;
  company_name: string;
}

export interface OverviewAnalytics {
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
  monthlyTrends: { month: string; monthNum: number; applications: number; interviews: number; hired: number; offers: number }[];
  funnel: { stage: string; count: number; pct: number }[];
  statusCounts: { name: string; value: number }[];
  departmentPerformance: { department: string; applications: number; hired: number; avgMatch: number; avgTimeToHire: number; conversionRate: number }[];
  companyPerformance: { company: string; fullName: string; applications: number; hired: number; avgMatch: number }[];
  skillDemand: { skill: string; demand: number; supply: number; gap: number }[];
  salaryDistribution: { range: string; count: number }[];
  sourceEffectiveness: { source: string; applications: number; hired: number; hireRate: number; avgMatch: number }[];
  insight: { headline: string; summary: string; tags: string[] };
}

export interface SkillGapAnalytics {
  skillsSummary: { skill: string; demand: number; supply: number; gap: number; coverage: number; severity: 'Critical' | 'Tight' | 'Healthy' }[];
  heatmapColumns: string[];
  heatmap: { department: string; cells: { skill: string; demand: number; supply: number; ratio: number | null }[] }[];
  recommendations: { skill: string; severity: string; action: string }[];
  avgCoverage: number;
}

export interface WorkforceAnalytics {
  totalTalentPool: number;
  totalOpenSeats: number;
  avgExpectedSalary: number;
  avgExperience: number;
  departmentBreakdown: { department: string; talentPool: number; openSeats: number; hired: number; avgSalary: number; avgExp: number }[];
  experienceBands: { band: string; count: number }[];
  locations: { location: string; count: number }[];
}

export interface PredictiveAnalytics {
  syntheticNotice: boolean;
  noticeText: string;
  models: { name: string; algorithm: string; status: string; metricLabel: string; metricValue: string; sampleSize: number; description: string }[];
  forecast: { period: string; actual: number | null; predicted: number; upper?: number; lower?: number; hires?: number }[];
  acceptancePredictions: { id: number; candidate_name: string; job_title: string; department: string; stage: string; match_score: number; source: string; probability: number; riskLevel: string }[];
  featureImportance: { feature: string; weight: number; impact: string }[];
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  is_read: number;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface ImportHistoryItem {
  id: number;
  filename: string;
  target_type: string;
  total_rows: number;
  imported_rows: number;
  failed_rows: number;
  status: string;
  uploaded_by: string;
  created_at: string;
}

export interface ReportHistoryItem {
  id: number;
  report_name: string;
  format: string;
  filters_json: string;
  row_count: number;
  generated_by: string;
  created_at: string;
}
