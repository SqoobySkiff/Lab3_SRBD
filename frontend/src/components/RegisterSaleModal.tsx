import { useEffect, useState } from 'react';
import { Receipt, X } from 'lucide-react';
import { api, formatCurrency, SqlApiError } from '../api/client';
import type {
  ApiErrorResponse,
  CatalogLookups,
  CommandExecutionResult,
  ProductListItem,
  RegisterSaleResult,
} from '../types/api';
import { SqlExceptionAlert } from './SqlExceptionAlert';

interface RegisterSaleModalProps {
  open: boolean;
  initialProductId: number | null;
  products: ProductListItem[];
  lookups: CatalogLookups | null;
  onClose: () => void;
  onSuccess: (result: CommandExecutionResult<RegisterSaleResult>) => void;
}

export function RegisterSaleModal({
  open,
  initialProductId,
  products,
  lookups,
  onClose,
  onSuccess,
}: RegisterSaleModalProps) {
  const [productId, setProductId] = useState<string>('');
  const [receiptNo, setReceiptNo] = useState<string>('1001');
  const [quantity, setQuantity] = useState<string>('1');
  const [staffId, setStaffId] = useState<string>('');
  const [bypassValidation, setBypassValidation] = useState(false);
  const [customProductMode, setCustomProductMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBypassValidation(false);
    setCustomProductMode(false);
    setProductId(String(initialProductId ?? products[0]?.productId ?? 1));
    setReceiptNo(String(lookups?.nextSuggestedReceiptNo ?? 1007));
    setQuantity('1');
    setStaffId(String(lookups?.staff[0]?.staffId ?? 1));
  }, [open, initialProductId, products, lookups]);

  if (!open) return null;

  const selectedProduct = products.find((p) => p.productId === Number(productId));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedProductId = Number(productId);
    const parsedReceiptNo = Number(receiptNo);
    const parsedQty = Number(quantity);
    const parsedStaffId = staffId ? Number(staffId) : null;

    if (!bypassValidation) {
      if (!Number.isInteger(parsedReceiptNo) || parsedReceiptNo <= 0) {
        setError('Вкажіть коректний додатний номер чека.');
        return;
      }
      if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
        setError('Кількість товару повинна бути більшою за 0.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await api.registerSale({
        productId: Number.isNaN(parsedProductId) ? 0 : parsedProductId,
        receiptNo: Number.isNaN(parsedReceiptNo) ? 0 : parsedReceiptNo,
        quantity: Number.isNaN(parsedQty) ? 0 : parsedQty,
        staffId: parsedStaffId,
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
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Оформити продаж</h3>
              <p className="text-xs text-slate-500">Процедура dbo.usp_RegisterSale</p>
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
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Товар</label>
              {bypassValidation && (
                <button
                  type="button"
                  onClick={() => setCustomProductMode((v) => !v)}
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  {customProductMode ? 'Обрати зі списку' : 'Ввести ID вручну'}
                </button>
              )}
            </div>
            {customProductMode ? (
              <input
                type="number"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="Наприклад, 99999"
              />
            ) : (
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.productName} ({p.quantity} од., {formatCurrency(p.price)})
                  </option>
                ))}
              </select>
            )}
            {selectedProduct && !customProductMode && (
              <p className="mt-1.5 text-xs text-slate-500">
                Доступно на складі: <span className="font-semibold text-slate-700">{selectedProduct.quantity} од.</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Номер чека</label>
              <input
                type="number"
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Кількість</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Продавець</label>
            <select
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {(lookups?.staff ?? []).map((s) => (
                <option key={s.staffId} value={s.staffId}>
                  {s.fullName} ({s.position})
                </option>
              ))}
            </select>
          </div>

          <SqlExceptionAlert error={error} onDismiss={() => setError(null)} />

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={bypassValidation}
              onChange={(e) => {
                setBypassValidation(e.target.checked);
                if (!e.target.checked) setCustomProductMode(false);
              }}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
            Пропустити перевірку форми (передати сирі значення в SQL Server)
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
              {submitting ? 'Збереження...' : 'Провести продаж'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
