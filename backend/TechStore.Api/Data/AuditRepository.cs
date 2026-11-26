using Microsoft.Data.SqlClient;
using TechStore.Api.Models;

namespace TechStore.Api.Data;

public sealed class AuditRepository
{
    private readonly SqlConnectionFactory _factory;

    public AuditRepository(SqlConnectionFactory factory)
    {
        _factory = factory;
    }

    public async Task<IReadOnlyList<SalesLogDto>> GetSalesLogsAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT
                l.Id,
                l.SaleID,
                so.ReceiptNo,
                p.SKU,
                p.ProductName,
                so.Quantity AS CurrentQuantity,
                l.ModifyDate
            FROM dbo.SalesLogs AS l
            LEFT JOIN dbo.SalesOrders AS so ON l.SaleID = so.SaleID
            LEFT JOIN dbo.Products AS p ON so.ProductID = p.ProductID
            ORDER BY l.Id DESC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(ct);

        var items = new List<SalesLogDto>();
        while (await reader.ReadAsync(ct))
        {
            items.Add(new SalesLogDto(
                Id: reader.GetInt32(0),
                SaleId: reader.GetInt32(1),
                ReceiptNo: reader.IsDBNull(2) ? null : reader.GetInt32(2),
                Sku: reader.IsDBNull(3) ? null : reader.GetString(3),
                ProductName: reader.IsDBNull(4) ? null : reader.GetString(4),
                CurrentQuantity: reader.IsDBNull(5) ? null : reader.GetInt32(5),
                ModifyDate: reader.GetDateTime(6)
            ));
        }

        return items;
    }

    public async Task<IReadOnlyList<OffHoursLogDto>> GetOffHoursLogsAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT LogID, AttemptDate, DayName, UserName, SKU, ProductName, Reason
            FROM dbo.ProductsOffHoursLog
            ORDER BY LogID DESC;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(ct);

        var items = new List<OffHoursLogDto>();
        while (await reader.ReadAsync(ct))
        {
            items.Add(new OffHoursLogDto(
                LogId: reader.GetInt32(0),
                AttemptDate: reader.GetDateTime(1),
                DayName: reader.GetString(2),
                UserName: reader.GetString(3),
                Sku: reader.GetString(4),
                ProductName: reader.GetString(5),
                Reason: reader.GetString(6)
            ));
        }

        return items;
    }

    public async Task<DatabaseInfoDto> GetDatabaseInfoAsync(CancellationToken ct = default)
    {
        const string sql = """
            SET DATEFIRST 7;
            SELECT
                @@SERVERNAME AS ServerName,
                DB_NAME()    AS DatabaseName,
                CAST(SERVERPROPERTY('ProductVersion') AS NVARCHAR(50))
                    + N' (' + CAST(SERVERPROPERTY('Edition') AS NVARCHAR(100)) + N')' AS SqlVersion,
                GETDATE()    AS ServerTime,
                CASE
                    WHEN DATEPART(dw, GETDATE()) IN (1, 7)
                      OR DATEPART(HOUR, GETDATE()) < 9
                      OR DATEPART(HOUR, GETDATE()) >= 18
                    THEN CAST(0 AS BIT)
                    ELSE CAST(1 AS BIT)
                END AS IsWithinWorkingHours;

            SELECT
                o.type_desc AS ObjectType,
                o.name      AS Name,
                OBJECT_NAME(t.parent_id) AS ParentTable,
                t.is_disabled AS IsDisabled
            FROM sys.objects AS o
            LEFT JOIN sys.triggers AS t ON o.object_id = t.object_id
            WHERE o.is_ms_shipped = 0
              AND o.type IN ('U', 'V', 'P', 'FN', 'IF', 'TF', 'TR')
            ORDER BY o.type_desc, o.name;
            """;

        await using var conn = await _factory.OpenConnectionAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(ct);

        await reader.ReadAsync(ct);
        string serverName = reader.GetString(0);
        string dbName = reader.GetString(1);
        string version = reader.GetString(2);
        DateTime serverTime = reader.GetDateTime(3);
        bool isWorkingHours = reader.GetBoolean(4);

        var routines = new List<DbRoutineInfoDto>();
        if (await reader.NextResultAsync(ct))
        {
            while (await reader.ReadAsync(ct))
            {
                routines.Add(new DbRoutineInfoDto(
                    ObjectType: reader.GetString(0),
                    Name: reader.GetString(1),
                    ParentTable: reader.IsDBNull(2) ? null : reader.GetString(2),
                    IsDisabled: reader.IsDBNull(3) ? null : reader.GetBoolean(3)
                ));
            }
        }

        return new DatabaseInfoDto(serverName, dbName, version, serverTime, isWorkingHours, routines);
    }
}
