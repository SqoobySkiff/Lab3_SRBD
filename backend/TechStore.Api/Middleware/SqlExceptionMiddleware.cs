using System.Text.Json;
using Microsoft.Data.SqlClient;
using TechStore.Api.Models;

namespace TechStore.Api.Middleware;

public sealed class SqlExceptionMiddleware
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly RequestDelegate _next;
    private readonly ILogger<SqlExceptionMiddleware> _logger;

    public SqlExceptionMiddleware(RequestDelegate next, ILogger<SqlExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (SqlException ex)
        {
            _logger.LogWarning(ex, "SQL Server exception #{Number} in {Procedure} line {Line}: {Message}",
                ex.Number, ex.Procedure, ex.LineNumber, ex.Message);

            var (statusCode, response) = MapSqlException(ex);
            context.Response.StatusCode = statusCode;
            context.Response.ContentType = "application/json; charset=utf-8";
            await context.Response.WriteAsync(JsonSerializer.Serialize(response, JsonOptions));
        }
        catch (KeyNotFoundException ex)
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            context.Response.ContentType = "application/json; charset=utf-8";
            var response = new ApiErrorResponse(
                Title: "Запис не знайдено",
                Category: "Відсутній ресурс",
                IsCustomUserException: false,
                ErrorNumber: 404,
                Severity: 0,
                State: 0,
                Procedure: null,
                LineNumber: 0,
                Server: null,
                Message: ex.Message,
                Hint: null,
                SqlErrors: []
            );
            await context.Response.WriteAsync(JsonSerializer.Serialize(response, JsonOptions));
        }
    }

    private static (int StatusCode, ApiErrorResponse Response) MapSqlException(SqlException ex)
    {
        var sqlErrors = new List<SqlErrorDetailDto>(ex.Errors.Count);
        foreach (SqlError err in ex.Errors)
        {
            sqlErrors.Add(new SqlErrorDetailDto(
                err.Number,
                err.Class,
                err.State,
                string.IsNullOrWhiteSpace(err.Procedure) ? null : err.Procedure,
                err.LineNumber,
                err.Message
            ));
        }

        bool isCustom = ex.Number >= 50000;
        string? procedure = string.IsNullOrWhiteSpace(ex.Procedure) ? null : ex.Procedure;

        (int statusCode, string title, string category, string? hint) = ex.Number switch
        {
            50000 => (
                StatusCodes.Status422UnprocessableEntity,
                "Операцію заблоковано тригером БД",
                "Користувацьке виключення тригера (RAISERROR)",
                "Тригер dbo.createOrdersTrigger забороняє додавання товарів у вихідні та поза робочими годинами (09:00–18:00), а спробу зафіксовано в dbo.ProductsOffHoursLog."
            ),
            >= 50001 and <= 50999 => (
                StatusCodes.Status422UnprocessableEntity,
                "Помилка бізнес-логіки на сервері БД",
                "Користувацьке виключення підпрограми SQL Server (THROW)",
                GetCustomHint(ex.Number)
            ),
            2627 or 2601 => (
                StatusCodes.Status409Conflict,
                "Конфлікт унікальності даних",
                "Порушення обмеження UNIQUE / PRIMARY KEY",
                "Значення унікального поля (SKU, назва або телефон) вже існує в таблиці."
            ),
            547 => (
                StatusCodes.Status400BadRequest,
                "Порушення цілісності зв'язків або умов",
                "Порушення обмеження FOREIGN KEY / CHECK",
                "Перевірте коректність зовнішніх ключів та допустимих діапазонів значень."
            ),
            -2 or 2 or 53 or 4060 => (
                StatusCodes.Status503ServiceUnavailable,
                "Помилка з'єднання з SQL Server",
                "Недоступність сервера бази даних",
                "Перевірте, чи запущено службу MSSQLSERVER та чи існує база даних TechStoreDB."
            ),
            _ => (
                StatusCodes.Status500InternalServerError,
                "Помилка виконання SQL-запиту",
                "Системне виключення SQL Server",
                null
            )
        };

        var payload = new ApiErrorResponse(
            Title: title,
            Category: category,
            IsCustomUserException: isCustom,
            ErrorNumber: ex.Number,
            Severity: ex.Class,
            State: ex.State,
            Procedure: procedure,
            LineNumber: ex.LineNumber,
            Server: string.IsNullOrWhiteSpace(ex.Server) ? null : ex.Server,
            Message: ex.Message,
            Hint: hint,
            SqlErrors: sqlErrors
        );

        return (statusCode, payload);
    }

    private static string? GetCustomHint(int errorNumber) => errorNumber switch
    {
        50001 => "Перевірте коректність номера чека (@ReceiptNo > 0) та кількості (@Quantity > 0).",
        50002 => "Вкажіть існуючі ідентифікатори товару та працівника.",
        50003 => "Зменште кількість у продажі до доступного залишку на складі.",
        50004 => "Задайте унікальну непорожню назву відділу.",
        50005 => "Допустимий номер поверху: від 1 до 5 (обмеження CK_StoreSections_Floor).",
        50006 => "Оберіть існуючий відділ із різними залишками товарів (MinQty <> MaxQty).",
        50007 => "Перевірте унікальність SKU, додатну ціну, невід'ємний залишок та існуючі BrandID/SectionID.",
        50008 => "Заповніть ПІБ, адресу, унікальний номер телефону та існуючий відділ.",
        50009 => "Видалити можна лише порожній відділ без прив'язаних товарів і працівників.",
        _ => null
    };
}
