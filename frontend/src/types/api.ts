export interface SqlErrorDetail {
  number: number;
  class: number;
  state: number;
  procedure: string | null;
  lineNumber: number;
  message: string;
}

export interface ApiErrorResponse {
  title: string;
  category: string;
  isCustomUserException: boolean;
  errorNumber: number;
  severity: number;
  state: number;
  procedure: string | null;
  lineNumber: number;
  server: string | null;
  message: string;
  hint: string | null;
  sqlErrors: SqlErrorDetail[];
}

export interface CommandExecutionResult<T> {
  data: T;
  executedSql: string;
  sqlMessages: string[];
}

export interface ProductListItem {
  productId: number;
  sku: string;
  productName: string;
  brandId: number;
  brandName: string;
  sectionId: number;
  sectionName: string;
  price: number;
  quantity: number;
  totalStockValue: number;
  salesCount: number;
  totalUnitsSold: number;
  description: string | null;
}

export interface ProductSaleRow {
  saleId: number;
  receiptNo: number;
  saleDate: string;
  quantity: number;
  lineTotal: number;
  staffId: number | null;
  sellerName: string | null;
  sellerPosition: string | null;
}

export interface ProductMasterDetail {
  productId: number;
  sku: string;
  productName: string;
  price: number;
  quantity: number;
  totalStockValue: number;
  description: string | null;
  brandId: number;
  brandName: string;
  brandCountry: string;
  brandSupportEmail: string | null;
  sectionId: number;
  sectionName: string;
  floorNumber: number;
  totalReceipts: number;
  totalUnitsSold: number;
  totalRevenue: number;
  sales: ProductSaleRow[];
}

export interface BrandLookup {
  brandId: number;
  brandName: string;
  country: string;
}

export interface SectionLookup {
  sectionId: number;
  sectionName: string;
  floorNumber: number;
}

export interface StaffLookup {
  staffId: number;
  fullName: string;
  position: string;
  sectionId: number;
  sectionName: string;
}

export interface CatalogLookups {
  brands: BrandLookup[];
  sections: SectionLookup[];
  staff: StaffLookup[];
  nextSuggestedReceiptNo: number;
}

export interface RegisterSaleRequest {
  productId: number;
  receiptNo: number;
  quantity: number;
  staffId: number | null;
}

export interface RegisterSaleResult {
  saleId: number;
  receiptNo: number;
  productId: number;
  productName: string;
  actionType: string;
  soldQuantity: number;
  remainingStock: number;
}

export interface AddProductRequest {
  sku: string;
  productName: string;
  price: number;
  quantity: number;
  brandId: number;
  sectionId: number;
  description: string | null;
}

export interface AddProductResult {
  productId: number;
  sku: string;
  productName: string;
  price: number;
  quantity: number;
  brandId: number;
  sectionId: number;
  description: string | null;
}

export interface UpdateProductRequest {
  productName: string;
  price: number;
  quantity: number;
  brandId: number;
  sectionId: number;
  description: string | null;
}

export interface SectionListItem {
  sectionId: number;
  sectionName: string;
  floorNumber: number;
  sectionInfo: string | null;
  productCount: number;
  totalStockUnits: number;
  staffCount: number;
}

export interface SectionProductItem {
  productId: number;
  sku: string;
  productName: string;
  brandName: string;
  price: number;
  quantity: number;
  description: string | null;
}

export interface SectionStaffItem {
  staffId: number;
  fullName: string;
  position: string;
  phone: string;
}

export interface SectionMasterDetail {
  sectionId: number;
  sectionName: string;
  floorNumber: number;
  sectionInfo: string | null;
  products: SectionProductItem[];
  staff: SectionStaffItem[];
}

export interface InsertSectionRequest {
  newSectionName: string;
  floorNumber: number;
  newSectionInfo: string | null;
}

export interface InsertSectionResult {
  sectionId: number;
  sectionName: string;
  floorNumber: number;
  sectionInfo: string | null;
}

export interface MarkStockResult {
  sectionId: number;
  sectionName: string;
  minQty: number;
  maxQty: number;
  lowBound: number;
  highBound: number;
  lowMarkedCount: number;
  highMarkedCount: number;
}

export interface AddStaffRequest {
  fullName: string;
  position: string;
  homeAddress: string;
  phone: string;
  sectionId: number;
}

export interface AddStaffResult {
  staffId: number;
  fullName: string;
  position: string;
  homeAddress: string;
  phone: string;
  sectionId: number;
}

export interface DeleteSectionResult {
  sectionId: number;
  sectionName: string;
}

export interface BelowAvgAnalytics {
  averagePrice: number;
  belowAverageCount: number;
  totalProducts: number;
  executedSql: string;
}

export interface BrandsAbovePriceAnalytics {
  minPrice: number;
  sectionName: string;
  resultText: string;
  executedSql: string;
}

export interface CheaperProductRow {
  productId: number;
  sku: string;
  productName: string;
  brandName: string;
  sectionName: string;
  price: number;
  quantity: number;
}

export interface CheaperThanAnalytics {
  maxPrice: number;
  scalarCount: number;
  scalarExecutedSql: string;
  tableRows: CheaperProductRow[];
  tableExecutedSql: string;
}

export interface SalesLogRow {
  id: number;
  saleId: number;
  receiptNo: number | null;
  sku: string | null;
  productName: string | null;
  currentQuantity: number | null;
  modifyDate: string;
}

export interface OffHoursLogRow {
  logId: number;
  attemptDate: string;
  dayName: string;
  userName: string;
  sku: string;
  productName: string;
  reason: string;
}

export interface DbRoutineInfo {
  objectType: string;
  name: string;
  parentTable: string | null;
  isDisabled: boolean | null;
}

export interface DatabaseInfo {
  serverName: string;
  databaseName: string;
  sqlVersion: string;
  serverTime: string;
  isWithinWorkingHours: boolean;
  routinesAndTriggers: DbRoutineInfo[];
}

export interface SqlActivityEntry {
  id: string;
  timestamp: string;
  operation: string;
  sql: string;
  status: 'ok' | 'error';
  messages: string[];
  errorNumber?: number;
}
