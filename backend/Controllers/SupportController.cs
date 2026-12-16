using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Other;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/support")]
public sealed class SupportController(IOtherService other) : ApiControllerBase
{
    [HttpGet("faqs")]
    public IActionResult Faqs() => Ok(other.GetSupportFaqs());

    [HttpGet("my-thread")]
    public IActionResult MyThread() =>
        Ok(other.GetMyThread(OptionalUser(), Request.Headers["X-Guest-Thread"].ToString()));

    [HttpPost("messages")]
    public IActionResult SendMessage([FromBody] JsonObject body) =>
        StatusCode(201, other.SendSupportMessage(OptionalUser(), Request.Headers["X-Guest-Thread"].ToString(), body));

    [HttpGet("threads")]
    public IActionResult GetThreads() =>
        Ok(other.GetSupportThreads(RequireUser()));

    [HttpGet("threads/{threadId}")]
    public IActionResult GetThreadDetails(string threadId) =>
        Ok(other.GetSupportThreadDetails(RequireUser(), threadId));

    [HttpPost("threads/{threadId}/reply")]
    public IActionResult Reply(string threadId, [FromBody] SupportReplyRequest request) =>
        StatusCode(201, other.ReplyToSupportThread(RequireUser(), threadId, request));

    [HttpPatch("threads/{threadId}/status")]
    public IActionResult UpdateStatus(string threadId, [FromBody] SupportStatusRequest request) =>
        Ok(other.UpdateSupportThreadStatus(RequireUser(), threadId, request));
}
