import type {
  AddProductRequest,
  AddProductResult,
  AddStaffRequest,
  AddStaffResult,
  ApiErrorResponse,
  BelowAvgAnalytics,
  BrandsAbovePriceAnalytics,
  CatalogLookups,
  CheaperThanAnalytics,
  CommandExecutionResult,
  DatabaseInfo,
  DeleteSectionResult,
  InsertSectionRequest,
  InsertSectionResult,
  MarkStockResult,
  OffHoursLogRow,
  ProductListItem,
  ProductMasterDetail,
  RegisterSaleRequest,
  RegisterSaleResult,
  SalesLogRow,
  SectionListItem,
  SectionMasterDetail,
  SqlActivityEntry,
  UpdateProductRequest,
} from '../types/api';

export class SqlApiError extends Error {
  public readonly status: number;
  public readonly details: ApiErrorResponse;

  constructor(status: number, details: ApiErrorResponse) {
    super(details.message);
    this.name = 'SqlApiError';
    this.status = status;
    this.details = details;
  }
}

type ActivityListener = (entry: SqlActivityEntry) => void;
const listeners = new Set<ActivityListener>();

export function subscribeSqlActivity(listener: ActivityListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emitActivity(entry: Omit<SqlActivityEntry, 'id' | 'timestamp'>) {
  const full: SqlActivityEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString('uk-UA'),
  };
  listeners.forEach((fn) => fn(full));
}

async function request<T>(url: string, options?: RequestInit, sqlLabel?: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let payload: ApiErrorResponse | null = null;
    try {
      payload = (await res.json()) as ApiErrorResponse;
    } catch {
      payload = null;
    }

    if (payload && typeof payload.errorNumber === 'number') {
      emitActivity({
        operation: sqlLabel ?? url,
        sql: payload.procedure ? `${payload.procedure} (рядок ${payload.lineNumber})` : url,
        status: 'error',
        messages: [payload.message],
        errorNumber: payload.errorNumber,
      });
      throw new SqlApiError(res.status, payload);
    }

    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  return (await res.json()) as T;
}

export const api = {
  async getProducts(params?: { search?: string; sectionId?: number | null; brandId?: number | null }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.sectionId) qs.set('sectionId', String(params.sectionId));
    if (params?.brandId) qs.set('brandId', String(params.brandId));
    const query = qs.toString();
    return request<ProductListItem[]>(`/api/products${query ? `?${query}` : ''}`);
  },

  getProductDetail(id: number) {
    return request<ProductMasterDetail>(`/api/products/${id}`);
  },

  getLookups() {
    return request<CatalogLookups>('/api/products/lookups');
  },

  async registerSale(body: RegisterSaleRequest) {
    const res = await request<CommandExecutionResult<RegisterSaleResult>>(
      '/api/products/sales',
      { method: 'POST', body: JSON.stringify(body) },
      'dbo.usp_RegisterSale'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_RegisterSale',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  async addProduct(body: AddProductRequest) {
    const res = await request<CommandExecutionResult<AddProductResult>>(
      '/api/products',
      { method: 'POST', body: JSON.stringify(body) },
      'dbo.usp_AddProduct'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_AddProduct',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  async updateProduct(productId: number, body: UpdateProductRequest) {
    const res = await request<CommandExecutionResult<AddProductResult>>(
      `/api/products/${productId}`,
      { method: 'PUT', body: JSON.stringify(body) },
      'dbo.usp_UpdateProduct'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_UpdateProduct',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  getSections() {
    return request<SectionListItem[]>('/api/sections');
  },

  getSectionDetail(id: number) {
    return request<SectionMasterDetail>(`/api/sections/${id}`);
  },

  async insertSection(body: InsertSectionRequest) {
    const res = await request<CommandExecutionResult<InsertSectionResult>>(
      '/api/sections',
      { method: 'POST', body: JSON.stringify(body) },
      'dbo.usp_InsertSection'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_InsertSection',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  async markStockLevel(sectionName: string) {
    const res = await request<CommandExecutionResult<MarkStockResult>>(
      '/api/sections/mark-stock',
      { method: 'POST', body: JSON.stringify({ sectionName }) },
      'dbo.usp_MarkStockLevelBySection'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_MarkStockLevelBySection',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  async addStaff(body: AddStaffRequest) {
    const res = await request<CommandExecutionResult<AddStaffResult>>(
      '/api/sections/staff',
      { method: 'POST', body: JSON.stringify(body) },
      'dbo.usp_AddStaff'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_AddStaff',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  async deleteSection(sectionId: number) {
    const res = await request<CommandExecutionResult<DeleteSectionResult>>(
      `/api/sections/${sectionId}`,
      { method: 'DELETE' },
      'dbo.usp_DeleteSection'
    );
    emitActivity({
      operation: 'EXEC dbo.usp_DeleteSection',
      sql: res.executedSql,
      status: 'ok',
      messages: res.sqlMessages,
    });
    return res;
  },

  async getBelowAvg() {
    const res = await request<BelowAvgAnalytics>('/api/analytics/below-avg');
    emitActivity({
      operation: 'SELECT fn_CountProductsBelowAvgPrice()',
      sql: res.executedSql,
      status: 'ok',
      messages: [`Результат: ${res.belowAverageCount} із ${res.totalProducts} товарів`],
    });
    return res;
  },

  async getBrandsAbovePrice(minPrice: number, sectionName: string) {
    const qs = new URLSearchParams({ minPrice: String(minPrice), sectionName });
    const res = await request<BrandsAbovePriceAnalytics>(`/api/analytics/brands-above-price?${qs}`);
    emitActivity({
      operation: 'SELECT fn_CountBrandsAbovePriceInSection()',
      sql: res.executedSql,
      status: 'ok',
      messages: [`Результат: ${res.resultText}`],
    });
    return res;
  },

  async getCheaperThan(maxPrice: number) {
    const qs = new URLSearchParams({ maxPrice: String(maxPrice) });
    const res = await request<CheaperThanAnalytics>(`/api/analytics/cheaper-than?${qs}`);
    emitActivity({
      operation: 'SELECT fn_CountProductsCheaperThan() + fn_GetProductsCheaperThan()',
      sql: `${res.scalarExecutedSql} | ${res.tableExecutedSql}`,
      status: 'ok',
      messages: [`Скалярна функція: ${res.scalarCount}, рядків у таблиці: ${res.tableRows.length}`],
    });
    return res;
  },

  getSalesLogs() {
    return request<SalesLogRow[]>('/api/audit/sales-logs');
  },

  getOffHoursLogs() {
    return request<OffHoursLogRow[]>('/api/audit/off-hours-logs');
  },

  getDatabaseInfo() {
    return request<DatabaseInfo>('/api/audit/db-info');
  },
};

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + ' ₴';
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('uk-UA');
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('uk-UA');
}
