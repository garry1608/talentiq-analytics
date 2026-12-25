import React, { useEffect, useState } from 'react';
import { Building2, LayoutGrid, List, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import type { Company } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Badge, stageTone } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { ErrorState, Skeleton } from '../components/ui/States';

const emptyCompany = {
  name: '',
  industry: '',
  location: '',
  size: '250–500',
  website: '',
  contact_name: '',
  contact_email: '',
  status: 'Active',
};

export function CompaniesPage() {
  const { notify } = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyCompany);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setCompanies(await apiFetch<Company[]>('/api/companies'));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyCompany);
    setModalOpen(true);
  };

  const openEdit = (c: Company) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      industry: c.industry,
      location: c.location,
      size: c.size,
      website: c.website || '',
      contact_name: c.contact_name || '',
      contact_email: c.contact_email || '',
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/companies/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        notify('Company updated', form.name);
      } else {
        await apiFetch('/api/companies', { method: 'POST', body: JSON.stringify(form) });
        notify('Company added', form.name);
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      notify('Save failed', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: Company) => {
    if (!confirm(`Delete ${c.name} and its linked job postings?`)) return;
    try {
      await apiFetch(`/api/companies/${c.id}`, { method: 'DELETE' });
      notify('Company removed', c.name);
      await load();
    } catch (err: any) {
      notify('Delete failed', err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Partner Network"
        title="Companies."
        description="Structured directory of hiring organizations with live requisition and conversion statistics."
        actions={
          <>
            <div className="flex rounded-[5px] border border-line bg-surface p-0.5">
              <button
                onClick={() => setView('cards')}
                className={`p-1.5 rounded-[4px] ${view === 'cards' ? 'bg-surface-2 text-ink' : 'text-ink-muted hover:text-ink'}`}
                aria-label="Card view"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setView('table')}
                className={`p-1.5 rounded-[4px] ${view === 'table' ? 'bg-surface-2 text-ink' : 'text-ink-muted hover:text-ink'}`}
                aria-label="Table view"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" /> Add Company
            </Button>
          </>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : view === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {companies.map((c) => (
            <Card key={c.id} className="p-5 flex flex-col justify-between gap-4 hover:border-ink-muted transition-colors">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="w-9 h-9 rounded-[5px] border border-line bg-surface-2 flex items-center justify-center text-ink">
                    <Building2 className="w-4 h-4" strokeWidth={1.6} />
                  </div>
                  <Badge tone={stageTone(c.status)}>{c.status}</Badge>
                </div>
                <h3 className="font-serif text-[23px] leading-tight text-ink">{c.name}</h3>
                <p className="text-xs text-ink-2 mt-1">{c.industry}</p>
                <div className="flex items-center gap-4 mt-3 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {c.location}</span>
                  <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" /> {c.size}</span>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-line text-center">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-ink-muted">Open</p>
                    <p className="text-base font-semibold tabular-nums text-ink">{c.open_jobs ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-ink-muted">Apps</p>
                    <p className="text-base font-semibold tabular-nums text-ink">{c.applications_count ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-ink-muted">Hires</p>
                    <p className="text-base font-semibold tabular-nums text-accent-text">{c.hires_count ?? 0}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 text-xs">
                  <span className="text-ink-muted truncate">{c.contact_name || 'No primary contact'}</span>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => openEdit(c)} className="p-1 text-ink-muted hover:text-ink" aria-label={`Edit ${c.name}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(c)} className="p-1 text-ink-muted hover:text-danger" aria-label={`Delete ${c.name}`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Industry</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Open Roles</th>
                  <th className="py-3 px-4">Hires</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-2/40">
                    <td className="py-3 px-4 font-medium text-ink">{c.name}</td>
                    <td className="py-3 px-4 text-xs text-ink-2">{c.industry}</td>
                    <td className="py-3 px-4 text-xs text-ink-2">{c.location}</td>
                    <td className="py-3 px-4 text-xs tabular-nums text-ink-2">{c.size}</td>
                    <td className="py-3 px-4 text-xs tabular-nums font-medium">{c.open_jobs ?? 0}</td>
                    <td className="py-3 px-4 text-xs tabular-nums font-medium text-accent-text">{c.hires_count ?? 0}</td>
                    <td className="py-3 px-4"><Badge tone={stageTone(c.status)}>{c.status}</Badge></td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(c)} className="p-1.5 text-ink-muted hover:text-ink"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(c)} className="p-1.5 text-ink-muted hover:text-danger ml-1"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit company' : 'Add company'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Company Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Industry" required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            <Input label="Location" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <Select
              label="Organization Size"
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              options={['50–100', '100–250', '250–500', '500–1,000', '1,000–2,500', '2,500+'].map((s) => ({ label: s, value: s }))}
            />
            <Input label="Primary Contact" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            <Input label="Contact Email" type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
            <Input label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={['Active', 'Hiring Paused', 'Inactive'].map((s) => ({ label: s, value: s }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Add Company'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
