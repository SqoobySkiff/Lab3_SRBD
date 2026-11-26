using TechStore.Api.Data;
using TechStore.Api.Middleware;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

builder.Services.AddSingleton<SqlConnectionFactory>();
builder.Services.AddScoped<ProductRepository>();
builder.Services.AddScoped<SectionRepository>();
builder.Services.AddScoped<AnalyticsRepository>();
builder.Services.AddScoped<AuditRepository>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendDev", policy =>
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

app.UseMiddleware<SqlExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("FrontendDev");
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();

app.Run();
