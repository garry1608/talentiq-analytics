import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Mail, MapPin, Phone, GraduationCap } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { DEPARTMENTS, SOURCES, formatCurrency, getInitials } from '../lib/utils';
import type { Candidate } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Badge, stageTone } from '../components/ui/Badge';
import { Drawer, Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

const PAGE_SIZE = 10;

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  location: 'Remote (US)',
  current_role: '',
  department: 'Engineering',
  experience_years: 4,
  education: '',
  skills: '',
  source: 'Direct',
  expected_salary: 135000,
  status: 'Active',
  resume_text: '',
};

export function CandidatesPage() {
  const { notify } = useToast();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<Candidate | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await apiFetch<Candidate[]>('/api/candidates');
      setCandidates(rows);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (deptFilter !== 'All' && c.department !== deptFilter) return false;
      if (sourceFilter !== 'All' && c.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.current_role.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [candidates, search, deptFilter, sourceFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, deptFilter, sourceFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (c: Candidate) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      email: c.email,
      phone: c.phone || '',
      location: c.location,
      current_role: c.current_role,
      department: c.department,
      experience_years: c.experience_years,
      education: c.education || '',
      skills: c.skills.join(', '),
      source: c.source,
      expected_salary: c.expected_salary,
      status: c.status,
      resume_text: c.resume_text || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/candidates/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        notify('Candidate updated', `${form.name} saved.`);
      } else {
        await apiFetch('/api/candidates', { method: 'POST', body: JSON.stringify(form) });
        notify('Candidate added', `${form.name} added to talent pool.`);
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      notify('Save failed', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: Candidate) => {
    if (!confirm(`Delete candidate ${c.name}? This will remove linked applications.`)) return;
    try {
      await apiFetch(`/api/candidates/${c.id}`, { method: 'DELETE' });
      notify('Candidate removed', `${c.name} deleted.`);
      if (selected?.id === c.id) setSelected(null);
      await load();
    } catch (err: any) {
      notify('Delete failed', err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Talent Pool"
        title="Candidates."
        description="Searchable directory of evaluated talent with skill profiles, match scores, and sourcing metadata."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Candidate
          </Button>
        }
      />

      {/* Filters */}
      <Card className="p-3.5 flex flex-wrap items-end gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <label className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-2 mb-1.5">Search</label>
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 bottom-2.5 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, role, email, or skill…"
            className="w-full h-9 pl-8 pr-3 rounded-[5px] border border-line bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select
            label="Department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            options={DEPARTMENTS.map((d) => ({ label: d === 'All' ? 'All departments' : d, value: d }))}
          />
        </div>
        <div className="w-full sm:w-40">
          <Select
            label="Source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            options={[{ label: 'All sources', value: 'All' }, ...SOURCES.map((s) => ({ label: s, value: s }))]}
          />
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No candidates match"
          description="Try broadening your search filters or add a new candidate profile."
          action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Add Candidate</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Skills</th>
                  <th className="py-3 px-4">Match</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Compensation</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {paged.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-surface-2/40 transition-colors cursor-pointer"
                    onClick={() => setSelected(c)}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <span className="w-8 h-8 rounded-[5px] border border-line bg-surface-2 text-ink flex items-center justify-center text-xs font-medium shrink-0">
                          {getInitials(c.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">{c.name}</p>
                          <p className="text-xs text-ink-muted truncate">{c.current_role || c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-2 whitespace-nowrap">{c.department}</td>
                    <td className="py-3 px-4 text-xs tabular-nums text-ink whitespace-nowrap">{c.experience_years} yrs</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 flex-wrap max-w-[220px]">
                        {c.skills.slice(0, 2).map((sk) => (
                          <Badge key={sk}>{sk}</Badge>
                        ))}
                        {c.skills.length > 2 && (
                          <span className="text-[11px] text-ink-muted tabular-nums">+{c.skills.length - 2}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums font-medium text-ink">
                      {c.best_match ? `${c.best_match}%` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={stageTone(c.latest_stage || c.status)}>
                        {c.latest_stage || c.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-ink-2 whitespace-nowrap">
                      {formatCurrency(c.expected_salary)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openEdit(c)}
                        className="p-1.5 text-ink-muted hover:text-ink rounded-[4px] hover:bg-surface-2"
                        aria-label={`Edit ${c.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="p-1.5 text-ink-muted hover:text-danger rounded-[4px] hover:bg-danger/10 ml-1"
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </Card>
      )}

      {/* Profile Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected ? `${selected.current_role} · ${selected.department}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone={stageTone(selected.latest_stage || selected.status)}>
                {selected.latest_stage || selected.status}
              </Badge>
              <Badge>{selected.source}</Badge>
              {selected.best_match && <Badge tone="sage">{selected.best_match}% Best Match</Badge>}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border-y border-line py-4">
              <div className="flex items-center gap-2 text-ink-2">
                <Mail className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                <span className="truncate">{selected.email}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-2">
                <Phone className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                <span>{selected.phone || 'Not listed'}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-2">
                <MapPin className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                <span>{selected.location}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-2">
                <GraduationCap className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                <span className="truncate">{selected.education || '—'}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[5px] border border-line bg-bg p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">Experience</p>
                <p className="text-lg font-semibold tabular-nums mt-0.5">{selected.experience_years}y</p>
              </div>
              <div className="rounded-[5px] border border-line bg-bg p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">Expected</p>
                <p className="text-lg font-semibold tabular-nums mt-0.5">{formatCurrency(selected.expected_salary)}</p>
              </div>
              <div className="rounded-[5px] border border-line bg-bg p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">Rating</p>
                <p className="text-lg font-semibold tabular-nums mt-0.5">{selected.rating.toFixed(1)}</p>
              </div>
            </div>

            <div>
              <h4 className="text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2.5">Core Skills</h4>
              <div className="flex flex-wrap gap-1.5">
                {selected.skills.map((s) => (
                  <Badge key={s} tone="neutral">{s}</Badge>
                ))}
              </div>
            </div>

            {selected.resume_text && (
              <div>
                <h4 className="text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">Resume Summary</h4>
                <pre className="whitespace-pre-wrap font-sans text-xs text-ink-2 bg-bg border border-line rounded-[5px] p-4 leading-relaxed">
                  {selected.resume_text}
                </pre>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button variant="primary" size="sm" onClick={() => { setSelected(null); openEdit(selected); }}>
                <Pencil className="w-3.5 h-3.5" /> Edit Profile
              </Button>
              <Button variant="danger" size="sm" onClick={() => handleDelete(selected)}>
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit candidate' : 'Add candidate'}
        subtitle="Saved directly to the TalentIQ SQLite database."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Current Role" value={form.current_role} onChange={(e) => setForm({ ...form, current_role: e.target.value })} />
            <Select
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              options={DEPARTMENTS.filter((d) => d !== 'All').map((d) => ({ label: d, value: d }))}
            />
            <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Experience (Years)" type="number" step="0.1" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: Number(e.target.value) })} />
            <Input label="Expected Salary ($)" type="number" step="500" value={form.expected_salary} onChange={(e) => setForm({ ...form, expected_salary: Number(e.target.value) })} />
            <Select
              label="Sourcing Channel"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              options={SOURCES.map((s) => ({ label: s, value: s }))}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={['Active', 'Interviewing', 'Archived'].map((s) => ({ label: s, value: s }))}
            />
          </div>
          <Input label="Education" value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} placeholder="M.S. Computer Science" />
          <Input label="Skills (comma-separated)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="TypeScript, React, SQL, AWS" />
          <Textarea label="Resume Snippet" rows={3} value={form.resume_text} onChange={(e) => setForm({ ...form, resume_text: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Add Candidate'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
