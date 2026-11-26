namespace TechStore.Api.Models;

public sealed record ProductListItemDto(
    int ProductId,
    string Sku,
    string ProductName,
    int BrandId,
    string BrandName,
    int SectionId,
    string SectionName,
    decimal Price,
    int Quantity,
    decimal TotalStockValue,
    int SalesCount,
    int TotalUnitsSold,
    string? Description
);

public sealed record ProductSaleRowDto(
    int SaleId,
    int ReceiptNo,
    DateTime SaleDate,
    int Quantity,
    decimal LineTotal,
    int? StaffId,
    string? SellerName,
    string? SellerPosition
);

public sealed record ProductMasterDetailDto(
    int ProductId,
    string Sku,
    string ProductName,
    decimal Price,
    int Quantity,
    decimal TotalStockValue,
    string? Description,
    int BrandId,
    string BrandName,
    string BrandCountry,
    string? BrandSupportEmail,
    int SectionId,
    string SectionName,
    byte FloorNumber,
    int TotalReceipts,
    int TotalUnitsSold,
    decimal TotalRevenue,
    IReadOnlyList<ProductSaleRowDto> Sales
);

public sealed record BrandLookupDto(int BrandId, string BrandName, string Country);
public sealed record SectionLookupDto(int SectionId, string SectionName, byte FloorNumber);
public sealed record StaffLookupDto(int StaffId, string FullName, string Position, int SectionId, string SectionName);

public sealed record CatalogLookupsDto(
    IReadOnlyList<BrandLookupDto> Brands,
    IReadOnlyList<SectionLookupDto> Sections,
    IReadOnlyList<StaffLookupDto> Staff,
    int NextSuggestedReceiptNo
);

public sealed record RegisterSaleRequest(
    int ProductId,
    int ReceiptNo,
    int Quantity,
    int? StaffId
);

public sealed record RegisterSaleResultDto(
    int SaleId,
    int ReceiptNo,
    int ProductId,
    string ProductName,
    string ActionType,
    int SoldQuantity,
    int RemainingStock
);

public sealed record AddProductRequest(
    string Sku,
    string ProductName,
    decimal Price,
    int Quantity,
    int BrandId,
    int SectionId,
    string? Description
);

public sealed record AddProductResultDto(
    int ProductId,
    string Sku,
    string ProductName,
    decimal Price,
    int Quantity,
    int BrandId,
    int SectionId,
    string? Description
);

public sealed record UpdateProductRequest(
    string ProductName,
    decimal Price,
    int Quantity,
    int BrandId,
    int SectionId,
    string? Description
);
