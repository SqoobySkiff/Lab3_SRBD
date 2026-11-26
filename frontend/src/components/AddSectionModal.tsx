import { useEffect, useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import { api, SqlApiError } from '../api/client';
import type { ApiErrorResponse, CommandExecutionResult, InsertSectionResult } from '../types/api';
import { SqlExceptionAlert } from './SqlExceptionAlert';

interface AddSectionModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (result: CommandExecutionResult<InsertSectionResult>) => void;
}

export function AddSectionModal({ open, onClose, onSuccess }: AddSectionModalProps) {
  const [newName, setNewName] = useState('');
  const [floor, setFloor] = useState('1');
  const [newInfo, setNewInfo] = useState('');
  const [bypassValidation, setBypassValidation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBypassValidation(false);
    setNewName('');
    setFloor('1');
    setNewInfo('');
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedFloor = Number(floor);
    if (!bypassValidation) {
      if (!newName.trim()) {
        setError('Вкажіть назву нового відділу.');
        return;
      }
      if (!Number.isInteger(parsedFloor) || parsedFloor < 1 || parsedFloor > 5) {
        setError('Номер поверху має бути від 1 до 5.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await api.insertSection({
        newSectionName: newName,
        floorNumber: Number.isNaN(parsedFloor) ? 0 : parsedFloor,
        newSectionInfo: newInfo.trim() || null,
      });
      onSuccess(res);
      onClose();
    } catch (err) {
      if (err instanceof SqlApiError) {
        setError(err.details);
      } else {
        setError(err instanceof Error ? err.message : 'Помилка виконання процедури');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FolderPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Новий відділ</h3>
              <p className="text-xs text-slate-500">Процедура dbo.usp_InsertSection</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Назва відділу</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Наприклад, Кабелі та живлення"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Поверх (1–5)</label>
            <input
              type="number"
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Опис відділу</label>
            <input
              type="text"
              value={newInfo}
              onChange={(e) => setNewInfo(e.target.value)}
              placeholder="Необов'язково"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <SqlExceptionAlert error={error} onDismiss={() => setError(null)} />

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={bypassValidation}
              onChange={(e) => setBypassValidation(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
            Пропустити перевірку форми (тест THROW 50004 / 50005)
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Додавання...' : 'Додати відділ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
