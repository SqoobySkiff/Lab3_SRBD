using Microsoft.AspNetCore.Mvc;
using TechStore.Api.Data;
using TechStore.Api.Models;

namespace TechStore.Api.Controllers;

[ApiController]
[Route("api/products")]
public sealed class ProductsController : ControllerBase
{
    private readonly ProductRepository _repository;

    public ProductsController(ProductRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductListItemDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? sectionId,
        [FromQuery] int? brandId,
        CancellationToken ct)
    {
        var result = await _repository.GetProductsAsync(search, sectionId, brandId, ct);
        return Ok(result);
    }

    [HttpGet("lookups")]
    public async Task<ActionResult<CatalogLookupsDto>> GetLookups(CancellationToken ct)
    {
        var result = await _repository.GetLookupsAsync(ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductMasterDetailDto>> GetById(int id, CancellationToken ct)
    {
        var result = await _repository.GetProductMasterDetailAsync(id, ct);
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<CommandExecutionResult<AddProductResultDto>>> AddProduct(
        [FromBody] AddProductRequest request,
        CancellationToken ct)
    {
        var result = await _repository.AddProductAsync(request, ct);
        return Ok(result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<CommandExecutionResult<AddProductResultDto>>> UpdateProduct(
        int id,
        [FromBody] UpdateProductRequest request,
        CancellationToken ct)
    {
        var result = await _repository.UpdateProductAsync(id, request, ct);
        return Ok(result);
    }

    [HttpPost("sales")]
    public async Task<ActionResult<CommandExecutionResult<RegisterSaleResultDto>>> RegisterSale(
        [FromBody] RegisterSaleRequest request,
        CancellationToken ct)
    {
        var result = await _repository.RegisterSaleAsync(request, ct);
        return Ok(result);
    }
}
