using System.Net;
using System.Text.Json;

namespace SteamVerde.Api.Services;

public sealed class ApiException(int statusCode, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
    public static ApiException BadRequest(string message) => new((int)HttpStatusCode.BadRequest, message);
    public static ApiException NotFound(string message = "No se encontró el recurso solicitado.") => new((int)HttpStatusCode.NotFound, message);
    public static ApiException Conflict(string message) => new((int)HttpStatusCode.Conflict, message);
}

public sealed class ApiExceptionMiddleware(RequestDelegate next, ILogger<ApiExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try { await next(context); }
        catch (ApiException exception)
        {
            logger.LogInformation("Request rejected with {StatusCode}: {Message}", exception.StatusCode, exception.Message);
            if (context.Response.HasStarted) throw;
            context.Response.Clear();
            context.Response.StatusCode = exception.StatusCode;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new { message = exception.Message }));
        }
        catch (UnauthorizedAccessException exception)
        {
            if (context.Response.HasStarted) throw;
            context.Response.Clear();
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new { message = exception.Message }));
        }
    }
}
