namespace TechStore.Api.Models;

public sealed record SalesLogDto(
    int Id,
    int SaleId,
    int? ReceiptNo,
    string? Sku,
    string? ProductName,
    int? CurrentQuantity,
    DateTime ModifyDate
);

public sealed record OffHoursLogDto(
    int LogId,
    DateTime AttemptDate,
    string DayName,
    string UserName,
    string Sku,
    string ProductName,
    string Reason
);

public sealed record DbRoutineInfoDto(
    string ObjectType,
    string Name,
    string? ParentTable,
    bool? IsDisabled
);

public sealed record DatabaseInfoDto(
    string ServerName,
    string DatabaseName,
    string SqlVersion,
    DateTime ServerTime,
    bool IsWithinWorkingHours,
    IReadOnlyList<DbRoutineInfoDto> RoutinesAndTriggers
);
