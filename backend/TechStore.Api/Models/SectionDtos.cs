namespace TechStore.Api.Models;

public sealed record SectionListItemDto(
    int SectionId,
    string SectionName,
    byte FloorNumber,
    string? SectionInfo,
    int ProductCount,
    int TotalStockUnits,
    int StaffCount
);

public sealed record SectionProductItemDto(
    int ProductId,
    string Sku,
    string ProductName,
    string BrandName,
    decimal Price,
    int Quantity,
    string? Description
);

public sealed record SectionStaffItemDto(
    int StaffId,
    string FullName,
    string Position,
    string Phone
);

public sealed record SectionMasterDetailDto(
    int SectionId,
    string SectionName,
    byte FloorNumber,
    string? SectionInfo,
    IReadOnlyList<SectionProductItemDto> Products,
    IReadOnlyList<SectionStaffItemDto> Staff
);

public sealed record InsertSectionRequest(
    string NewSectionName,
    int FloorNumber,
    string? NewSectionInfo
);

public sealed record InsertSectionResultDto(
    int SectionId,
    string SectionName,
    byte FloorNumber,
    string? SectionInfo
);

public sealed record MarkStockRequest(
    string SectionName
);

public sealed record MarkStockResultDto(
    int SectionId,
    string SectionName,
    int MinQty,
    int MaxQty,
    decimal LowBound,
    decimal HighBound,
    int LowMarkedCount,
    int HighMarkedCount
);

public sealed record AddStaffRequest(
    string FullName,
    string Position,
    string HomeAddress,
    string Phone,
    int SectionId
);

public sealed record AddStaffResultDto(
    int StaffId,
    string FullName,
    string Position,
    string HomeAddress,
    string Phone,
    int SectionId
);

public sealed record DeleteSectionResultDto(
    int SectionId,
    string SectionName
);
