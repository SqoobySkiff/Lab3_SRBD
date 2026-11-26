namespace TechStore.Api.Models;

public sealed record CommandExecutionResult<T>(
    T Data,
    string ExecutedSql,
    IReadOnlyList<string> SqlMessages
);
