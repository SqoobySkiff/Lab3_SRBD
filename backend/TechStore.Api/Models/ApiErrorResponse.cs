namespace TechStore.Api.Models;

public sealed record SqlErrorDetailDto(
    int Number,
    byte Class,
    byte State,
    string? Procedure,
    int LineNumber,
    string Message
);

public sealed record ApiErrorResponse(
    string Title,
    string Category,
    bool IsCustomUserException,
    int ErrorNumber,
    byte Severity,
    byte State,
    string? Procedure,
    int LineNumber,
    string? Server,
    string Message,
    string? Hint,
    IReadOnlyList<SqlErrorDetailDto> SqlErrors
);
