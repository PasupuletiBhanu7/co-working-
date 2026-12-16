using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using MySqlConnector;
using SpaceFlow.Api.Data;
using SpaceFlow.Api.Models;
using SpaceFlow.Api.Services;

namespace SpaceFlow.Api.Controllers;

public abstract class ApiControllerBase : ControllerBase
{
    Row? resolvedUser;
    bool userResolved;

    protected Row? OptionalUser()
    {
        if (userResolved) return resolvedUser;
        userResolved = true;
        var jwt = HttpContext.RequestServices.GetRequiredService<JwtService>();
        resolvedUser = jwt.ResolveUser(HttpContext);
        return resolvedUser;
    }

    protected Row RequireUser(params string[] roles)
    {
        var user = OptionalUser();
        ApiHelpers.RequireRole(user, roles);
        return user!;
    }

    protected string ShortlistOwner()
    {
        var u = OptionalUser();
        if (u != null) return u.S("id");
        var guest = Request.Headers["X-Guest-Id"].ToString().Trim();
        return guest != "" ? "guest:" + guest : "guest:default";
    }
}

public sealed class DbTransactionFilter(ApplicationDbContext db) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        db.AcquireApiLock();
        db.Begin();
        var executed = await next();
        if (executed.Exception == null || executed.ExceptionHandled)
            db.Commit();
        else
            db.Rollback();
        db.ReleaseApiLock();
    }
}

public sealed class ApiExceptionMiddleware(RequestDelegate next, ILogger<ApiExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await next(ctx);
        }
        catch (ApiError e)
        {
            ctx.Response.StatusCode = e.Status;
            await ctx.Response.WriteAsJsonAsync(new { error = e.Message });
        }
        catch (JsonException)
        {
            ctx.Response.StatusCode = 400;
            await ctx.Response.WriteAsJsonAsync(new { error = "Invalid JSON." });
        }
        catch (MySqlException e)
        {
            logger.LogError(e, "Database operation failed");
            ctx.Response.StatusCode = e.Number == 1062 ? 409 : 500;
            await ctx.Response.WriteAsJsonAsync(new { error = e.Number == 1062 ? "Duplicate record." : "Database operation failed." });
        }
        catch (Exception e)
        {
            logger.LogError(e, "API operation failed");
            ctx.Response.StatusCode = 500;
            await ctx.Response.WriteAsJsonAsync(new { error = "Internal server error." });
        }
    }
}
