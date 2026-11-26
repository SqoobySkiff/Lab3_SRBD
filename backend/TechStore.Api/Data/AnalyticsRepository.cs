using System.Data;
using Microsoft.Data.SqlClient;
using TechStore.Api.Models;

namespace TechStore.Api.Data;

public sealed class AnalyticsRepository
{
    private readonly SqlConnectionFactory _factory;

    public AnalyticsRepository(SqlConnectionFactory factory)
    {
        _factory = factory;
    }

    public async Task<BelowAvgAnalyticsDto> GetBelowAverageAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                CAST(ISNULL(AVG(Price), 0) AS DECIMAL(10, 2)) AS AvgPrice,
                dbo.fn_CountProductsBelowAvgPrice()           AS BelowAvgCount,
                COUNT(*)                                      AS TotalProducts
            FROM dbo.Products;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        await reader.ReadAsync(ct);

        return new BelowAvgAnalyticsDto(
            AveragePrice: reader.GetDecimal(0),
            BelowAverageCount: reader.GetInt32(1),
            TotalProducts: reader.GetInt32(2),
            ExecutedSql: "SELECT CAST(AVG(Price) AS DECIMAL(10, 2)), dbo.fn_CountProductsBelowAvgPrice(), COUNT(*) FROM dbo.Products;"
        );
    }

    public async Task<BrandsAbovePriceDto> GetBrandsAbovePriceAsync(
        decimal minPrice,
        string sectionName,
        CancellationToken ct = default)
    {
        const string sql = "SELECT dbo.fn_CountBrandsAbovePriceInSection(@MinPrice, @SectionName);";

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@MinPrice", SqlDbType.Decimal)
        {
            Precision = 10,
            Scale = 2,
            Value = minPrice
        });
        cmd.Parameters.Add(new SqlParameter("@SectionName", SqlDbType.NVarChar, 50)
        {
            Value = sectionName ?? string.Empty
        });

        object? scalar = await cmd.ExecuteScalarAsync(ct);
        string resultText = scalar?.ToString() ?? "Інформація відсутня";

        return new BrandsAbovePriceDto(
            MinPrice: minPrice,
            SectionName: sectionName ?? string.Empty,
            ResultText: resultText,
            ExecutedSql: $"SELECT dbo.fn_CountBrandsAbovePriceInSection({minPrice}, N'{sectionName}');"
        );
    }

    public async Task<CheaperThanAnalyticsDto> GetCheaperThanAsync(
        decimal maxPrice,
        CancellationToken ct = default)
    {
        const string sql = """
            SELECT dbo.fn_CountProductsCheaperThan(@MaxPrice) AS ScalarCount;

            SELECT
                ProductID,
                SKU,
                ProductName,
                BrandName,
                SectionName,
                Price,
                Quantity
            FROM dbo.fn_GetProductsCheaperThan(@MaxPrice)
            ORDER BY Price ASC, ProductID ASC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@MaxPrice", SqlDbType.Decimal)
        {
            Precision = 10,
            Scale = 2,
            Value = maxPrice
        });

        await using var reader = await cmd.ExecuteReaderAsync(ct);
        await reader.ReadAsync(ct);
        int scalarCount = reader.GetInt32(0);

        var rows = new List<CheaperProductRowDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                rows.Add(new CheaperProductRowDto(
                    ProductId: reader.GetInt32(0),
                    Sku: reader.GetString(1),
                    ProductName: reader.GetString(2),
                    BrandName: reader.GetString(3),
                    SectionName: reader.GetString(4),
                    Price: reader.GetDecimal(5),
                    Quantity: reader.GetInt32(6)
                ));
            }
        }

        return new CheaperThanAnalyticsDto(
            MaxPrice: maxPrice,
            ScalarCount: scalarCount,
            ScalarExecutedSql: $"SELECT dbo.fn_CountProductsCheaperThan({maxPrice});",
            TableRows: rows,
            TableExecutedSql: $"SELECT * FROM dbo.fn_GetProductsCheaperThan({maxPrice}) ORDER BY Price ASC;"
        );
    }
}
