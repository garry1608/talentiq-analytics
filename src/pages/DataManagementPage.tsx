import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, UploadCloud } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { downloadTextFile, formatShortDate, parseCsvText } from '../lib/utils';
import type { ImportHistoryItem } from '../types';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import { Badge, stageTone } from '../components/ui/Badge';

const CANDIDATE_TEMPLATE = `name,email,department,current_role,location,experience_years,skills,source,expected_salary
Amina Okafor,amina.okafor@example.com,Engineering,Senior Platform Engineer,Remote (US),6,TypeScript;Node.js;AWS;Docker,Referral,168000
Tobias Lind,tobias.lind@example.com,Data & AI,Analytics Engineer,Chicago,4,SQL;dbt;Python;Snowflake,LinkedIn,138000`;

const COMPANY_TEMPLATE = `name,industry,location,size
Quarry Robotics,Robotics,Pittsburgh,250-500
Solstice Bio,Biotech,San Diego,100-250`;

export function DataManagementPage() {
  const { notify } = useToast();
  const [targetType, setTargetType] = useState<'candidates' | 'companies'>('candidates');
  const [filename, setFilename] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [importing, setImporting] = useState(false);

  const loadHistory = () => {
    apiFetch<ImportHistoryItem[]>('/api/imports/history').then(setHistory).catch(() => {});
  };

  useEffect(() => { loadHistory(); }, []);

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvText(text);
    setFilename(file.name);
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    notify('CSV parsed', `Loaded ${parsed.rows.length} rows from ${file.name}.`);
  };

  const validCount = rows.filter((r) =>
    targetType === 'companies' ? Boolean(r.name && r.industry) : Boolean(r.name && r.email)
  ).length;

  const commitImport = async () => {
    if (!rows.length) return;
    setImporting(true);
    try {
      const res = await apiFetch<{ imported: number; failed: number; total: number }>('/api/imports/commit', {
        method: 'POST',
        body: JSON.stringify({ filename: filename || 'upload.csv', targetType, rows }),
      });
      notify('Import complete', `${res.imported} imported, ${res.failed} skipped (duplicates or invalid).`);
      setRows([]);
      setHeaders([]);
      setFilename('');
      loadHistory();
    } catch (err: any) {
      notify('Import failed', err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Data Operations"
        title="Data management."
        description="Upload validated CSV batches into the SQLite database, inspect schema previews, and audit prior imports."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              downloadTextFile(
                targetType === 'candidates' ? 'candidates_template.csv' : 'companies_template.csv',
                targetType === 'candidates' ? CANDIDATE_TEMPLATE : COMPANY_TEMPLATE
              )
            }
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </Button>
        }
      />

      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="w-full sm:w-56">
            <Select
              label="Target Entity"
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as 'candidates' | 'companies')}
              options={[
                { label: 'Candidates', value: 'candidates' },
                { label: 'Companies', value: 'companies' },
              ]}
            />
          </div>
          <p className="text-xs text-ink-muted">
            Required columns:{' '}
            <code className="bg-surface-2 px-1.5 py-0.5 rounded-[3px] text-ink">
              {targetType === 'candidates' ? 'name, email' : 'name, industry'}
            </code>
          </p>
        </div>

        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="flex flex-col items-center justify-center border border-dashed border-line rounded-[6px] bg-bg py-12 px-6 text-center cursor-pointer hover:border-[#252628] dark:hover:border-[#83BD99] transition-colors"
        >
          <input type="file" accept=".csv" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          <UploadCloud className="w-6 h-6 text-ink-muted mb-2.5" strokeWidth={1.6} />
          <p className="text-sm font-medium text-ink">
            {filename ? filename : 'Drop a CSV file here or click to browse'}
          </p>
          <p className="text-xs text-ink-muted mt-1">
            UTF-8 comma-separated files supported. Preview appears before database commit.
          </p>
        </label>

        {rows.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[5px] border border-line bg-surface-2/60 px-4 py-3 text-xs">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-success" />
                <span className="text-ink">
                  <strong className="tabular-nums">{validCount}</strong> of{' '}
                  <strong className="tabular-nums">{rows.length}</strong> rows passed required-column validation.
                </span>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => { setRows([]); setFilename(''); }}>Clear</Button>
                <Button size="sm" loading={importing} onClick={commitImport}>Commit Import</Button>
              </div>
            </div>

            <div className="overflow-x-auto border border-line rounded-[5px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-2/60 text-[10px] uppercase tracking-[0.1em] text-ink-2">
                    {headers.map((h) => (
                      <th key={h} className="py-2 px-3 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.slice(0, 8).map((r, i) => (
                    <tr key={i}>
                      {headers.map((h) => (
                        <td key={h} className="py-2 px-3 text-ink-2 whitespace-nowrap">{r[h] || '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h3 className="font-serif text-2xl text-ink">Import History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2/60 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-2">
                <th className="py-3 px-4">File</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4 text-right">Imported</th>
                <th className="py-3 px-4 text-right">Skipped</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Uploaded By</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {history.map((h) => (
                <tr key={h.id} className="hover:bg-surface-2/40">
                  <td className="py-3 px-4 font-medium text-ink">{h.filename}</td>
                  <td className="py-3 px-4 text-xs capitalize text-ink-2">{h.target_type}</td>
                  <td className="py-3 px-4 text-right text-xs tabular-nums text-accent-text font-medium">{h.imported_rows}</td>
                  <td className="py-3 px-4 text-right text-xs tabular-nums text-ink-2">{h.failed_rows}</td>
                  <td className="py-3 px-4"><Badge tone={stageTone(h.status)}>{h.status}</Badge></td>
                  <td className="py-3 px-4 text-xs text-ink-2">{h.uploaded_by}</td>
                  <td className="py-3 px-4 text-xs text-ink-muted tabular-nums">{formatShortDate(h.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
