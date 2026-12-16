namespace SpaceFlow.Api.Models;

public sealed class ApiError(int status, string message) : Exception(message)
{
    public int Status => status;
}
