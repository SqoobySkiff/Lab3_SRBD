import { useEffect, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { api, SqlApiError } from '../api/client';
import type {
  AddProductResult,
  ApiErrorResponse,
  CatalogLookups,
  CommandExecutionResult,
  ProductMasterDetail,
} from '../types/api';
import { SqlExceptionAlert } from './SqlExceptionAlert';

interface EditProductModalProps {
  open: boolean;
  product: ProductMasterDetail | null;
  lookups: CatalogLookups | null;
  onClose: () => void;
  onSuccess: (result: CommandExecutionResult<AddProductResult>) => void;
}

export function EditProductModal({
  open,
  product,
  lookups,
  onClose,
  onSuccess,
}: EditProductModalProps) {
  const [productName, setProductName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [brandId, setBrandId] = useState('1');
  const [sectionId, setSectionId] = useState('1');
  const [description, setDescription] = useState('');
  const [bypassValidation, setBypassValidation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | string | null>(null);

  useEffect(() => {
    if (!open || !product) return;
    setError(null);
    setBypassValidation(false);
    setProductName(product.productName);
    setPrice(String(product.price));
    setQuantity(String(product.quantity));
    setBrandId(String(product.brandId));
    setSectionId(String(product.sectionId));
    setDescription(product.description ?? '');
  }, [open, product]);

  if (!open || !product) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setError(null);

    const parsedPrice = Number(price);
    const parsedQty = Number(quantity);

    if (!bypassValidation) {
      if (!productName.trim()) {
        setError('Назва товару не може бути порожньою.');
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
      const res = await api.updateProduct(product.productId, {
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
        setError(err instanceof Error ? err.message : 'Помилка оновлення товару');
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
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Редагувати товар</h3>
              <p className="text-xs text-slate-500">
                {product.sku} · dbo.usp_UpdateProduct
              </p>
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
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Назва товару</label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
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
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Залишок на складі
              </label>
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
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Опис</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
            Пропустити перевірку форми (тест THROW 50007)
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
              {submitting ? 'Збереження...' : 'Зберегти зміни'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
