import { useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Database, X } from 'lucide-react';
import type { ApiErrorResponse } from '../types/api';

interface SqlExceptionAlertProps {
  error: ApiErrorResponse | string | null;
  onDismiss?: () => void;
  defaultExpandedDetails?: boolean;
}

export function SqlExceptionAlert({
  error,
  onDismiss,
  defaultExpandedDetails = false,
}: SqlExceptionAlertProps) {
  const [showTech, setShowTech] = useState(defaultExpandedDetails);

  if (!error) return null;

  if (typeof error === 'string') {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3.5 text-sm text-rose-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="font-medium">{error}</p>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="sql-exception-alert"
      className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-rose-600 px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
                SQL #{error.errorNumber}
              </span>
              {error.procedure && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-0.5 font-mono text-xs text-slate-700 ring-1 ring-rose-200/80">
                  <Database className="h-3 w-3 text-rose-500" />
                  {error.procedure}
                </span>
              )}
              <span className="text-xs font-medium text-rose-700">{error.category}</span>
            </div>

            <p className="text-sm font-semibold text-rose-950">{error.message}</p>

            {error.hint && (
              <p className="text-xs leading-relaxed text-slate-700">{error.hint}</p>
            )}

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowTech((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 transition hover:text-rose-900"
              >
                {showTech ? (
                  <>
                    Сховати технічні деталі <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Технічні деталі SQL Server <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>

              {showTech && (
                <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-white/90 p-3 font-mono text-xs text-slate-700 ring-1 ring-rose-200/70 sm:grid-cols-4">
                  <div>
                    <span className="block text-[10px] font-sans uppercase text-slate-400">Error</span>
                    <span className="font-semibold text-rose-700">{error.errorNumber}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-sans uppercase text-slate-400">Severity</span>
                    <span className="font-semibold">{error.severity}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-sans uppercase text-slate-400">State / Line</span>
                    <span className="font-semibold">
                      {error.state} / {error.lineNumber}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-sans uppercase text-slate-400">Server</span>
                    <span className="font-semibold">{error.server ?? '—'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100"
            title="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
