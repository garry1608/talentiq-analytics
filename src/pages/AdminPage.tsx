import React, { useEffect, useState } from 'react';
import { Bell, Check, Plus, RefreshCw, Save } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { useTheme } from '../lib/theme';
import { formatShortDate } from '../lib/utils';
import type { AuditLog, NotificationItem, User } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Badge, stageTone } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';

type AdminTab = 'users' | 'notifications' | 'audit' | 'settings';

export function AdminPage() {
  const { notify } = useToast();
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [userModal, setUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Analyst', title: '', password: '' });

  const loadAll = async () => {
    try {
      const [u, n, l, s] = await Promise.all([
        apiFetch<User[]>('/api/admin/users'),
        apiFetch<NotificationItem[]>('/api/notifications'),
        apiFetch<AuditLog[]>('/api/admin/audit-logs'),
        apiFetch<Record<string, string>>('/api/admin/settings'),
      ]);
      setUsers(u);
      setNotifications(n);
      setLogs(l);
      setSettings(s);
    } catch (err: any) {
      notify('Load error', err.message, 'error');
    }
  };

  useEffect(() => { loadAll(); }, []);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      notify('User added', newUser.email);
      setUserModal(false);
      setNewUser({ name: '', email: '', role: 'Analyst', title: '', password: '' });
      loadAll();
    } catch (err: any) {
      notify('Could not add user', err.message, 'error');
    }
  };

  const markRead = async (id: number) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PUT' });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
      notify('Settings saved', 'System configuration updated.');
    } catch (err: any) {
      notify('Save failed', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const resetDemo = async () => {
    if (!confirm('Restore all seeded companies, jobs, candidates, and applications?')) return;
    try {
      await apiFetch('/api/admin/reset-demo-data', { method: 'POST' });
      notify('Dataset restored', 'Seeded demonstration records have been reset.');
      loadAll();
    } catch (err: any) {
      notify('Reset failed', err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Governance"
        title="Administration."
        description="Manage workspace access, notifications, immutable activity logs, and analytical targets."
      />

      <Tabs<AdminTab>
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'users', label: 'Users', count: users.length },
          { id: 'notifications', label: 'Notifications', count: notifications.filter((n) => !n.is_read).length },
          { id: 'audit', label: 'Audit Logs', count: logs.length },
          { id: 'settings', label: 'Settings' },
        ]}
      />

      {tab === 'users' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
            <h3 className="font-serif text-2xl text-ink">Workspace Members</h3>
            <Button size="sm" onClick={() => setUserModal(true)}><Plus className="w-3.5 h-3.5" /> Add Member</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-2/40">
                    <td className="py-3 px-4 font-medium text-ink">{u.name}</td>
                    <td className="py-3 px-4 text-xs text-ink-2">{u.email}</td>
                    <td className="py-3 px-4 text-xs text-ink-2">{u.title || '—'}</td>
                    <td className="py-3 px-4"><Badge>{u.role}</Badge></td>
                    <td className="py-3 px-4"><Badge tone={stageTone(u.status)}>{u.status}</Badge></td>
                    <td className="py-3 px-4 text-xs text-ink-muted tabular-nums">{formatShortDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card className="divide-y divide-line overflow-hidden">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${!n.is_read ? 'bg-[#83BD99]/5' : ''}`}>
              <div className="flex items-start gap-3">
                <Bell className={`w-4 h-4 mt-0.5 shrink-0 ${!n.is_read ? 'text-accent-text' : 'text-ink-muted'}`} />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink">{n.title}</p>
                    <Badge>{n.category}</Badge>
                  </div>
                  <p className="text-xs text-ink-2 mt-1">{n.message}</p>
                  <p className="text-[11px] text-ink-muted mt-1 tabular-nums">{formatShortDate(n.created_at)}</p>
                </div>
              </div>
              {!n.is_read && (
                <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                  <Check className="w-3.5 h-3.5" /> Read
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'audit' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-surface-2/40 text-xs">
                    <td className="py-3 px-4 font-medium text-ink">{l.user_name}</td>
                    <td className="py-3 px-4 text-ink">{l.action}</td>
                    <td className="py-3 px-4"><Badge>{l.entity_type}</Badge></td>
                    <td className="py-3 px-4 text-ink-2">{l.details}</td>
                    <td className="py-3 px-4 text-ink-muted tabular-nums whitespace-nowrap">{formatShortDate(l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 p-6">
            <h3 className="font-serif text-2xl text-ink mb-4">Workspace Configuration</h3>
            <form onSubmit={saveSettings} className="space-y-4">
              <Input
                label="Organization Name"
                value={settings.org_name || ''}
                onChange={(e) => setSettings({ ...settings, org_name: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Target Time-to-Hire (Days)"
                  type="number"
                  value={settings.target_time_to_hire || '30'}
                  onChange={(e) => setSettings({ ...settings, target_time_to_hire: e.target.value })}
                />
                <Input
                  label="Target Offer Acceptance (%)"
                  type="number"
                  value={settings.target_offer_acceptance || '72'}
                  onChange={(e) => setSettings({ ...settings, target_offer_acceptance: e.target.value })}
                />
                <Input
                  label="Fiscal Year"
                  value={settings.fiscal_year || '2026'}
                  onChange={(e) => setSettings({ ...settings, fiscal_year: e.target.value })}
                />
                <Select
                  label="Appearance Theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                  options={[
                    { label: 'Editorial Light (Ivory)', value: 'light' },
                    { label: 'Editorial Dark (Charcoal)', value: 'dark' },
                  ]}
                />
              </div>
              <Button type="submit" loading={saving}>
                <Save className="w-3.5 h-3.5" /> Save Configuration
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-5 p-6 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-serif text-2xl text-ink">Seeded Dataset Control</h3>
              <p className="text-xs text-ink-2 mt-2 leading-relaxed">
                Restore the original SQLite demonstration records (8 companies, 18 requisitions, 48 candidates, and applications). User accounts are preserved.
              </p>
            </div>
            <Button variant="danger" size="sm" onClick={resetDemo} className="self-start">
              <RefreshCw className="w-3.5 h-3.5" /> Reset Demo Data
            </Button>
          </Card>
        </div>
      )}

      <Modal open={userModal} onClose={() => setUserModal(false)} title="Add workspace member">
        <form onSubmit={addUser} className="space-y-4">
          <Input label="Full Name" required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
          <Input label="Email" type="email" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
          <Input label="Title" value={newUser.title} onChange={(e) => setNewUser({ ...newUser, title: e.target.value })} />
          <Select label="Role" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} options={['Admin', 'Recruiter', 'Analyst'].map((r) => ({ label: r, value: r }))} />
          <Input label="Temporary Password" type="password" placeholder="Default: TalentIQ@2026" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" type="button" onClick={() => setUserModal(false)}>Cancel</Button>
            <Button type="submit">Add Member</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
