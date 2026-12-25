import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { DEPARTMENTS, formatCurrency } from '../lib/utils';
import type { Company, Job } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Badge, stageTone } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

export function JobsPage() {
  const { notify } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('All');
  const [status, setStatus] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    company_id: '',
    department: 'Engineering',
    location: 'Remote (US)',
    employment_type: 'Full-time',
    experience_min: 3,
    experience_max: 6,
    salary_min: 120000,
    salary_max: 155000,
    required_skills: '',
    openings: 1,
    status: 'Open',
    eligibility: '',
    description: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [j, c] = await Promise.all([apiFetch<Job[]>('/api/jobs'), apiFetch<Company[]>('/api/companies')]);
      setJobs(j);
      setCompanies(c);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (dept !== 'All' && j.department !== dept) return false;
      if (status !== 'All' && j.status !== status) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        (j.company_name || '').toLowerCase().includes(q) ||
        j.required_skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [jobs, search, dept, status]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: '',
      company_id: String(companies[0]?.id || ''),
      department: 'Engineering',
      location: 'Remote (US)',
      employment_type: 'Full-time',
      experience_min: 3,
      experience_max: 6,
      salary_min: 120000,
      salary_max: 155000,
      required_skills: '',
      openings: 1,
      status: 'Open',
      eligibility: '',
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (j: Job) => {
    setEditingId(j.id);
    setForm({
      title: j.title,
      company_id: String(j.company_id),
      department: j.department,
      location: j.location,
      employment_type: j.employment_type,
      experience_min: j.experience_min,
      experience_max: j.experience_max,
      salary_min: j.salary_min,
      salary_max: j.salary_max,
      required_skills: j.required_skills.join(', '),
      openings: j.openings,
      status: j.status,
      eligibility: j.eligibility || '',
      description: j.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, company_id: Number(form.company_id) };
      if (editingId) {
        await apiFetch(`/api/jobs/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Requisition updated', form.title);
      } else {
        await apiFetch('/api/jobs', { method: 'POST', body: JSON.stringify(payload) });
        notify('Requisition created', form.title);
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      notify('Save failed', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (j: Job) => {
    if (!confirm(`Delete job "${j.title}"?`)) return;
    try {
      await apiFetch(`/api/jobs/${j.id}`, { method: 'DELETE' });
      notify('Requisition deleted', j.title);
      await load();
    } catch (err: any) {
      notify('Delete failed', err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Requisitions"
        title="Job openings."
        description="Active role mandates, compensation bands, skill eligibility, and applicant volume."
        actions={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New Requisition</Button>}
      />

      <Card className="p-3.5 flex flex-wrap items-end gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <label className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-2 mb-1.5">Search</label>
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 bottom-2.5 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Role title, company, or skill…"
            className="w-full h-9 pl-8 pr-3 rounded-[5px] border border-line bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select label="Department" value={dept} onChange={(e) => setDept(e.target.value)} options={DEPARTMENTS.map((d) => ({ label: d === 'All' ? 'All departments' : d, value: d }))} />
        </div>
        <div className="w-full sm:w-36">
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={['All', 'Open', 'Paused', 'Closed'].map((s) => ({ label: s === 'All' ? 'All statuses' : s, value: s }))} />
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No requisitions found" description="Adjust your filters or publish a new job opening." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((j) => (
            <Card key={j.id} className="p-5 flex flex-col justify-between gap-4 hover:border-ink-muted transition-colors">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-ink-muted">{j.company_name} · {j.department}</p>
                    <h3 className="font-serif text-[25px] leading-tight text-ink mt-1">{j.title}</h3>
                  </div>
                  <Badge tone={stageTone(j.status)}>{j.status}</Badge>
                </div>

                <p className="text-xs text-ink-2 mt-2.5 leading-relaxed line-clamp-2">{j.description}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-ink-2">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-ink-muted" /> {j.location}</span>
                  <span className="tabular-nums">{j.experience_min}–{j.experience_max} yrs</span>
                  <span className="tabular-nums font-medium text-ink">{formatCurrency(j.salary_min)}–{formatCurrency(j.salary_max)}</span>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3.5">
                  {j.required_skills.map((sk) => (
                    <Badge key={sk}>{sk}</Badge>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4 text-ink-2 tabular-nums">
                  <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 text-ink-muted" /> {j.applicants_count ?? 0} applicants</span>
                  <span>{j.openings} seat{j.openings > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(j)}>
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Button>
                  <button onClick={() => handleDelete(j)} className="p-1.5 text-ink-muted hover:text-danger rounded-[4px]" aria-label={`Delete ${j.title}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit requisition' : 'New requisition'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Role Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Select label="Company" value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value })} options={companies.map((c) => ({ label: c.name, value: c.id }))} />
            <Select label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} options={DEPARTMENTS.filter((d) => d !== 'All').map((d) => ({ label: d, value: d }))} />
            <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <Input label="Min Salary ($)" type="number" value={form.salary_min} onChange={(e) => setForm({ ...form, salary_min: Number(e.target.value) })} />
            <Input label="Max Salary ($)" type="number" value={form.salary_max} onChange={(e) => setForm({ ...form, salary_max: Number(e.target.value) })} />
            <Input label="Min Experience (yrs)" type="number" value={form.experience_min} onChange={(e) => setForm({ ...form, experience_min: Number(e.target.value) })} />
            <Input label="Max Experience (yrs)" type="number" value={form.experience_max} onChange={(e) => setForm({ ...form, experience_max: Number(e.target.value) })} />
            <Input label="Openings" type="number" min={1} value={form.openings} onChange={(e) => setForm({ ...form, openings: Number(e.target.value) })} />
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={['Open', 'Paused', 'Closed'].map((s) => ({ label: s, value: s }))} />
          </div>
          <Input label="Required Skills (comma-separated)" value={form.required_skills} onChange={(e) => setForm({ ...form, required_skills: e.target.value })} placeholder="TypeScript, React, SQL" />
          <Input label="Eligibility Summary" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} />
          <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Create Requisition'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
