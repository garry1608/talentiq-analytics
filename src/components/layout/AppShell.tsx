import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BrainCircuit,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  Database,
  FileBarChart2,
  FileSearch,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { BrandMark, BrandWordmark } from '../Brand';
import { useAuth } from '../../lib/auth';
import { useTheme } from '../../lib/theme';
import { apiFetch } from '../../lib/api';
import { cn } from '../../lib/utils';
import type { NotificationItem } from '../../types';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/app/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
      { to: '/app/copilot', label: 'TalentIQ Copilot', icon: MessageSquareText },
    ],
  },
  {
    label: 'Recruitment',
    items: [
      { to: '/app/candidates', label: 'Candidates', icon: Users },
      { to: '/app/companies', label: 'Companies', icon: Building2 },
      { to: '/app/jobs', label: 'Job Requisitions', icon: Briefcase },
      { to: '/app/pipeline', label: 'Pipeline Board', icon: GitBranch },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/app/analytics', label: 'Recruitment Analytics', icon: BarChart3 },
      { to: '/app/skill-gaps', label: 'Skill Gap Matrix', icon: Target },
      { to: '/app/workforce', label: 'Workforce Analytics', icon: Users },
      { to: '/app/predictive', label: 'Predictive Models', icon: BrainCircuit },
      { to: '/app/resumes', label: 'Resume Intelligence', icon: FileSearch },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/app/reports', label: 'Reports Centre', icon: FileBarChart2 },
      { to: '/app/data', label: 'Data Management', icon: Database },
      { to: '/app/admin', label: 'Administration', icon: Shield },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/app/dashboard': 'Executive Dashboard',
  '/app/copilot': 'TalentIQ Copilot',
  '/app/candidates': 'Candidate Management',
  '/app/companies': 'Company Management',
  '/app/jobs': 'Job Requisitions',
  '/app/pipeline': 'Recruitment Pipeline',
  '/app/analytics': 'Recruitment Analytics',
  '/app/skill-gaps': 'Skill Gap Analytics',
  '/app/workforce': 'Workforce Analytics',
  '/app/predictive': 'Predictive Analytics',
  '/app/resumes': 'Resume Intelligence',
  '/app/reports': 'Reports Centre',
  '/app/data': 'Data Management',
  '/app/admin': 'Administration',
};

export function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ candidates: any[]; jobs: any[]; companies: any[] } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    apiFetch<NotificationItem[]>('/api/notifications')
      .then(setNotifications)
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then((res) => {
          setSearchResults(res);
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PUT' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  };

  const currentPageLabel = ROUTE_TITLES[location.pathname] || 'Workspace';

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#252628] dark:bg-[#161719] text-[#F6F5F0]">
      {/* Brand header */}
      <div className={cn('h-16 flex items-center border-b border-[#3A3B3D] shrink-0', collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4')}>
        <Link to="/app/dashboard" onClick={() => setMobileOpen(false)}>
          {collapsed && !isMobile ? <BrandMark light className="w-6 h-6" /> : <BrandWordmark variant="light" size="sm" />}
        </Link>
        {isMobile ? (
          <button onClick={() => setMobileOpen(false)} className="text-[#C0C0B9] hover:text-white p-1" aria-label="Close sidebar">
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="text-[#A0A09A] hover:text-[#F6F5F0] p-1 rounded-[4px] hover:bg-[#333437] transition-colors"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !isMobile && (
        <div className="flex justify-center pt-2.5">
          <button
            onClick={() => setCollapsed(false)}
            className="text-[#A0A09A] hover:text-[#F6F5F0] p-1.5 rounded-[4px] hover:bg-[#333437] transition-colors"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Application navigation">
        {NAV_GROUPS.map((group) => {
          const isClosed = closedGroups[group.label] && !(collapsed && !isMobile);
          return (
            <div key={group.label}>
              {!(collapsed && !isMobile) && (
                <button
                  onClick={() => setClosedGroups((prev) => ({ ...prev, [group.label]: !prev[group.label] }))}
                  className="w-full flex items-center justify-between px-2.5 mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#9A9A94] hover:text-[#F6F5F0] transition-colors"
                >
                  <span>{group.label}</span>
                  {isClosed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              )}
              {!isClosed && (
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'relative flex items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-[13px] transition-colors',
                          collapsed && !isMobile && 'justify-center px-2',
                          isActive
                            ? 'bg-[#333437] text-[#F6F5F0] font-medium'
                            : 'text-[#C0C0B9] hover:bg-[#2F3033] hover:text-[#F6F5F0]'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#83BD99]" />
                          )}
                          <item.icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-[#83BD99]' : 'text-[#A0A09A]')} strokeWidth={1.6} />
                          {!(collapsed && !isMobile) && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Profile */}
      <div className="border-t border-[#3A3B3D] p-3 shrink-0">
        <div className={cn('flex items-center gap-2.5', collapsed && !isMobile && 'justify-center')}>
          <div className="w-8 h-8 rounded-[5px] bg-[#36383B] border border-[#4A4C4F] text-[#83BD99] flex items-center justify-center text-xs font-semibold shrink-0">
            {user?.avatar_initials || 'TI'}
          </div>
          {!(collapsed && !isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#F6F5F0] truncate">{user?.name}</p>
              <p className="text-[11px] text-[#A0A09A] truncate">{user?.role}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen border-r border-[#3A3B3D] transition-[width] duration-200',
          collapsed ? 'w-[68px]' : 'w-[244px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full shadow-popover">{renderSidebarContent(true)}</div>
          <div className="flex-1 bg-[#1C1D1F]/55" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden p-1.5 text-ink-2 hover:text-ink rounded-[4px] hover:bg-surface-2"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-ink-muted min-w-0 truncate">
              <Link to="/app/dashboard" className="hidden sm:inline hover:text-ink transition-colors">
                TalentIQ
              </Link>
              <span className="hidden sm:inline">/</span>
              <span className="text-ink font-medium truncate">{currentPageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search */}
            <div className="relative hidden md:block w-64" ref={searchRef}>
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder="Search candidates, jobs…"
                className="w-full h-8 pl-8 pr-3 rounded-[5px] border border-line bg-bg text-xs text-ink placeholder:text-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none"
              />
              {searchOpen && searchResults && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-[6px] border border-line bg-surface shadow-popover p-2 text-xs z-50">
                  {searchResults.candidates.length === 0 && searchResults.jobs.length === 0 && searchResults.companies.length === 0 ? (
                    <p className="p-2 text-ink-muted text-center">No matches found.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {searchResults.candidates.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-ink-muted">Candidates</p>
                          {searchResults.candidates.map((c) => (
                            <button
                              key={c.id}
                              onClick={() => { setSearchOpen(false); navigate('/app/candidates'); }}
                              className="w-full text-left px-2 py-1.5 rounded-[4px] hover:bg-surface-2 flex justify-between gap-2"
                            >
                              <span className="font-medium text-ink truncate">{c.name}</span>
                              <span className="text-ink-muted shrink-0">{c.department}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.jobs.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-ink-muted">Jobs</p>
                          {searchResults.jobs.map((j) => (
                            <button
                              key={j.id}
                              onClick={() => { setSearchOpen(false); navigate('/app/jobs'); }}
                              className="w-full text-left px-2 py-1.5 rounded-[4px] hover:bg-surface-2 flex justify-between gap-2"
                            >
                              <span className="font-medium text-ink truncate">{j.title}</span>
                              <span className="text-ink-muted shrink-0">{j.department}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.companies.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-ink-muted">Companies</p>
                          {searchResults.companies.map((c) => (
                            <button
                              key={c.id}
                              onClick={() => { setSearchOpen(false); navigate('/app/companies'); }}
                              className="w-full text-left px-2 py-1.5 rounded-[4px] hover:bg-surface-2 flex justify-between gap-2"
                            >
                              <span className="font-medium text-ink truncate">{c.name}</span>
                              <span className="text-ink-muted shrink-0">{c.industry}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-[5px] border border-transparent hover:border-line hover:bg-surface-2 text-ink-2 hover:text-ink transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" strokeWidth={1.7} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#83BD99]" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-[6px] border border-line bg-surface shadow-popover overflow-hidden z-50">
                  <div className="px-3.5 py-2.5 border-b border-line flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">Notifications ({unreadCount})</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-[11px] text-accent-text hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-line">
                    {notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className={cn('px-3.5 py-3 text-xs', !n.is_read && 'bg-[#83BD99]/5')}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-ink">{n.title}</span>
                          {!n.is_read && <span className="w-1.5 h-1.5 rounded-full bg-[#83BD99] shrink-0" />}
                        </div>
                        <p className="text-ink-2 mt-1 leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                  </div>
                  <Link
                    to="/app/admin"
                    onClick={() => setNotifOpen(false)}
                    className="block px-3.5 py-2 text-center text-[11px] font-medium text-ink-2 hover:bg-surface-2 border-t border-line"
                  >
                    View all in Administration
                  </Link>
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-[5px] border border-transparent hover:border-line hover:bg-surface-2 text-ink-2 hover:text-ink transition-colors"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" strokeWidth={1.7} /> : <Sun className="w-4 h-4" strokeWidth={1.7} />}
            </button>

            {/* User profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-[5px] border border-line bg-bg hover:bg-surface-2 transition-colors"
              >
                <span className="w-6 h-6 rounded-[4px] bg-[#252628] text-[#F6F5F0] dark:bg-[#83BD99] dark:text-[#1C1D1F] flex items-center justify-center text-[11px] font-semibold">
                  {user?.avatar_initials || 'TI'}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-ink max-w-[110px] truncate">
                  {user?.name?.split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-ink-muted" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-[6px] border border-line bg-surface shadow-popover py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-line mb-1">
                    <p className="font-medium text-ink">{user?.name}</p>
                    <p className="text-ink-muted truncate">{user?.email}</p>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-accent-text mt-1">{user?.role}</p>
                  </div>
                  <Link
                    to="/app/admin"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-ink-2 hover:bg-surface-2 hover:text-ink"
                  >
                    <Shield className="w-3.5 h-3.5" /> Settings &amp; Admin
                  </Link>
                  <button
                    onClick={() => { logout(); navigate('/login'); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-danger hover:bg-danger/10"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
