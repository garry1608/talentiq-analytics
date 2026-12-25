import React, { useEffect, useMemo, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { DEPARTMENTS, PIPELINE_STAGES, cn } from '../lib/utils';
import type { Application } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { ErrorState, Skeleton } from '../components/ui/States';

const STAGE_ACCENTS: Record<string, string> = {
  Applied: 'bg-[#87969C]',
  Screening: 'bg-[#C5B49A]',
  Interview: 'bg-[#9C96AD]',
  Offer: 'bg-[#A97A3F]',
  Hired: 'bg-[#83BD99]',
  Rejected: 'bg-[#B96F59]',
};

export function PipelinePage() {
  const { notify } = useToast();
  const [apps, setApps] = useState<Application[]>([]);
  const [dept, setDept] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dragId, setDragId] = useState<number | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setApps(await apiFetch<Application[]>('/api/applications'));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(
    () => apps.filter((a) => dept === 'All' || a.department === dept),
    [apps, dept]
  );

  const moveStage = async (appId: number, nextStage: Application['stage']) => {
    const existing = apps.find((a) => a.id === appId);
    if (!existing || existing.stage === nextStage) return;

    // Optimistic update
    setApps((prev) => prev.map((a) => (a.id === appId ? { ...a, stage: nextStage } : a)));
    try {
      await apiFetch(`/api/applications/${appId}`, {
        method: 'PUT',
        body: JSON.stringify({ stage: nextStage }),
      });
      notify('Stage updated', `${existing.candidate_name} moved to ${nextStage}.`);
    } catch (err: any) {
      // Revert on failure
      setApps((prev) => prev.map((a) => (a.id === appId ? existing : a)));
      notify('Move failed', err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workflow"
        title="Recruitment pipeline."
        description="Drag candidates across stages or use the stage selector on any card. Changes persist immediately in SQLite."
        actions={
          <div className="w-48">
            <Select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              options={DEPARTMENTS.map((d) => ({ label: d === 'All' ? 'All departments' : d, value: d }))}
            />
          </div>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {PIPELINE_STAGES.map((s) => <Skeleton key={s} className="h-96" />)}
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-cols-6 gap-3.5 min-w-[1180px]">
            {PIPELINE_STAGES.map((stage) => {
              const items = filtered.filter((a) => a.stage === stage);
              const isOver = overStage === stage;
              return (
                <div
                  key={stage}
                  onDragOver={(e) => { e.preventDefault(); setOverStage(stage); }}
                  onDragLeave={() => setOverStage(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOverStage(null);
                    const idStr = e.dataTransfer.getData('text/plain');
                    const id = dragId ?? Number(idStr);
                    if (id) moveStage(id, stage);
                    setDragId(null);
                  }}
                  className={cn(
                    'rounded-[6px] border border-line bg-surface-2/60 flex flex-col min-h-[540px] transition-colors',
                    isOver && 'border-[#83BD99] bg-[#83BD99]/10'
                  )}
                >
                  <div className="px-3 py-2.5 border-b border-line flex items-center justify-between bg-surface rounded-t-[6px]">
                    <div className="flex items-center gap-2">
                      <span className={cn('w-2 h-2 rounded-[2px]', STAGE_ACCENTS[stage])} />
                      <h3 className="text-xs font-semibold text-ink">{stage}</h3>
                    </div>
                    <span className="text-[11px] tabular-nums text-ink-muted font-medium">{items.length}</span>
                  </div>

                  <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                    {items.map((app) => (
                      <Card
                        key={app.id}
                        draggable
                        onDragStart={(e) => {
                          setDragId(app.id);
                          e.dataTransfer.setData('text/plain', String(app.id));
                        }}
                        onDragEnd={() => { setDragId(null); setOverStage(null); }}
                        className={cn(
                          'p-3 space-y-2 cursor-grab active:cursor-grabbing hover:border-ink-muted transition-colors',
                          dragId === app.id && 'opacity-50'
                        )}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <p className="text-xs font-semibold text-ink leading-snug">{app.candidate_name}</p>
                          <GripVertical className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                        </div>
                        <p className="text-[11px] text-ink-2 leading-tight">{app.job_title}</p>
                        <p className="text-[10px] text-ink-muted truncate">{app.company_name}</p>
                        <div className="flex items-center justify-between pt-1.5 border-t border-line/70">
                          <Badge tone={app.match_score >= 80 ? 'sage' : 'neutral'} className="tabular-nums">
                            {app.match_score}% match
                          </Badge>
                          <select
                            aria-label={`Change stage for ${app.candidate_name}`}
                            value={app.stage}
                            onChange={(e) => moveStage(app.id, e.target.value as Application['stage'])}
                            className="text-[10px] bg-transparent border border-line rounded-[3px] px-1 py-0.5 text-ink-2 cursor-pointer"
                          >
                            {PIPELINE_STAGES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </Card>
                    ))}
                    {items.length === 0 && (
                      <p className="text-[11px] text-ink-muted text-center py-8 border border-dashed border-line/80 rounded-[5px]">
                        Drop candidate here
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
