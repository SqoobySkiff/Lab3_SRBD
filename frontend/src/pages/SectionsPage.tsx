import { useCallback, useEffect, useRef, useState } from 'react';
import { FolderPlus, PackagePlus, Sparkles, Trash2, UserPlus } from 'lucide-react';
import { api, formatCurrency, SqlApiError } from '../api/client';
import type {
  AddProductResult,
  AddStaffResult,
  ApiErrorResponse,
  CatalogLookups,
  CommandExecutionResult,
  InsertSectionResult,
  SectionListItem,
  SectionMasterDetail,
} from '../types/api';
import { AddProductModal } from '../components/AddProductModal';
import { AddSectionModal } from '../components/AddSectionModal';
import { AddStaffModal } from '../components/AddStaffModal';
import { SqlExceptionAlert } from '../components/SqlExceptionAlert';
import { SqlMessagesBanner } from '../components/SqlMessagesBanner';

type DetailTab = 'products' | 'staff';

export function SectionsPage() {
  const [sections, setSections] = useState<SectionListItem[]>([]);
  const [lookups, setLookups] = useState<CatalogLookups | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedIdRef = useRef<number | null>(null);
  const [detail, setDetail] = useState<SectionMasterDetail | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('products');
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [addStaffOpen, setAddStaffOpen] = useState(false);

  const [error, setError] = useState<ApiErrorResponse | string | null>(null);
  const [banner, setBanner] = useState<{
    title: string;
    executedSql: string;
    messages: string[];
  } | null>(null);

  const loadSections = useCallback(async (preferredId?: number | null) => {
    setLoading(true);
    try {
      const [list, lookupData] = await Promise.all([api.getSections(), api.getLookups()]);
      setSections(list);
      setLookups(lookupData);
      const candidate = preferredId !== undefined ? preferredId : selectedIdRef.current;
      const target =
        candidate && list.some((x) => x.sectionId === candidate)
          ? candidate
          : list[0]?.sectionId ?? null;
      selectedIdRef.current = target;
      setSelectedId(target);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка завантаження відділів');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: number | null) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const data = await api.getSectionDetail(id);
      setDetail(data);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка завантаження відділу');
    }
  }, []);

  useEffect(() => {
    void loadSections();
  }, [loadSections]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    setConfirmDeleteId(null);
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function handleAddSectionSuccess(res: CommandExecutionResult<InsertSectionResult>) {
    setError(null);
    setBanner({
      title: `Додано відділ «${res.data.sectionName}»`,
      executedSql: res.executedSql,
      messages: res.sqlMessages,
    });
    await loadSections(res.data.sectionId);
    await loadDetail(res.data.sectionId);
  }

  async function handleAddProductSuccess(res: CommandExecutionResult<AddProductResult>) {
    setError(null);
    setBanner({
      title: `Додано товар «${res.data.productName}»`,
      executedSql: res.executedSql,
      messages: res.sqlMessages,
    });
    setDetailTab('products');
    await loadSections(res.data.sectionId);
    await loadDetail(res.data.sectionId);
  }

  async function handleAddStaffSuccess(res: CommandExecutionResult<AddStaffResult>) {
    setError(null);
    setBanner({
      title: `Додано працівника «${res.data.fullName}»`,
      executedSql: res.executedSql,
      messages: res.sqlMessages,
    });
    setDetailTab('staff');
    await loadSections(res.data.sectionId);
    await loadDetail(res.data.sectionId);
  }

  async function handleMarkCurrentSection() {
    if (!detail) return;
    setError(null);
    setBanner(null);
    setMarking(true);
    try {
      const res = await api.markStockLevel(detail.sectionName);
      setBanner({
        title: `Оцінено залишки у відділі «${res.data.sectionName}» (межі: ≤ ${res.data.lowBound} / ≥ ${res.data.highBound})`,
        executedSql: res.executedSql,
        messages: res.sqlMessages,
      });
      await loadDetail(detail.sectionId);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка виконання процедури');
    } finally {
      setMarking(false);
    }
  }

  async function handleDeleteCurrentSection() {
    if (!detail) return;
    const isEmpty = detail.products.length === 0 && detail.staff.length === 0;
    if (isEmpty && confirmDeleteId !== detail.sectionId) {
      setConfirmDeleteId(detail.sectionId);
      return;
    }

    setError(null);
    setBanner(null);
    setConfirmDeleteId(null);
    try {
      const res = await api.deleteSection(detail.sectionId);
      setBanner({
        title: `Видалено відділ «${res.data.sectionName}»`,
        executedSql: res.executedSql,
        messages: res.sqlMessages,
      });
      await loadSections(null);
    } catch (err) {
      if (err instanceof SqlApiError) setError(err.details);
      else setError(err instanceof Error ? err.message : 'Помилка видалення відділу');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Відділи магазину</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {sections.length} відділів · керування товарами, персоналом та оцінкою залишків
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddSectionOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <FolderPlus className="h-4 w-4" />
          Додати відділ
        </button>
      </div>

      {error && <SqlExceptionAlert error={error} onDismiss={() => setError(null)} />}
      {banner && (
        <SqlMessagesBanner
          title={banner.title}
          executedSql={banner.executedSql}
          messages={banner.messages}
          onDismiss={() => setBanner(null)}
        />
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs lg:col-span-4">
          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">Завантаження...</div>
            ) : (
              sections.map((s) => {
                const active = s.sectionId === selectedId;
                return (
                  <button
                    key={s.sectionId}
                    type="button"
                    onClick={() => setSelectedId(s.sectionId)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition ${
                      active ? 'bg-indigo-50/70' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          active ? 'font-semibold text-indigo-950' : 'text-slate-800'
                        }`}
                      >
                        {s.sectionName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {s.floorNumber} поверх · {s.staffCount} прац.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {s.productCount} тов.
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-8">
          {!detail ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-400">
              Оберіть відділ у списку ліворуч
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-4 p-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold leading-snug text-slate-900">
                      {detail.sectionName}
                    </h2>
                    <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {detail.floorNumber} поверх
                    </span>
                  </div>
                  {detail.sectionInfo && (
                    <p className="mt-1.5 text-sm text-slate-500">{detail.sectionInfo}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={marking}
                    onClick={() => void handleMarkCurrentSection()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    {marking ? 'Оцінка...' : 'Оцінити залишки'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDeleteCurrentSection()}
                    title="Видалити відділ"
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                      confirmDeleteId === detail.sectionId
                        ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
                    }`}
                  >
                    <Trash2 className="h-4 w-4" />
                    {confirmDeleteId === detail.sectionId && <span>Підтвердити</span>}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 bg-slate-50/50 px-6 py-2.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDetailTab('products')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      detailTab === 'products'
                        ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Товари ({detail.products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('staff')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      detailTab === 'staff'
                        ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Персонал ({detail.staff.length})
                  </button>
                </div>

                {detailTab === 'products' ? (
                  <button
                    type="button"
                    onClick={() => setAddProductOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
                  >
                    <PackagePlus className="h-3.5 w-3.5" />
                    Додати товар
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddStaffOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Додати працівника
                  </button>
                )}
              </div>

              {detailTab === 'products' ? (
                detail.products.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    У цьому відділі ще немає товарів. Натисніть «Додати товар», щоб додати перший.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-100 text-xs text-slate-400">
                        <tr>
                          <th className="px-6 py-3 font-medium">Товар</th>
                          <th className="px-4 py-3 text-right font-medium">Ціна</th>
                          <th className="px-4 py-3 text-right font-medium">Залишок</th>
                          <th className="px-6 py-3 font-medium">Примітка</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.products.map((p) => (
                          <tr key={p.productId} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3">
                              <p className="font-medium text-slate-900">{p.productName}</p>
                              <p className="text-xs text-slate-400">
                                {p.sku} · {p.brandName}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-slate-800">
                              {formatCurrency(p.price)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-900">
                              {p.quantity} од.
                            </td>
                            <td className="px-6 py-3 text-xs text-slate-500">
                              {p.description ?? '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : detail.staff.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  У цьому відділі ще немає персоналу. Натисніть «Додати працівника», щоб закріпити.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {detail.staff.map((st) => (
                    <div
                      key={st.staffId}
                      className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{st.fullName}</p>
                        <p className="text-xs text-slate-500">{st.position}</p>
                      </div>
                      <span className="font-mono text-xs text-slate-500">{st.phone}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <AddSectionModal
        open={addSectionOpen}
        onClose={() => setAddSectionOpen(false)}
        onSuccess={handleAddSectionSuccess}
      />

      <AddProductModal
        open={addProductOpen}
        lookups={lookups}
        initialSectionId={selectedId}
        onClose={() => setAddProductOpen(false)}
        onSuccess={handleAddProductSuccess}
      />

      <AddStaffModal
        open={addStaffOpen}
        sections={lookups?.sections ?? []}
        initialSectionId={selectedId}
        onClose={() => setAddStaffOpen(false)}
        onSuccess={handleAddStaffSuccess}
      />
    </div>
  );
}
