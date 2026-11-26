import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  PackagePlus,
  Pencil,
  Search,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import { api, formatCurrency, formatDate, SqlApiError } from '../api/client';
import type {
  ApiErrorResponse,
  CatalogLookups,
  CommandExecutionResult,
  ProductListItem,
  ProductMasterDetail,
} from '../types/api';
import { AddProductModal } from '../components/AddProductModal';
import { EditProductModal } from '../components/EditProductModal';
import { RegisterSaleModal } from '../components/RegisterSaleModal';
import { SqlExceptionAlert } from '../components/SqlExceptionAlert';
import { SqlMessagesBanner } from '../components/SqlMessagesBanner';

export function CatalogPage() {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [lookups, setLookups] = useState<CatalogLookups | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedIdRef = useRef<number | null>(null);
  const [detail, setDetail] = useState<ProductMasterDetail | null>(null);

  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<number | null>(null);
  const [brandFilter, setBrandFilter] = useState<number | null>(null);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [pageError, setPageError] = useState<ApiErrorResponse | string | null>(null);
  const [lastBanner, setLastBanner] = useState<{
    title: string;
    executedSql: string;
    messages: string[];
  } | null>(null);

  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const loadCatalog = useCallback(
    async (preferredId?: number | null) => {
      setLoadingList(true);
      setPageError(null);
      try {
        const [items, lookupData] = await Promise.all([
          api.getProducts({ search, sectionId: sectionFilter, brandId: brandFilter }),
          api.getLookups(),
        ]);
        setProducts(items);
        setLookups(lookupData);

        const candidate = preferredId !== undefined ? preferredId : selectedIdRef.current;
        const targetId =
          candidate && items.some((x) => x.productId === candidate)
            ? candidate
            : items[0]?.productId ?? null;
        selectedIdRef.current = targetId;
        setSelectedId(targetId);
      } catch (err) {
        if (err instanceof SqlApiError) {
          setPageError(err.details);
        } else {
          setPageError(err instanceof Error ? err.message : 'Помилка завантаження каталогу');
        }
      } finally {
        setLoadingList(false);
      }
    },
    [search, sectionFilter, brandFilter]
  );

  const loadDetail = useCallback(async (id: number | null) => {
    if (!id) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const data = await api.getProductDetail(id);
      setDetail(data);
    } catch (err) {
      if (err instanceof SqlApiError) {
        setPageError(err.details);
      } else {
        setPageError(err instanceof Error ? err.message : 'Помилка завантаження деталей товару');
      }
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const summary = useMemo(() => {
    const totalUnits = products.reduce((acc, p) => acc + p.quantity, 0);
    return { count: products.length, totalUnits };
  }, [products]);

  async function handleSaleSuccess(
    res: CommandExecutionResult<{ productId: number; receiptNo: number; actionType: string }>
  ) {
    setLastBanner({
      title:
        res.data.actionType === 'UPDATED'
          ? `Позицію в чеку №${res.data.receiptNo} оновлено`
          : `Продаж за чеком №${res.data.receiptNo} оформлено`,
      executedSql: res.executedSql,
      messages: res.sqlMessages,
    });
    await loadCatalog(res.data.productId);
    await loadDetail(res.data.productId);
  }

  async function handleAddProductSuccess(
    res: CommandExecutionResult<{ productId: number; productName: string }>
  ) {
    setLastBanner({
      title: `Додано товар «${res.data.productName}»`,
      executedSql: res.executedSql,
      messages: res.sqlMessages,
    });
    await loadCatalog(res.data.productId);
    await loadDetail(res.data.productId);
  }

  async function handleEditProductSuccess(
    res: CommandExecutionResult<{ productId: number; productName: string }>
  ) {
    setLastBanner({
      title: `Оновлено товар «${res.data.productName}»`,
      executedSql: res.executedSql,
      messages: res.sqlMessages,
    });
    await loadCatalog(res.data.productId);
    await loadDetail(res.data.productId);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Каталог товарів</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {summary.count} позицій · {summary.totalUnits} од. на складі
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <PackagePlus className="h-4 w-4" />
          Додати товар
        </button>
      </div>

      {pageError && <SqlExceptionAlert error={pageError} onDismiss={() => setPageError(null)} />}
      {lastBanner && (
        <SqlMessagesBanner
          title={lastBanner.title}
          executedSql={lastBanner.executedSql}
          messages={lastBanner.messages}
          onDismiss={() => setLastBanner(null)}
        />
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук за назвою або артикулом..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3.5 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={sectionFilter ?? ''}
          onChange={(e) => setSectionFilter(e.target.value ? Number(e.target.value) : null)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Усі відділи</option>
          {(lookups?.sections ?? []).map((s) => (
            <option key={s.sectionId} value={s.sectionId}>
              {s.sectionName}
            </option>
          ))}
        </select>

        <select
          value={brandFilter ?? ''}
          onChange={(e) => setBrandFilter(e.target.value ? Number(e.target.value) : null)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Усі бренди</option>
          {(lookups?.brands ?? []).map((b) => (
            <option key={b.brandId} value={b.brandId}>
              {b.brandName}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs lg:col-span-4">
          <div className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">
            {loadingList ? (
              <div className="p-8 text-center text-sm text-slate-400">Завантаження...</div>
            ) : products.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">Нічого не знайдено</div>
            ) : (
              products.map((p) => {
                const isSelected = p.productId === selectedId;
                return (
                  <button
                    key={p.productId}
                    type="button"
                    onClick={() => setSelectedId(p.productId)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition ${
                      isSelected
                        ? 'bg-indigo-50/70'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          isSelected ? 'font-semibold text-indigo-950' : 'text-slate-800'
                        }`}
                      >
                        {p.productName}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {p.brandName} · {p.sectionName}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(p.price)}
                      </p>
                      <p
                        className={`mt-0.5 text-xs ${
                          p.quantity <= 5 ? 'font-medium text-rose-600' : 'text-slate-400'
                        }`}
                      >
                        {p.quantity} од.
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-8">
          {loadingDetail && !detail ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-400">
              Завантаження...
            </div>
          ) : !detail ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-400">
              Оберіть товар у списку ліворуч
            </div>
          ) : (
            <div
              data-testid="product-master-detail"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs"
            >
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-medium text-slate-500">{detail.sku}</span>
                      <span>·</span>
                      <span
                        className={
                          detail.quantity <= 5
                            ? 'font-semibold text-rose-600'
                            : 'font-medium text-emerald-700'
                        }
                      >
                        На складі: {detail.quantity} од.
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-xl font-bold leading-snug text-slate-900">
                      {detail.productName}
                    </h2>
                    {detail.description && (
                      <p className="mt-1.5 text-sm text-slate-500">{detail.description}</p>
                    )}
                  </div>

                  <p className="shrink-0 whitespace-nowrap text-2xl font-bold text-slate-900">
                    {formatCurrency(detail.price)}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="h-4 w-4 text-slate-400" />
                      <strong className="font-semibold text-slate-800">{detail.brandName}</strong>
                      <span className="text-slate-400">({detail.brandCountry})</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      <strong className="font-semibold text-slate-800">{detail.sectionName}</strong>
                      <span className="text-slate-400">· {detail.floorNumber} пов.</span>
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Редагувати
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaleModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Оформити продаж
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-6 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Історія продажів ({detail.sales.length})
                </h3>
                <span className="text-xs text-slate-500">
                  Продано: <strong className="text-slate-800">{detail.totalUnitsSold} од.</strong> ·{' '}
                  <strong className="text-slate-800">{formatCurrency(detail.totalRevenue)}</strong>
                </span>
              </div>

              {detail.sales.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-slate-400">
                  Для цього товару ще немає продажів.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 text-xs text-slate-400">
                      <tr>
                        <th className="px-6 py-3 font-medium">Чек</th>
                        <th className="px-4 py-3 font-medium">Дата</th>
                        <th className="px-4 py-3 font-medium">Продавець</th>
                        <th className="px-4 py-3 text-right font-medium">Кількість</th>
                        <th className="px-6 py-3 text-right font-medium">Сума</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.sales.map((s) => (
                        <tr key={s.saleId} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3 font-mono text-xs font-semibold text-slate-700">
                            №{s.receiptNo}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{formatDate(s.saleDate)}</td>
                          <td className="px-4 py-3 text-slate-800">
                            {s.sellerName ?? <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-slate-800">
                            {s.quantity} од.
                          </td>
                          <td className="px-6 py-3 text-right font-semibold text-slate-900">
                            {formatCurrency(s.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <RegisterSaleModal
        open={saleModalOpen}
        initialProductId={selectedId}
        products={products}
        lookups={lookups}
        onClose={() => setSaleModalOpen(false)}
        onSuccess={handleSaleSuccess}
      />

      <AddProductModal
        open={addModalOpen}
        lookups={lookups}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleAddProductSuccess}
      />

      <EditProductModal
        open={editModalOpen}
        product={detail}
        lookups={lookups}
        onClose={() => setEditModalOpen(false)}
        onSuccess={handleEditProductSuccess}
      />
    </div>
  );
}
