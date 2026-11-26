import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, X } from 'lucide-react';

interface SqlMessagesBannerProps {
  title: string;
  executedSql?: string;
  messages?: string[];
  onDismiss?: () => void;
}

export function SqlMessagesBanner({
  title,
  executedSql,
  messages,
  onDismiss,
}: SqlMessagesBannerProps) {
  const [showSql, setShowSql] = useState(false);

  return (
    <div
      data-testid="sql-success-banner"
      className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3.5 text-emerald-950"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div className="space-y-1.5">
            <h4 className="text-sm font-semibold text-emerald-950">{title}</h4>
            {messages && messages.length > 0 && (
              <ul className="space-y-0.5 text-xs text-emerald-800">
                {messages.map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            )}
            {executedSql && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowSql((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900"
                >
                  {showSql ? (
                    <>
                      Сховати SQL <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Показати SQL-виклик <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
                {showSql && (
                  <pre className="mt-1.5 overflow-x-auto rounded-xl bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300">
                    {executedSql}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
