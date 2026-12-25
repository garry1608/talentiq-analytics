import React, { useRef, useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../lib/toast';
import { Card, PageHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

interface CopilotAnswer {
  title: string;
  answer: string;
  metrics?: { label: string; value: string }[];
  table?: { columns: string[]; rows: string[][] };
  suggestions?: string[];
  sourceNote?: string;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text?: string;
  data?: CopilotAnswer;
}

const SUGGESTED = [
  'What are our biggest skill gaps right now?',
  'Summarize the recruitment funnel conversion rates.',
  'Which sourcing channel has the best hire rate?',
  'Show compensation benchmarks by department.',
  'What does our predictive offer acceptance risk look like?',
];

export function CopilotPage() {
  const { notify } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', text: q }]);
    setInput('');
    setLoading(true);
    try {
      const historyPayload = messages.slice(-8).map((m) => ({
        role: m.role,
        text: m.role === 'user' ? m.text || '' : m.data?.answer || '',
      }));
      const data = await apiFetch<CopilotAnswer>('/api/copilot/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q, history: historyPayload }),
      });
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', data }]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err: any) {
      notify('Query failed', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[560px]">
      <PageHeader
        eyebrow="Conversational Analytics"
        title="TalentIQ Copilot."
        description="Data-grounded answers computed live from your recruitment database. No fabricated metrics."
      />

      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-6">
              <div className="w-10 h-10 rounded-[6px] border border-line bg-surface-2 flex items-center justify-center text-accent-text mb-4">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="font-serif text-[32px] text-ink leading-tight">
                What would you like to understand?
              </h2>
              <p className="text-sm text-ink-2 mt-2 max-w-md">
                Ask about skill demand, funnel bottlenecks, sourcing efficiency, compensation bands, or forecast risk.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-7 w-full text-left">
                {SUGGESTED.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => ask(prompt)}
                    className="rounded-[5px] border border-line bg-bg px-3.5 py-3 text-xs text-ink hover:border-[#252628] dark:hover:border-[#83BD99] hover:bg-surface transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-xl rounded-[6px] bg-[#252628] text-[#F6F5F0] dark:bg-[#F6F5F0] dark:text-[#1C1D1F] px-4 py-2.5 text-sm">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-2xl w-full rounded-[6px] border border-line bg-bg p-5 space-y-4">
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-accent-text">
                      <Sparkles className="w-3 h-3" />
                      {msg.data?.title}
                    </div>
                    <p className="text-sm text-ink leading-relaxed">{msg.data?.answer}</p>

                    {msg.data?.metrics && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {msg.data.metrics.map((m) => (
                          <div key={m.label} className="rounded-[5px] border border-line bg-surface p-2.5">
                            <p className="text-[10px] uppercase tracking-[0.08em] text-ink-muted">{m.label}</p>
                            <p className="text-lg font-semibold tabular-nums text-ink mt-0.5">{m.value}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.data?.table && (
                      <div className="overflow-x-auto rounded-[5px] border border-line bg-surface">
                        <table className="w-full text-left text-xs border-collapse tabular-nums">
                          <thead>
                            <tr className="border-b border-line bg-surface-2/60 text-[10px] uppercase tracking-[0.1em] text-ink-2">
                              {msg.data.table.columns.map((c) => (
                                <th key={c} className="py-2 px-3">{c}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {msg.data.table.rows.map((r, i) => (
                              <tr key={i}>
                                {r.map((cell, j) => (
                                  <td key={j} className="py-2 px-3 text-ink-2 first:font-medium first:text-ink">{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {msg.data?.suggestions && msg.data.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.data.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => ask(s)}
                            disabled={loading}
                            className="rounded-[4px] border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-2 hover:text-ink hover:border-[#252628] dark:hover:border-[#83BD99] transition-colors disabled:opacity-50"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.data?.sourceNote && (
                      <p className="text-[11px] text-ink-muted border-t border-line pt-2.5">
                        {msg.data.sourceNote}
                      </p>
                    )}
                  </div>
                </div>
              )
            )
          )}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-[6px] border border-line bg-bg px-4 py-3 text-xs text-ink-muted">
                Thinking with live database context…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => { e.preventDefault(); ask(input); }}
          className="border-t border-line p-3.5 bg-surface flex items-center gap-2.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skill gaps, conversion rates, salaries, channels, or forecasts…"
            className="flex-1 h-10 rounded-[5px] border border-line bg-bg px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none"
          />
          <Button type="submit" loading={loading} className="h-10 px-4">
            <Send className="w-3.5 h-3.5" />
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
