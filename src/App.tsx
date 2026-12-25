import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './lib/theme';
import { AuthProvider, useAuth } from './lib/auth';
import { ToastProvider } from './lib/toast';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { JobsPage } from './pages/JobsPage';
import { PipelinePage } from './pages/PipelinePage';
import { RecruitmentAnalyticsPage } from './pages/RecruitmentAnalyticsPage';
import { SkillGapPage } from './pages/SkillGapPage';
import { WorkforceAnalyticsPage } from './pages/WorkforceAnalyticsPage';
import { PredictiveAnalyticsPage } from './pages/PredictiveAnalyticsPage';
import { ResumeIntelligencePage } from './pages/ResumeIntelligencePage';
import { CopilotPage } from './pages/CopilotPage';
import { ReportsPage } from './pages/ReportsPage';
import { DataManagementPage } from './pages/DataManagementPage';
import { AdminPage } from './pages/AdminPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-bg text-ink flex items-center justify-center">
        <p className="font-serif text-2xl text-ink-2">Loading TalentIQ…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="copilot" element={<CopilotPage />} />
                <Route path="candidates" element={<CandidatesPage />} />
                <Route path="companies" element={<CompaniesPage />} />
                <Route path="jobs" element={<JobsPage />} />
                <Route path="pipeline" element={<PipelinePage />} />
                <Route path="analytics" element={<RecruitmentAnalyticsPage />} />
                <Route path="skill-gaps" element={<SkillGapPage />} />
                <Route path="workforce" element={<WorkforceAnalyticsPage />} />
                <Route path="predictive" element={<PredictiveAnalyticsPage />} />
                <Route path="resumes" element={<ResumeIntelligencePage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="data" element={<DataManagementPage />} />
                <Route path="admin" element={<AdminPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
