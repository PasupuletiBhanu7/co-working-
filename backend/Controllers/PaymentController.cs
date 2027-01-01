using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Payment;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/payments")]
public sealed class PaymentController(IPaymentService payments) : ApiControllerBase
{
    [HttpGet]
    public IActionResult GetAll([FromQuery] string? bookingId, [FromQuery] string? status) =>
        Ok(payments.GetPayments(RequireUser(), bookingId, status));

    [HttpPost]
    public IActionResult Process([FromBody] ProcessPaymentRequest request) =>
        StatusCode(201, payments.ProcessPayment(RequireUser(), request, settleBalance: false));

    [HttpPost("demo")]
    public IActionResult CreateDemo([FromBody] DemoPaymentResultRequest request) =>
        StatusCode(201, payments.CreateDemoPayment(RequireUser(), request.BookingId ?? ""));

    [HttpPost("demo/result")]
    public IActionResult DemoResult([FromBody] DemoPaymentResultRequest request) =>
        Ok(payments.ProcessDemoResult(RequireUser(), request));

    [HttpPost("settle-balance")]
    public IActionResult SettleBalance([FromBody] ProcessPaymentRequest request) =>
        StatusCode(201, payments.ProcessPayment(RequireUser(), request, settleBalance: true));

    [HttpPost("refund-request")]
    public IActionResult RequestRefund([FromBody] RefundRequest request) =>
        Ok(payments.ProcessRefund(RequireUser(), request, complete: false));

    [HttpPost("refund-complete")]
    public IActionResult CompleteRefund([FromBody] RefundRequest request) =>
        Ok(payments.ProcessRefund(RequireUser(), request, complete: true));

    [HttpPost("settle-deposit")]
    public IActionResult SettleDeposit([FromBody] SettleDepositRequest request) =>
        Ok(payments.SettleDeposit(RequireUser(), request));
}
