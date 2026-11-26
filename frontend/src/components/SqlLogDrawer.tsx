import { Terminal, Trash2, X } from 'lucide-react';
import type { SqlActivityEntry } from '../types/api';

interface SqlLogDrawerProps {
  open: boolean;
  entries: SqlActivityEntry[];
  onClose: () => void;
  onClear: () => void;
}

export function SqlLogDrawer({ open, entries, onClose, onClear }: SqlLogDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Terminal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Журнал SQL-викликів</h3>
              <p className="text-xs text-slate-500">Процедури, функції та перехоплені помилки</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                title="Очистити журнал"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
              Тут з&apos;являтимуться виконані процедури, функції та перехоплені SQL-виключення.
            </div>
          ) : (
            entries.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 text-xs ${
                  item.status === 'ok'
                    ? 'border-slate-200 bg-slate-50/60'
                    : 'border-rose-200 bg-rose-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-slate-800">{item.operation}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      item.status === 'ok'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {item.status === 'ok' ? 'OK' : `#${item.errorNumber}`}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{item.timestamp}</p>
                <p className="mt-2 break-all rounded-lg bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-700 ring-1 ring-slate-200/80">
                  {item.sql}
                </p>
                {item.messages.length > 0 && (
                  <p className="mt-2 text-slate-600">{item.messages.join(' · ')}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
