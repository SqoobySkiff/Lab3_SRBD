using Microsoft.AspNetCore.Mvc;
using TechStore.Api.Data;
using TechStore.Api.Models;

namespace TechStore.Api.Controllers;

[ApiController]
[Route("api/sections")]
public sealed class SectionsController : ControllerBase
{
    private readonly SectionRepository _repository;

    public SectionsController(SectionRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<SectionListItemDto>>> GetAll(CancellationToken ct)
    {
        var result = await _repository.GetSectionsAsync(ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SectionMasterDetailDto>> GetById(int id, CancellationToken ct)
    {
        var result = await _repository.GetSectionMasterDetailAsync(id, ct);
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<CommandExecutionResult<InsertSectionResultDto>>> InsertSection(
        [FromBody] InsertSectionRequest request,
        CancellationToken ct)
    {
        var result = await _repository.InsertSectionAsync(request, ct);
        return Ok(result);
    }

    [HttpPost("mark-stock")]
    public async Task<ActionResult<CommandExecutionResult<MarkStockResultDto>>> MarkStockLevel(
        [FromBody] MarkStockRequest request,
        CancellationToken ct)
    {
        var result = await _repository.MarkStockLevelBySectionAsync(request, ct);
        return Ok(result);
    }

    [HttpPost("staff")]
    public async Task<ActionResult<CommandExecutionResult<AddStaffResultDto>>> AddStaff(
        [FromBody] AddStaffRequest request,
        CancellationToken ct)
    {
        var result = await _repository.AddStaffAsync(request, ct);
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult<CommandExecutionResult<DeleteSectionResultDto>>> DeleteSection(
        int id,
        CancellationToken ct)
    {
        var result = await _repository.DeleteSectionAsync(id, ct);
        return Ok(result);
    }
}
