using Microsoft.AspNetCore.Mvc;
using TechStore.Api.Data;
using TechStore.Api.Models;

namespace TechStore.Api.Controllers;

[ApiController]
[Route("api/analytics")]
public sealed class AnalyticsController : ControllerBase
{
    private readonly AnalyticsRepository _repository;

    public AnalyticsController(AnalyticsRepository repository)
    {
        _repository = repository;
    }

    [HttpGet("below-avg")]
    public async Task<ActionResult<BelowAvgAnalyticsDto>> GetBelowAvg(CancellationToken ct)
    {
        return Ok(await _repository.GetBelowAverageAsync(ct));
    }

    [HttpGet("brands-above-price")]
    public async Task<ActionResult<BrandsAbovePriceDto>> GetBrandsAbovePrice(
        [FromQuery] decimal minPrice = 15000,
        [FromQuery] string sectionName = "Відеокарти",
        CancellationToken ct = default)
    {
        return Ok(await _repository.GetBrandsAbovePriceAsync(minPrice, sectionName, ct));
    }

    [HttpGet("cheaper-than")]
    public async Task<ActionResult<CheaperThanAnalyticsDto>> GetCheaperThan(
        [FromQuery] decimal maxPrice = 15000,
        CancellationToken ct = default)
    {
        return Ok(await _repository.GetCheaperThanAsync(maxPrice, ct));
    }
}
