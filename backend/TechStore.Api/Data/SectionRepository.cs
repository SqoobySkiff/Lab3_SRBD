using System.Data;
using Microsoft.Data.SqlClient;
using TechStore.Api.Models;

namespace TechStore.Api.Data;

public sealed class SectionRepository
{
    private readonly SqlConnectionFactory _factory;

    public SectionRepository(SqlConnectionFactory factory)
    {
        _factory = factory;
    }

    public async Task<IReadOnlyList<SectionListItemDto>> GetSectionsAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                s.SectionID,
                s.SectionName,
                s.FloorNumber,
                s.SectionInfo,
                (SELECT COUNT(*) FROM dbo.Products AS p WHERE p.SectionID = s.SectionID) AS ProductCount,
                (SELECT ISNULL(SUM(p.Quantity), 0) FROM dbo.Products AS p WHERE p.SectionID = s.SectionID) AS TotalStockUnits,
                (SELECT COUNT(*) FROM dbo.Staff AS st WHERE st.SectionID = s.SectionID) AS StaffCount
            FROM dbo.StoreSections AS s
            ORDER BY s.SectionID ASC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(ct);

        var items = new List<SectionListItemDto>();
        while (await reader.ReadAsync(ct))
        {
            items.Add(new SectionListItemDto(
                SectionId: reader.GetInt32(0),
                SectionName: reader.GetString(1),
                FloorNumber: reader.GetByte(2),
                SectionInfo: reader.IsDBNull(3) ? null : reader.GetString(3),
                ProductCount: reader.GetInt32(4),
                TotalStockUnits: reader.GetInt32(5),
                StaffCount: reader.GetInt32(6)
            ));
        }

        return items;
    }

    public async Task<SectionMasterDetailDto> GetSectionMasterDetailAsync(int sectionId, CancellationToken ct = default)
    {
        const string sql = """
            SELECT SectionID, SectionName, FloorNumber, SectionInfo
            FROM dbo.StoreSections
            WHERE SectionID = @SectionID;

            SELECT
                p.ProductID,
                p.SKU,
                p.ProductName,
                b.BrandName,
                p.Price,
                p.Quantity,
                p.Description
            FROM dbo.Products AS p
            INNER JOIN dbo.Brands AS b ON p.BrandID = b.BrandID
            WHERE p.SectionID = @SectionID
            ORDER BY p.Quantity ASC, p.ProductName ASC;

            SELECT StaffID, FullName, Position, Phone
            FROM dbo.Staff
            WHERE SectionID = @SectionID
            ORDER BY FullName ASC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@SectionID", SqlDbType.Int) { Value = sectionId });

        await using var reader = await cmd.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct))
        {
            throw new KeyNotFoundException($"Відділ з ID #{sectionId} не знайдено.");
        }

        int id = reader.GetInt32(0);
        string name = reader.GetString(1);
        byte floor = reader.GetByte(2);
        string? info = reader.IsDBNull(3) ? null : reader.GetString(3);

        var products = new List<SectionProductItemDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                products.Add(new SectionProductItemDto(
                    ProductId: reader.GetInt32(0),
                    Sku: reader.GetString(1),
                    ProductName: reader.GetString(2),
                    BrandName: reader.GetString(3),
                    Price: reader.GetDecimal(4),
                    Quantity: reader.GetInt32(5),
                    Description: reader.IsDBNull(6) ? null : reader.GetString(6)
                ));
            }
        }

        var staff = new List<SectionStaffItemDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                staff.Add(new SectionStaffItemDto(
                    StaffId: reader.GetInt32(0),
                    FullName: reader.GetString(1),
                    Position: reader.GetString(2),
                    Phone: reader.GetString(3)
                ));
            }
        }

        return new SectionMasterDetailDto(id, name, floor, info, products, staff);
    }

    public async Task<CommandExecutionResult<InsertSectionResultDto>> InsertSectionAsync(
        InsertSectionRequest request,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_InsertSection", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@NewSectionName", SqlDbType.NVarChar, 50)
            {
                Value = request.NewSectionName ?? string.Empty
            });
            cmd.Parameters.Add(new SqlParameter("@FloorNumber", SqlDbType.Int)
            {
                Value = request.FloorNumber
            });
            cmd.Parameters.Add(new SqlParameter("@NewSectionInfo", SqlDbType.NVarChar, 300)
            {
                Value = string.IsNullOrWhiteSpace(request.NewSectionInfo) ? DBNull.Value : request.NewSectionInfo
            });

            string executedSql = $"EXEC dbo.usp_InsertSection @NewSectionName = N'{request.NewSectionName}', @FloorNumber = {request.FloorNumber}, @NewSectionInfo = {(string.IsNullOrWhiteSpace(request.NewSectionInfo) ? "NULL" : $"N'{request.NewSectionInfo}'")};";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_InsertSection не повернула результат.");
            }

            var result = new InsertSectionResultDto(
                SectionId: reader.GetInt32(0),
                SectionName: reader.GetString(1),
                FloorNumber: reader.GetByte(2),
                SectionInfo: reader.IsDBNull(3) ? null : reader.GetString(3)
            );

            return new CommandExecutionResult<InsertSectionResultDto>(result, executedSql, messages);
        }
    }

    public async Task<CommandExecutionResult<MarkStockResultDto>> MarkStockLevelBySectionAsync(
        MarkStockRequest request,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_MarkStockLevelBySection", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@SectionName", SqlDbType.NVarChar, 50)
            {
                Value = request.SectionName ?? string.Empty
            });

            string executedSql = $"EXEC dbo.usp_MarkStockLevelBySection @SectionName = N'{request.SectionName}';";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_MarkStockLevelBySection не повернула результат.");
            }

            var result = new MarkStockResultDto(
                SectionId: reader.GetInt32(0),
                SectionName: reader.GetString(1),
                MinQty: reader.GetInt32(2),
                MaxQty: reader.GetInt32(3),
                LowBound: reader.GetDecimal(4),
                HighBound: reader.GetDecimal(5),
                LowMarkedCount: reader.GetInt32(6),
                HighMarkedCount: reader.GetInt32(7)
            );

            return new CommandExecutionResult<MarkStockResultDto>(result, executedSql, messages);
        }
    }

    public async Task<CommandExecutionResult<AddStaffResultDto>> AddStaffAsync(
        AddStaffRequest request,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_AddStaff", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@FullName", SqlDbType.NVarChar, 80) { Value = request.FullName ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@Position", SqlDbType.NVarChar, 40) { Value = request.Position ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@HomeAddress", SqlDbType.NVarChar, 100) { Value = request.HomeAddress ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@Phone", SqlDbType.VarChar, 20) { Value = request.Phone ?? string.Empty });
            cmd.Parameters.Add(new SqlParameter("@SectionID", SqlDbType.Int) { Value = request.SectionId });

            string executedSql = $"EXEC dbo.usp_AddStaff @FullName = N'{request.FullName}', @Position = N'{request.Position}', @Phone = '{request.Phone}', @SectionID = {request.SectionId};";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_AddStaff не повернула результат.");
            }

            var result = new AddStaffResultDto(
                StaffId: reader.GetInt32(0),
                FullName: reader.GetString(1),
                Position: reader.GetString(2),
                HomeAddress: reader.GetString(3),
                Phone: reader.GetString(4),
                SectionId: reader.GetInt32(5)
            );

            return new CommandExecutionResult<AddStaffResultDto>(result, executedSql, messages);
        }
    }

    public async Task<CommandExecutionResult<DeleteSectionResultDto>> DeleteSectionAsync(
        int sectionId,
        CancellationToken ct = default)
    {
        var (conn, messages) = await _factory.OpenWithMessageCaptureAsync(ct);
        await using (conn)
        await using (var cmd = new SqlCommand("dbo.usp_DeleteSection", conn))
        {
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@SectionID", SqlDbType.Int) { Value = sectionId });

            string executedSql = $"EXEC dbo.usp_DeleteSection @SectionID = {sectionId};";

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            if (!await reader.ReadAsync(ct))
            {
                throw new InvalidOperationException("Процедура usp_DeleteSection не повернула результат.");
            }

            var result = new DeleteSectionResultDto(
                SectionId: reader.GetInt32(0),
                SectionName: reader.GetString(1)
            );

            return new CommandExecutionResult<DeleteSectionResultDto>(result, executedSql, messages);
        }
    }
}
