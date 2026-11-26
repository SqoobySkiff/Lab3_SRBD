import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { api, formatCurrency, SqlApiError } from '../api/client';
import type {
  ApiErrorResponse,
  BelowAvgAnalytics,
  BrandsAbovePriceAnalytics,
  CheaperThanAnalytics,
  SectionListItem,
} from '../types/api';
import { SqlExceptionAlert } from '../components/SqlExceptionAlert';

type FunctionTab = 'priceFilter' | 'sectionBrands';

export function FunctionsPage() {
  const [activeTab, setActiveTab] = useState<FunctionTab>('priceFilter');
  const [sections, setSections] = useState<SectionListItem[]>([]);
  const [error, setError] = useState<ApiErrorResponse | string | null>(null);

  const [belowAvg, setBelowAvg] = useState<BelowAvgAnalytics | null>(null);
  const [showBelowSql, setShowBelowSql] = useState(false);

  const [maxPrice, setMaxPrice] = useState('15000');
  const [cheaperResult, setCheaperResult] = useState<CheaperThanAnalytics | null>(null);
  const [showCheaperSql, setShowCheaperSql] = useState(false);

  const [minPrice, setMinPrice] = useState('15000');
  const [sectionName, setSectionName] = useState('Відеокарти');
  const [brandsResult, setBrandsResult] = useState<BrandsAbovePriceAnalytics | null>(null);
  const [showBrandsSql, setShowBrandsSql] = useState(false);

  const loadInitial = useCallback(async () => {
    setError(null);
    try {
      const [secList, below, brands, cheaper] = await Promise.all([
        api.getSections(),
        api.getBelowAvg(),
        api.getBrandsAbovePrice(15000, 'Відеокарти'),
        api.getCheaperThan(15000),
      ]);
      setSections(secList);
      setBelowAvg(below);
      setBrandsResult(brands);
      setCheaperResult(cheaper);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка виконання функцій');
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  async function runCheaperThan(customMax?: number) {
    setError(null);
    const p = customMax ?? Number(maxPrice);
    if (customMax !== undefined) setMaxPrice(String(customMax));
    try {
      const res = await api.getCheaperThan(Number.isFinite(p) ? p : 0);
      setCheaperResult(res);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка виконання функцій');
    }
  }

  async function runBrandsAbovePrice(customMin?: number, customSection?: string) {
    setError(null);
    const p = customMin ?? Number(minPrice);
    const s = customSection ?? sectionName;
    if (customMin !== undefined) setMinPrice(String(customMin));
    if (customSection !== undefined) setSectionName(customSection);
    try {
      const res = await api.getBrandsAbovePrice(Number.isFinite(p) ? p : 0, s);
      setBrandsResult(res);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка виконання функції');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Аналітика та функції БД</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Виконання скалярних і табличної функцій MS SQL Server із параметрами
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('priceFilter')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === 'priceFilter'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Підбір за ціною
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sectionBrands')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === 'sectionBrands'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Бренди у відділі
          </button>
        </div>
      </div>

      {error && <SqlExceptionAlert error={error} onDismiss={() => setError(null)} />}

      {belowAvg && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <div>
                <span className="block text-xs text-slate-400">Середня ціна каталогу</span>
                <span className="text-base font-bold text-slate-900">
                  {formatCurrency(belowAvg.averagePrice)}
                </span>
              </div>
              <div>
                <span className="block text-xs text-slate-400">
                  Товарів дешевших за середню (скалярна функція)
                </span>
                <span className="text-base font-bold text-indigo-700">
                  {belowAvg.belowAverageCount} із {belowAvg.totalProducts}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBelowSql((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                SQL
                {showBelowSql ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => void api.getBelowAvg().then(setBelowAvg)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                title="Оновити"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {showBelowSql && (
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 px-3.5 py-2 font-mono text-xs text-emerald-300">
              {belowAvg.executedSql}
            </pre>
          )}
        </div>
      )}

      {activeTab === 'priceFilter' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="space-y-4 border-b border-slate-100 p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Показати товари дешевші за (₴)
                  </label>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-44 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void runCheaperThan()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Показати
                </button>
              </div>

              {cheaperResult && (
                <div className="text-right">
                  <span className="block text-xs text-slate-400">Результат скалярної функції</span>
                  <span className="text-lg font-bold text-indigo-700">
                    Знайдено: {cheaperResult.scalarCount} тов.
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[5000, 15000, 30000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => void runCheaperThan(preset)}
                    className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
                  >
                    до {preset.toLocaleString('uk-UA')} ₴
                  </button>
                ))}
              </div>

              {cheaperResult && (
                <button
                  type="button"
                  onClick={() => setShowCheaperSql((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  {showCheaperSql ? 'Сховати SQL' : 'Показати SQL-запити'}
                  {showCheaperSql ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>

            {showCheaperSql && cheaperResult && (
              <div className="space-y-1.5 rounded-xl bg-slate-900 p-3.5 font-mono text-xs">
                <p className="text-emerald-300">{cheaperResult.scalarExecutedSql}</p>
                <p className="text-sky-300">{cheaperResult.tableExecutedSql}</p>
              </div>
            )}
          </div>

          {cheaperResult &&
            (cheaperResult.tableRows.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-400">
                За ціною нижче {formatCurrency(cheaperResult.maxPrice)} товарів не знайдено.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/50 text-xs text-slate-400">
                    <tr>
                      <th className="px-6 py-3 font-medium">Товар</th>
                      <th className="px-4 py-3 font-medium">Бренд</th>
                      <th className="px-4 py-3 font-medium">Відділ</th>
                      <th className="px-4 py-3 text-right font-medium">Ціна</th>
                      <th className="px-6 py-3 text-right font-medium">Залишок</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cheaperResult.tableRows.map((row) => (
                      <tr key={row.productId} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3">
                          <p className="font-medium text-slate-900">{row.productName}</p>
                          <p className="font-mono text-xs text-slate-400">{row.sku}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{row.brandName}</td>
                        <td className="px-4 py-3 text-slate-600">{row.sectionName}</td>
                        <td className="px-4 py-3 text-right font-semibold text-indigo-700">
                          {formatCurrency(row.price)}
                        </td>
                        <td className="px-6 py-3 text-right text-slate-600">{row.quantity} од.</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </div>
      ) : (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Кількість брендів у відділі дорожчих за поріг
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Скалярна функція <span className="font-mono">dbo.fn_CountBrandsAbovePriceInSection</span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Відділ</label>
              <select
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {sections.map((s) => (
                  <option key={s.sectionId} value={s.sectionName}>
                    {s.sectionName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Мінімальна ціна, ₴
              </label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void runBrandsAbovePrice(15000, 'Відеокарти')}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
              >
                Відеокарти &gt; 15 000 ₴
              </button>
              <button
                type="button"
                onClick={() => void runBrandsAbovePrice(50000, 'Відеокарти')}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
              >
                Відеокарти &gt; 50 000 ₴
              </button>
            </div>
            <button
              type="button"
              onClick={() => void runBrandsAbovePrice()}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Порахувати
            </button>
          </div>

          {brandsResult && (
            <div className="rounded-2xl bg-slate-50 p-5 text-center">
              <p className="text-xs text-slate-500">
                Унікальних брендів у відділі «{brandsResult.sectionName}» дорожчих за{' '}
                {formatCurrency(brandsResult.minPrice)}
              </p>
              <p className="mt-2 text-3xl font-extrabold text-indigo-700">
                {brandsResult.resultText}
              </p>

              <button
                type="button"
                onClick={() => setShowBrandsSql((v) => !v)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                {showBrandsSql ? 'Сховати SQL' : 'Показати SQL-виклик'}
                {showBrandsSql ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              {showBrandsSql && (
                <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 px-3 py-2 text-left font-mono text-xs text-emerald-300">
                  {brandsResult.executedSql}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
