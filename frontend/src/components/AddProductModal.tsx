import { useEffect, useState } from 'react';
import { PackagePlus, X } from 'lucide-react';
import { api, SqlApiError } from '../api/client';
import type {
  AddProductResult,
  ApiErrorResponse,
  CatalogLookups,
  CommandExecutionResult,
} from '../types/api';
import { SqlExceptionAlert } from './SqlExceptionAlert';

interface AddProductModalProps {
  open: boolean;
  lookups: CatalogLookups | null;
  initialSectionId?: number | null;
  onClose: () => void;
  onSuccess: (result: CommandExecutionResult<AddProductResult>) => void;
}

export function AddProductModal({
  open,
  lookups,
  initialSectionId,
  onClose,
  onSuccess,
}: AddProductModalProps) {
  const [sku, setSku] = useState('');
  const [productName, setProductName] = useState('');
  const [price, setPrice] = useState('4500');
  const [quantity, setQuantity] = useState('10');
  const [brandId, setBrandId] = useState('1');
  const [sectionId, setSectionId] = useState('1');
  const [description, setDescription] = useState('');
  const [bypassValidation, setBypassValidation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBypassValidation(false);
    setSku(`NEW-${Math.floor(1000 + Math.random() * 8999)}`);
    setProductName('');
    setPrice('4500');
    setQuantity('10');
    setBrandId(String(lookups?.brands[0]?.brandId ?? 1));
    setSectionId(String(initialSectionId ?? lookups?.sections[0]?.sectionId ?? 1));
    setDescription('');
  }, [open, lookups, initialSectionId]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price);
    const parsedQty = Number(quantity);

    if (!bypassValidation) {
      if (!sku.trim() || !productName.trim()) {
        setError('Заповніть артикул (SKU) та назву товару.');
        return;
      }
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setError('Ціна товару має бути більшою за 0.');
        return;
      }
      if (!Number.isInteger(parsedQty) || parsedQty < 0) {
        setError('Залишок не може бути від’ємним.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await api.addProduct({
        sku,
        productName,
        price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
        quantity: Number.isFinite(parsedQty) ? Math.trunc(parsedQty) : 0,
        brandId: Number(brandId) || 0,
        sectionId: Number(sectionId) || 0,
        description: description.trim() || null,
      });
      onSuccess(res);
      onClose();
    } catch (err) {
      if (err instanceof SqlApiError) {
        setError(err.details);
      } else {
        setError(err instanceof Error ? err.message : 'Невідома помилка запиту');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <PackagePlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Новий товар</h3>
              <p className="text-xs text-slate-500">Процедура dbo.usp_AddProduct</p>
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Артикул (SKU)</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Назва товару</label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="Наприклад, Монітор ASUS TUF 27"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Ціна, ₴</label>
              <input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Кількість на складі</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Виробник</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {(lookups?.brands ?? []).map((b) => (
                  <option key={b.brandId} value={b.brandId}>
                    {b.brandName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Відділ</label>
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {(lookups?.sections ?? []).map((s) => (
                  <option key={s.sectionId} value={s.sectionId}>
                    {s.sectionName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Короткий опис</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="Необов'язково"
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
            Пропустити перевірку форми (тест виключень БД)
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
              {submitting ? 'Додавання...' : 'Додати товар'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
