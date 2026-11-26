import { useEffect, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { api, SqlApiError } from '../api/client';
import type {
  AddStaffResult,
  ApiErrorResponse,
  CommandExecutionResult,
  SectionLookup,
} from '../types/api';
import { SqlExceptionAlert } from './SqlExceptionAlert';

interface AddStaffModalProps {
  open: boolean;
  sections: SectionLookup[];
  initialSectionId?: number | null;
  onClose: () => void;
  onSuccess: (result: CommandExecutionResult<AddStaffResult>) => void;
}

export function AddStaffModal({
  open,
  sections,
  initialSectionId,
  onClose,
  onSuccess,
}: AddStaffModalProps) {
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('Консультант');
  const [homeAddress, setHomeAddress] = useState('');
  const [phone, setPhone] = useState('+380');
  const [sectionId, setSectionId] = useState('1');
  const [bypassValidation, setBypassValidation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBypassValidation(false);
    setFullName('');
    setPosition('Консультант');
    setHomeAddress('');
    setPhone('+380');
    setSectionId(String(initialSectionId ?? sections[0]?.sectionId ?? 1));
  }, [open, initialSectionId, sections]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!bypassValidation) {
      if (!fullName.trim() || !homeAddress.trim() || !phone.trim()) {
        setError('Заповніть ПІБ, адресу та номер телефону працівника.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await api.addStaff({
        fullName,
        position,
        homeAddress,
        phone,
        sectionId: Number(sectionId) || 0,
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
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Новий працівник</h3>
              <p className="text-xs text-slate-500">Процедура dbo.usp_AddStaff</p>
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
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">ПІБ</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Наприклад, Сидоренко Іван Олегович"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Посада</label>
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Телефон</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+380671234567"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Домашня адреса</label>
            <input
              type="text"
              value={homeAddress}
              onChange={(e) => setHomeAddress(e.target.value)}
              placeholder="м. Харків, вул. ..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Відділ</label>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {sections.map((s) => (
                <option key={s.sectionId} value={s.sectionId}>
                  {s.sectionName}
                </option>
              ))}
            </select>
          </div>

          <SqlExceptionAlert error={error} onDismiss={() => setError(null)} />

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={bypassValidation}
              onChange={(e) => setBypassValidation(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
            Пропустити перевірку форми (тест THROW 50008)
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
              {submitting ? 'Додавання...' : 'Додати працівника'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
