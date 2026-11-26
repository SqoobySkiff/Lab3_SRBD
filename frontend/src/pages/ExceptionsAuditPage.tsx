import { useCallback, useEffect, useState } from 'react';
import { Clock, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import { api, formatDateTime, SqlApiError } from '../api/client';
import type { ApiErrorResponse, DatabaseInfo, OffHoursLogRow, SalesLogRow } from '../types/api';
import { SqlExceptionAlert } from '../components/SqlExceptionAlert';
import { SqlMessagesBanner } from '../components/SqlMessagesBanner';

type PageSection = 'exceptions' | 'audit';
type AuditSubTab = 'sales' | 'offhours';

interface ScenarioDef {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  procedure: string;
  run: () => Promise<void>;
}

export function ExceptionsAuditPage() {
  const [section, setSection] = useState<PageSection>('exceptions');
  const [auditTab, setAuditTab] = useState<AuditSubTab>('sales');

  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [capturedError, setCapturedError] = useState<ApiErrorResponse | string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [dbInfo, setDbInfo] = useState<DatabaseInfo | null>(null);
  const [salesLogs, setSalesLogs] = useState<SalesLogRow[]>([]);
  const [offHoursLogs, setOffHoursLogs] = useState<OffHoursLogRow[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const loadAudit = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const [info, sLogs, oLogs] = await Promise.all([
        api.getDatabaseInfo(),
        api.getSalesLogs(),
        api.getOffHoursLogs(),
      ]);
      setDbInfo(info);
      setSalesLogs(sLogs);
      setOffHoursLogs(oLogs);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  async function executeScenario(id: string, fn: () => Promise<unknown>) {
    setSelectedScenarioId(id);
    setBusyId(id);
    setCapturedError(null);
    setInfoMessage(null);
    try {
      await fn();
      setInfoMessage(
        'Запит виконався без помилки (для тригера createOrdersTrigger зараз активні робочі години 09:00–18:00).'
      );
    } catch (err) {
      if (err instanceof SqlApiError) {
        setCapturedError(err.details);
      } else {
        setCapturedError(err instanceof Error ? err.message : 'Помилка виконання сценарію');
      }
    } finally {
      setBusyId(null);
      await loadAudit();
    }
  }

  const scenarios: ScenarioDef[] = [
    {
      id: 'err-50001',
      code: '50001',
      title: 'Від’ємна кількість у продажі',
      subtitle: 'Передача @Quantity = -3',
      procedure: 'usp_RegisterSale',
      run: () =>
        executeScenario('err-50001', () =>
          api.registerSale({ productId: 1, receiptNo: 1001, quantity: -3, staffId: 1 })
        ),
    },
    {
      id: 'err-50002',
      code: '50002',
      title: 'Неіснуючий товар',
      subtitle: 'Передача @ProductID = 99999',
      procedure: 'usp_RegisterSale',
      run: () =>
        executeScenario('err-50002', () =>
          api.registerSale({ productId: 99999, receiptNo: 1001, quantity: 1, staffId: 1 })
        ),
    },
    {
      id: 'err-50003',
      code: '50003',
      title: 'Недостатньо товару на складі',
      subtitle: 'Запит 9999 од. товару #1',
      procedure: 'usp_RegisterSale',
      run: () =>
        executeScenario('err-50003', () =>
          api.registerSale({ productId: 1, receiptNo: 1001, quantity: 9999, staffId: 1 })
        ),
    },
    {
      id: 'err-50004',
      code: '50004',
      title: 'Дублікат назви відділу',
      subtitle: 'Повторне додавання «Відеокарти»',
      procedure: 'usp_InsertSection',
      run: () =>
        executeScenario('err-50004', () =>
          api.insertSection({ newSectionName: 'Відеокарти', floorNumber: 1, newSectionInfo: null })
        ),
    },
    {
      id: 'err-50005',
      code: '50005',
      title: 'Некоректний поверх відділу',
      subtitle: 'Поверх 9 (дозволено 1–5)',
      procedure: 'usp_InsertSection',
      run: () =>
        executeScenario('err-50005', () =>
          api.insertSection({
            newSectionName: 'Тест поверх 9',
            floorNumber: 9,
            newSectionInfo: null,
          })
        ),
    },
    {
      id: 'err-50006',
      code: '50006',
      title: 'Відділ не знайдено для маркування',
      subtitle: 'Назва «Неіснуючий відділ»',
      procedure: 'usp_MarkStockLevelBySection',
      run: () =>
        executeScenario('err-50006', () => api.markStockLevel('Неіснуючий відділ')),
    },
    {
      id: 'err-50007',
      code: '50007',
      title: 'Дублікат артикулу товару (SKU)',
      subtitle: 'Артикул CPU-AMD-7600 вже існує',
      procedure: 'usp_AddProduct',
      run: () =>
        executeScenario('err-50007', () =>
          api.addProduct({
            sku: 'CPU-AMD-7600',
            productName: 'Дублікат тестовий',
            price: 8200,
            quantity: 5,
            brandId: 6,
            sectionId: 1,
            description: null,
          })
        ),
    },
    {
      id: 'err-50000',
      code: '50000',
      title: 'Тригер неробочих годин (ЛР2)',
      subtitle: 'Блокує вставку товару поза 09:00–18:00 або Сб/Нд',
      procedure: 'createOrdersTrigger',
      run: () =>
        executeScenario('err-50000', () =>
          api.addProduct({
            sku: `OFF-${Math.floor(1000 + Math.random() * 8999)}`,
            productName: 'Тест тригера неробочих годин',
            price: 1999,
            quantity: 1,
            brandId: 1,
            sectionId: 1,
            description: null,
          })
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Помилки БД та аудит</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Демонстрація користувацьких виключень SQL Server та журналів тригерів
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setSection('exceptions')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              section === 'exceptions'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Перевірка виключень
          </button>
          <button
            type="button"
            onClick={() => setSection('audit')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              section === 'audit'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Журнал тригерів ({salesLogs.length + offHoursLogs.length})
          </button>
        </div>
      </div>

      {section === 'exceptions' ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs lg:col-span-5">
            <div className="divide-y divide-slate-100">
              {scenarios.map((sc) => {
                const isActive = selectedScenarioId === sc.id;
                const isBusy = busyId === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void sc.run()}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition ${
                      isActive ? 'bg-rose-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
                          #{sc.code}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-800">
                          {sc.title}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {sc.subtitle} · <span className="font-mono">{sc.procedure}</span>
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
                      <Play className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between gap-2 pb-4">
                <h2 className="text-sm font-bold text-slate-900">Результат перехоплення</h2>
                {dbInfo && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(dbInfo.serverTime)} (
                    {dbInfo.isWithinWorkingHours ? 'робочі години' : 'неробочий час'})
                  </span>
                )}
              </div>

              {capturedError ? (
                <SqlExceptionAlert
                  error={capturedError}
                  defaultExpandedDetails
                  onDismiss={() => setCapturedError(null)}
                />
              ) : infoMessage ? (
                <SqlMessagesBanner
                  title={infoMessage}
                  onDismiss={() => setInfoMessage(null)}
                />
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-6 py-14 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Оберіть сценарій ліворуч
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-400">
                    Застосунок викличе реальну збережену процедуру SQL Server із некоректними
                    параметрами та перехопить користувацьке виключення.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-3.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAuditTab('sales')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  auditTab === 'sales'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Зміни продажів ({salesLogs.length})
              </button>
              <button
                type="button"
                onClick={() => setAuditTab('offhours')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  auditTab === 'offhours'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Спроби в неробочий час ({offHoursLogs.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadAudit()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Оновити
            </button>
          </div>

          {loadingLogs ? (
            <div className="p-10 text-center text-sm text-slate-400">Завантаження...</div>
          ) : auditTab === 'sales' ? (
            salesLogs.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">Записів немає.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/50 text-xs text-slate-400">
                    <tr>
                      <th className="px-6 py-3 font-medium">Запис</th>
                      <th className="px-4 py-3 font-medium">Чек / SaleID</th>
                      <th className="px-4 py-3 font-medium">Товар</th>
                      <th className="px-4 py-3 text-right font-medium">К-сть</th>
                      <th className="px-6 py-3 font-medium">Дата зміни</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salesLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3 font-mono text-xs text-slate-400">#{l.id}</td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                          {l.receiptNo ? `№${l.receiptNo}` : '—'} (Sale #{l.saleId})
                        </td>
                        <td className="px-4 py-3 text-slate-800">{l.productName ?? '—'}</td>
                        <td className="px-4 py-3 text-right font-medium text-slate-800">
                          {l.currentQuantity ?? '—'}
                        </td>
                        <td className="px-6 py-3 text-slate-500">{formatDateTime(l.modifyDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : offHoursLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">Записів немає.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/50 text-xs text-slate-400">
                  <tr>
                    <th className="px-6 py-3 font-medium">Товар</th>
                    <th className="px-4 py-3 font-medium">Користувач</th>
                    <th className="px-4 py-3 font-medium">Причина блокування</th>
                    <th className="px-6 py-3 font-medium">Час спроби</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {offHoursLogs.map((o) => (
                    <tr key={o.logId} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3">
                        <p className="font-medium text-slate-900">{o.productName}</p>
                        <p className="font-mono text-xs text-slate-400">{o.sku}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{o.userName}</td>
                      <td className="px-4 py-3 text-rose-700">{o.reason}</td>
                      <td className="px-6 py-3 text-slate-500">{formatDateTime(o.attemptDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
