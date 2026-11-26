using System.Data;
using Microsoft.Data.SqlClient;
using TechStore.Api.Models;

namespace TechStore.Api.Data;

public sealed class ProductRepository
{
    private readonly SqlConnectionFactory _factory;

    public ProductRepository(SqlConnectionFactory factory)
    {
        _factory = factory;
    }

    public async Task<IReadOnlyList<ProductListItemDto>> GetProductsAsync(
        string? search,
        int? sectionId,
        int? brandId,
        CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                p.ProductID,
                p.SKU,
                p.ProductName,
                p.BrandID,
                b.BrandName,
                p.SectionID,
                s.SectionName,
                p.Price,
                p.Quantity,
                CAST(p.Price * p.Quantity AS DECIMAL(12, 2)) AS TotalStockValue,
                COUNT(so.SaleID) AS SalesCount,
                ISNULL(SUM(so.Quantity), 0) AS TotalUnitsSold,
                p.Description
            FROM dbo.Products AS p
            INNER JOIN dbo.Brands AS b ON p.BrandID = b.BrandID
            INNER JOIN dbo.StoreSections AS s ON p.SectionID = s.SectionID
            LEFT JOIN dbo.SalesOrders AS so ON p.ProductID = so.ProductID
            WHERE (@Search IS NULL OR p.ProductName LIKE N'%' + @Search + N'%' OR p.SKU LIKE '%' + @Search + '%')
              AND (@SectionId IS NULL OR p.SectionID = @SectionId)
              AND (@BrandId IS NULL OR p.BrandID = @BrandId)
            GROUP BY
                p.ProductID, p.SKU, p.ProductName, p.BrandID, b.BrandName,
                p.SectionID, s.SectionName, p.Price, p.Quantity, p.Description
            ORDER BY p.ProductID ASC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@Search", SqlDbType.NVarChar, 100)
        {
            Value = string.IsNullOrWhiteSpace(search) ? DBNull.Value : search.Trim()
        });
        cmd.Parameters.Add(new SqlParameter("@SectionId", SqlDbType.Int)
        {
            Value = sectionId.HasValue ? sectionId.Value : DBNull.Value
        });
        cmd.Parameters.Add(new SqlParameter("@BrandId", SqlDbType.Int)
        {
            Value = brandId.HasValue ? brandId.Value : DBNull.Value
        });

        var items = new List<ProductListItemDto>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            items.Add(new ProductListItemDto(
                ProductId: reader.GetInt32(0),
                Sku: reader.GetString(1),
                ProductName: reader.GetString(2),
                BrandId: reader.GetInt32(3),
                BrandName: reader.GetString(4),
                SectionId: reader.GetInt32(5),
                SectionName: reader.GetString(6),
                Price: reader.GetDecimal(7),
                Quantity: reader.GetInt32(8),
                TotalStockValue: reader.GetDecimal(9),
                SalesCount: reader.GetInt32(10),
                TotalUnitsSold: reader.GetInt32(11),
                Description: reader.IsDBNull(12) ? null : reader.GetString(12)
            ));
        }

        return items;
    }

    public async Task<ProductMasterDetailDto> GetProductMasterDetailAsync(int productId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                p.ProductID,
                p.SKU,
                p.ProductName,
                p.Price,
                p.Quantity,
                CAST(p.Price * p.Quantity AS DECIMAL(12, 2)) AS TotalStockValue,
                p.Description,
                b.BrandID,
                b.BrandName,
                b.Country,
                b.SupportEmail,
                s.SectionID,
                s.SectionName,
                s.FloorNumber,
                COUNT(so.SaleID) AS TotalReceipts,
                ISNULL(SUM(so.Quantity), 0) AS TotalUnitsSold,
                CAST(ISNULL(SUM(so.Quantity * p.Price), 0) AS DECIMAL(12, 2)) AS TotalRevenue
            FROM dbo.Products AS p
            INNER JOIN dbo.Brands AS b ON p.BrandID = b.BrandID
            INNER JOIN dbo.StoreSections AS s ON p.SectionID = s.SectionID
            LEFT JOIN dbo.SalesOrders AS so ON p.ProductID = so.ProductID
            WHERE p.ProductID = @ProductID
            GROUP BY
                p.ProductID, p.SKU, p.ProductName, p.Price, p.Quantity, p.Description,
                b.BrandID, b.BrandName, b.Country, b.SupportEmail,
                s.SectionID, s.SectionName, s.FloorNumber;

            SELECT
                so.SaleID,
                so.ReceiptNo,
                so.SaleDate,
                so.Quantity,
                CAST(so.Quantity * p.Price AS DECIMAL(12, 2)) AS LineTotal,
                so.StaffID,
                st.FullName AS SellerName,
                st.Position AS SellerPosition
            FROM dbo.SalesOrders AS so
            INNER JOIN dbo.Products AS p ON so.ProductID = p.ProductID
            LEFT JOIN dbo.Staff AS st ON so.StaffID = st.StaffID
            WHERE so.ProductID = @ProductID
            ORDER BY so.SaleDate DESC, so.SaleID DESC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@ProductID", SqlDbType.Int) { Value = productId });

        await using var reader = await cmd.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct))
        {
            throw new KeyNotFoundException($"Товар з ID #{productId} не знайдено.");
        }

        int id = reader.GetInt32(0);
        string sku = reader.GetString(1);
        string name = reader.GetString(2);
        decimal price = reader.GetDecimal(3);
        int qty = reader.GetInt32(4);
        decimal stockVal = reader.GetDecimal(5);
        string? desc = reader.IsDBNull(6) ? null : reader.GetString(6);
        int brandId = reader.GetInt32(7);
        string brandName = reader.GetString(8);
        string brandCountry = reader.GetString(9);
        string? supportEmail = reader.IsDBNull(10) ? null : reader.GetString(10);
        int sectionId = reader.GetInt32(11);
        string sectionName = reader.GetString(12);
        byte floorNumber = reader.GetByte(13);
        int totalReceipts = reader.GetInt32(14);
        int totalUnitsSold = reader.GetInt32(15);
        decimal totalRevenue = reader.GetDecimal(16);

        var sales = new List<ProductSaleRowDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                sales.Add(new ProductSaleRowDto(
                    SaleId: reader.GetInt32(0),
                    ReceiptNo: reader.GetInt32(1),
                    SaleDate: reader.GetDateTime(2),
                    Quantity: reader.GetInt32(3),
                    LineTotal: reader.GetDecimal(4),
                    StaffId: reader.IsDBNull(5) ? null : reader.GetInt32(5),
                    SellerName: reader.IsDBNull(6) ? null : reader.GetString(6),
                    SellerPosition: reader.IsDBNull(7) ? null : reader.GetString(7)
                ));
            }
        }

        return new ProductMasterDetailDto(
            ProductId: id,
            Sku: sku,
            ProductName: name,
            Price: price,
            Quantity: qty,
            TotalStockValue: stockVal,
            Description: desc,
            BrandId: brandId,
            BrandName: brandName,
            BrandCountry: brandCountry,
            BrandSupportEmail: supportEmail,
            SectionId: sectionId,
            SectionName: sectionName,
            FloorNumber: floorNumber,
            TotalReceipts: totalReceipts,
            TotalUnitsSold: totalUnitsSold,
            TotalRevenue: totalRevenue,
            Sales: sales
        );
    }

    public async Task<CatalogLookupsDto> GetLookupsAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT BrandID, BrandName, Country FROM dbo.Brands ORDER BY BrandName;
            SELECT SectionID, SectionName, FloorNumber FROM dbo.StoreSections ORDER BY SectionID;
            SELECT st.StaffID, st.FullName, st.Position, st.SectionID, s.SectionName
            FROM dbo.Staff AS st
            INNER JOIN dbo.StoreSections AS s ON st.SectionID = s.SectionID
            ORDER BY st.FullName;
            SELECT ISNULL(MAX(ReceiptNo), 1000) + 1 FROM dbo.SalesOrders;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(ct);

        var brands = new List<BrandLookupDto>();
        while (await reader.ReadAsync(ct))
        {
            brands.Add(new BrandLookupDto(reader.GetInt32(0), reader.GetString(1), reader.GetString(2)));
        }

        var sections = new List<SectionLookupDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                sections.Add(new SectionLookupDto(reader.GetInt32(0), reader.GetString(1), reader.GetByte(2)));
            }
        }

        var staff = new List<StaffLookupDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                staff.Add(new StaffLookupDto(
                    reader.GetInt32(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    reader.GetInt32(3),
                    reader.GetString(4)
                ));
            }
        }

        int nextReceiptNo = 1001;
        if (await reader.NextResultAsync(ct) && await reader.ReadAsync(ct))
        {
            nextReceiptNo = reader.GetInt32(0);
        }

        return new CatalogLookupsDto(brands, sections, staff, nextReceiptNo);
    }

    public async Task<CommandExecutionResult<RegisterSaleResultDto>> RegisterSaleAsync(
        RegisterSaleRequest request,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_RegisterSale", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@ProductID", SqlDbType.Int) { Value = request.ProductId });
            cmd.Parameters.Add(new SqlParameter("@ReceiptNo", SqlDbType.Int) { Value = request.ReceiptNo });
            cmd.Parameters.Add(new SqlParameter("@Quantity", SqlDbType.Int) { Value = request.Quantity });
            cmd.Parameters.Add(new SqlParameter("@StaffID", SqlDbType.Int)
            {
                Value = request.StaffId.HasValue ? request.StaffId.Value : DBNull.Value
            });

            string executedSql = $"EXEC dbo.usp_RegisterSale @ProductID = {request.ProductId}, @ReceiptNo = {request.ReceiptNo}, @Quantity = {request.Quantity}, @StaffID = {(request.StaffId.HasValue ? request.StaffId.Value.ToString() : "NULL")};";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_RegisterSale не повернула результат.");
            }

            var result = new RegisterSaleResultDto(
                SaleId: reader.GetInt32(0),
                ReceiptNo: reader.GetInt32(1),
                ProductId: reader.GetInt32(2),
                ProductName: reader.GetString(3),
                ActionType: reader.GetString(4),
                SoldQuantity: reader.GetInt32(5),
                RemainingStock: reader.GetInt32(6)
            );

            return new CommandExecutionResult<RegisterSaleResultDto>(result, executedSql, messages);
        }
    }

    public async Task<CommandExecutionResult<AddProductResultDto>> AddProductAsync(
        AddProductRequest request,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_AddProduct", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@SKU", SqlDbType.VarChar, 20) { Value = request.Sku ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@ProductName", SqlDbType.NVarChar, 100) { Value = request.ProductName ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@Price", SqlDbType.Decimal)
            {
                Precision = 10,
                Scale = 2,
                Value = request.Price
            });
            cmd.Parameters.Add(new SqlParameter("@Quantity", SqlDbType.Int) { Value = request.Quantity });
            cmd.Parameters.Add(new SqlParameter("@BrandID", SqlDbType.Int) { Value = request.BrandId });
            cmd.Parameters.Add(new SqlParameter("@SectionID", SqlDbType.Int) { Value = request.SectionId });
            cmd.Parameters.Add(new SqlParameter("@Description", SqlDbType.NVarChar, 250)
            {
                Value = string.IsNullOrWhiteSpace(request.Description) ? DBNull.Value : request.Description
            });

            string executedSql = $"EXEC dbo.usp_AddProduct @SKU = '{request.Sku}', @ProductName = N'{request.ProductName}', @Price = {request.Price}, @Quantity = {request.Quantity}, @BrandID = {request.BrandId}, @SectionID = {request.SectionId};";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_AddProduct не повернула результат.");
            }

            var result = new AddProductResultDto(
                ProductId: reader.GetInt32(0),
                Sku: reader.GetString(1),
                ProductName: reader.GetString(2),
                Price: reader.GetDecimal(3),
                Quantity: reader.GetInt32(4),
                BrandId: reader.GetInt32(5),
                SectionId: reader.GetInt32(6),
                Description: reader.IsDBNull(7) ? null : reader.GetString(7)
            );

            return new CommandExecutionResult<AddProductResultDto>(result, executedSql, messages);
        }
    }

    public async Task<CommandExecutionResult<AddProductResultDto>> UpdateProductAsync(
        int productId,
        UpdateProductRequest request,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_UpdateProduct", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@ProductID", SqlDbType.Int) { Value = productId });
            cmd.Parameters.Add(new SqlParameter("@ProductName", SqlDbType.NVarChar, 100) { Value = request.ProductName ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@Price", SqlDbType.Decimal)
            {
                Precision = 10,
                Scale = 2,
                Value = request.Price
            });
            cmd.Parameters.Add(new SqlParameter("@Quantity", SqlDbType.Int) { Value = request.Quantity });
            cmd.Parameters.Add(new SqlParameter("@BrandID", SqlDbType.Int) { Value = request.BrandId });
            cmd.Parameters.Add(new SqlParameter("@SectionID", SqlDbType.Int) { Value = request.SectionId });
            cmd.Parameters.Add(new SqlParameter("@Description", SqlDbType.NVarChar, 250)
            {
                Value = string.IsNullOrWhiteSpace(request.Description) ? DBNull.Value : request.Description
            });

            string executedSql = $"EXEC dbo.usp_UpdateProduct @ProductID = {productId}, @ProductName = N'{request.ProductName}', @Price = {request.Price}, @Quantity = {request.Quantity}, @BrandID = {request.BrandId}, @SectionID = {request.SectionId};";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_UpdateProduct не повернула результат.");
            }

            var result = new AddProductResultDto(
                ProductId: reader.GetInt32(0),
                Sku: reader.GetString(1),
                ProductName: reader.GetString(2),
                Price: reader.GetDecimal(3),
                Quantity: reader.GetInt32(4),
                BrandId: reader.GetInt32(5),
                SectionId: reader.GetInt32(6),
                Description: reader.IsDBNull(7) ? null : reader.GetString(7)
            );

            return new CommandExecutionResult<AddProductResultDto>(result, executedSql, messages);
        }
    }
}
