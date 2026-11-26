using Microsoft.Data.SqlClient;

namespace TechStore.Api.Data;

public sealed class SqlConnectionFactory
{
    private readonly string _connectionString;

    public SqlConnectionFactory(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("TechStoreDb")
            ?? throw new InvalidOperationException("Connection string 'TechStoreDb' is not configured.");
    }

    public SqlConnection CreateConnection() => new(_connectionString);

    public async Task<SqlConnection> OpenConnectionAsync(CancellationToken ct = default)
    {
        var conn = CreateConnection();
        await conn.OpenAsync(ct);
        return conn;
    }

    public async Task<(SqlConnection Connection, List<string> Messages)> OpenWithMessageCaptureAsync(CancellationToken ct = default)
    {
        var messages = new List<string>();
        var conn = CreateConnection();
        conn.FireInfoMessageEventOnUserErrors = false;
        conn.InfoMessage += (_, args) =>
        {
            foreach (SqlError err in args.Errors)
            {
                if (!string.IsNullOrWhiteSpace(err.Message))
                {
                    messages.Add(err.Message);
                }
            }
        };
        await conn.OpenAsync(ct);
        return (conn, messages);
    }
}
