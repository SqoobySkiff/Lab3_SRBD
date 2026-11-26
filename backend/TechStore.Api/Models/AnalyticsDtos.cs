namespace TechStore.Api.Models;

public sealed record BelowAvgAnalyticsDto(
    decimal AveragePrice,
    int BelowAverageCount,
    int TotalProducts,
    string ExecutedSql
);

public sealed record BrandsAbovePriceDto(
    decimal MinPrice,
    string SectionName,
    string ResultText,
    string ExecutedSql
);

public sealed record CheaperProductRowDto(
    int ProductId,
    string Sku,
    string ProductName,
    string BrandName,
    string SectionName,
    decimal Price,
    int Quantity
);

public sealed record CheaperThanAnalyticsDto(
    decimal MaxPrice,
    int ScalarCount,
    string ScalarExecutedSql,
    IReadOnlyList<CheaperProductRowDto> TableRows,
    string TableExecutedSql
);
