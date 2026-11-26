using Microsoft.AspNetCore.Mvc;
using TechStore.Api.Data;
using TechStore.Api.Models;

namespace TechStore.Api.Controllers;

[ApiController]
[Route("api/audit")]
public sealed class AuditController : ControllerBase
{
    private readonly AuditRepository _repository;

    public AuditController(AuditRepository repository)
    {
        _repository = repository;
    }

    [HttpGet("sales-logs")]
    public async Task<ActionResult<IReadOnlyList<SalesLogDto>>> GetSalesLogs(CancellationToken ct)
    {
        return Ok(await _repository.GetSalesLogsAsync(ct));
    }

    [HttpGet("off-hours-logs")]
    public async Task<ActionResult<IReadOnlyList<OffHoursLogDto>>> GetOffHoursLogs(CancellationToken ct)
    {
        return Ok(await _repository.GetOffHoursLogsAsync(ct));
    }

    [HttpGet("db-info")]
    public async Task<ActionResult<DatabaseInfoDto>> GetDatabaseInfo(CancellationToken ct)
    {
        return Ok(await _repository.GetDatabaseInfoAsync(ct));
    }
}
