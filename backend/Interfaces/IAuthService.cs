using SpaceFlow.Api.Data;
using SpaceFlow.Api.DTOs.Auth;

namespace SpaceFlow.Api.Interfaces;

public interface IAuthService
{
    object Login(LoginRequest request);
    object DemoLogin(DemoLoginRequest request);
    object Register(RegisterRequest request);
    object GetCurrentProfile(Row currentUser);
}
