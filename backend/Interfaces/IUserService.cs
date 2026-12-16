using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.User;

namespace SpaceFlow.Api.Interfaces;

public interface IUserService
{
    object GetUsers(Row currentUser, string? role);
    object UpdateProfile(Row currentUser, UpdateProfileRequest request);
}
