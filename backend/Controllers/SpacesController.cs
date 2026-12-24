using System.Buffers.Binary;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using SpaceFlow.Api.DTOs.Space;
using SpaceFlow.Api.Interfaces;

namespace SpaceFlow.Api.Controllers;

[ApiController]
[Route("api/spaces")]
public sealed class SpacesController(
    ISpaceService spaces,
    IWebHostEnvironment environment,
    ILogger<SpacesController> logger) : ApiControllerBase
{
    const long MaxPanoramaBytes = 20 * 1024 * 1024;

    [HttpGet]
    public IActionResult GetSpaces(
        [FromQuery] string? category,
        [FromQuery] string? subType,
        [FromQuery] string? city,
        [FromQuery] string? propertyId,
        [FromQuery] string? status,
        [FromQuery] decimal? minCapacity,
        [FromQuery] string? facilities,
        [FromQuery] string? amenities,
        [FromQuery] string? date,
        [FromQuery] string? timeSlot) =>
        Ok(spaces.GetSpaces(new SpaceFilterQuery(
            category, subType, city, propertyId, status, minCapacity,
            !string.IsNullOrWhiteSpace(facilities) ? facilities : amenities,
            date, timeSlot)));

    [HttpGet("cities")]
    public IActionResult GetCities() => Ok(spaces.GetCities());

    [HttpGet("filters")]
    public IActionResult GetFilters() => Ok(spaces.GetFilterMetadata());

    [HttpGet("{id}")]
    public IActionResult GetById(string id) => Ok(spaces.GetSpaceById(id));

    [HttpPost("{id}/virtual-tour")]
    [RequestSizeLimit(21 * 1024 * 1024)]
    public async Task<IActionResult> UploadVirtualTour(
        string id,
        [FromForm] string? areaName,
        [FromForm] IFormFile? image,
        CancellationToken cancellationToken)
    {
        var currentUser = RequireUser();
        if (string.IsNullOrWhiteSpace(areaName)) return BadRequest(new { error = "Choose a tour area." });
        areaName = areaName.Trim();
        if (image is null || image.Length == 0) return BadRequest(new { error = "Choose a panorama image to upload." });
        if (image.Length > MaxPanoramaBytes) return BadRequest(new { error = "Panorama images must be 20 MB or smaller." });
        if (id.Length > 191 || id.Any(character => !char.IsAsciiLetterOrDigit(character) && character != '-' && character != '_'))
            return BadRequest(new { error = "Invalid venue ID." });

        await using var memory = new MemoryStream();
        await image.CopyToAsync(memory, cancellationToken);
        var imageBytes = memory.ToArray();
        if (!TryGetPanoramaImage(imageBytes, out var width, out var height, out var extension))
            return BadRequest(new { error = "Upload a valid JPEG or PNG panorama image." });
        if ((long)width != (long)height * 2)
            return BadRequest(new { error = $"Panorama images must have an exact 2:1 aspect ratio; received {width}×{height}." });

        var venue = spaces.GetSpaceById(id);
        var category = venue.S("category") == "Co-Working" ? "coworking" : "banquet-hall";
        var areaSlug = string.Concat(areaName.Trim().ToLowerInvariant().Select(character =>
            char.IsAsciiLetterOrDigit(character) ? character : '-')).Trim('-');
        var filename = $"{areaSlug}-{Guid.NewGuid():N}{extension}";
        var webRoot = environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot");
        var directory = Path.Combine(webRoot, "uploads", "virtual-tours", category, id);
        Directory.CreateDirectory(directory);
        var filePath = Path.Combine(directory, filename);
        var relativePath = $"/uploads/virtual-tours/{category}/{id}/{filename}";

        try
        {
            await System.IO.File.WriteAllBytesAsync(filePath, imageBytes, cancellationToken);
            var oldPath = spaces.SaveVirtualTourArea(currentUser, id, areaName, relativePath);
            var updatedSpace = spaces.GetSpaceById(id);
            SchedulePanoramaDelete(oldPath);
            return Ok(updatedSpace);
        }
        catch
        {
            try
            {
                if (System.IO.File.Exists(filePath)) System.IO.File.Delete(filePath);
            }
            catch (Exception cleanupError)
            {
                logger.LogError(cleanupError, "Unable to clean up failed virtual tour upload {ImagePath}", filePath);
            }
            throw;
        }
    }

    [HttpDelete("{id}/virtual-tour/{areaName}")]
    public IActionResult DeleteVirtualTour(string id, string areaName)
    {
        var currentUser = RequireUser();
        var oldPath = spaces.RemoveVirtualTourArea(currentUser, id, areaName);
        var updatedSpace = spaces.GetSpaceById(id);
        SchedulePanoramaDelete(oldPath);
        return Ok(updatedSpace);
    }

    [HttpGet("{id}/zones")]
    [HttpGet("{id}/floor-layout")]
    public IActionResult GetZones(string id, [FromQuery] string? date) => Ok(spaces.GetSpaceZones(id, date));

    [HttpPost]
    public IActionResult Create([FromBody] JsonObject body) =>
        StatusCode(201, spaces.SaveSpace(RequireUser(), null, body, false));

    [HttpPut("{id}")]
    public IActionResult Update(string id, [FromBody] JsonObject body) =>
        Ok(spaces.SaveSpace(RequireUser(), id, body, true));

    [HttpGet("{id}/reviews")]
    public IActionResult GetReviews(string id) => Ok(spaces.GetReviews(id));

    [HttpPost("{id}/reviews")]
    public IActionResult AddReview(string id, [FromBody] CreateReviewRequest request) =>
        StatusCode(201, spaces.AddReview(RequireUser(), id, request));

    void SchedulePanoramaDelete(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath)
            || !relativePath.StartsWith("/uploads/virtual-tours/", StringComparison.Ordinal))
            return;

        var webRoot = environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot");
        var uploadRoot = Path.GetFullPath(Path.Combine(webRoot, "uploads", "virtual-tours")) + Path.DirectorySeparatorChar;
        var filePath = Path.GetFullPath(Path.Combine(webRoot, relativePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar)));
        if (!filePath.StartsWith(uploadRoot, StringComparison.OrdinalIgnoreCase)) return;

        HttpContext.Response.OnCompleted(() =>
        {
            try
            {
                if (System.IO.File.Exists(filePath)) System.IO.File.Delete(filePath);
            }
            catch (Exception error)
            {
                logger.LogError(error, "Unable to remove replaced virtual tour image {ImagePath}", relativePath);
            }
            return Task.CompletedTask;
        });
    }

    static bool TryGetPanoramaImage(byte[] bytes, out int width, out int height, out string extension)
    {
        width = 0;
        height = 0;
        extension = "";

        ReadOnlySpan<byte> data = bytes;
        ReadOnlySpan<byte> pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
        if (data.Length >= 24 && data[..8].SequenceEqual(pngSignature)
            && data[12..16].SequenceEqual("IHDR"u8))
        {
            var pngWidth = BinaryPrimitives.ReadUInt32BigEndian(data[16..20]);
            var pngHeight = BinaryPrimitives.ReadUInt32BigEndian(data[20..24]);
            if (pngWidth is > 0 and <= int.MaxValue && pngHeight is > 0 and <= int.MaxValue)
            {
                width = (int)pngWidth;
                height = (int)pngHeight;
                extension = ".png";
                return true;
            }
            return false;
        }

        if (data.Length < 4 || data[0] != 0xff || data[1] != 0xd8) return false;
        var offset = 2;
        while (offset + 3 < data.Length)
        {
            if (data[offset++] != 0xff) continue;
            while (offset < data.Length && data[offset] == 0xff) offset++;
            if (offset >= data.Length) return false;
            var marker = data[offset++];
            if (marker is 0xd8 or 0x01 or >= 0xd0 and <= 0xd7) continue;
            if (marker is 0xd9 or 0xda || offset + 2 > data.Length) return false;

            var segmentLength = BinaryPrimitives.ReadUInt16BigEndian(data[offset..(offset + 2)]);
            if (segmentLength < 2 || offset + segmentLength > data.Length) return false;
            if (marker is 0xc0 or 0xc1 or 0xc2 or 0xc3 or 0xc5 or 0xc6 or 0xc7 or 0xc9 or 0xca or 0xcb or 0xcd or 0xce or 0xcf)
            {
                if (segmentLength < 7) return false;
                height = BinaryPrimitives.ReadUInt16BigEndian(data[(offset + 3)..(offset + 5)]);
                width = BinaryPrimitives.ReadUInt16BigEndian(data[(offset + 5)..(offset + 7)]);
                extension = ".jpg";
                return width > 0 && height > 0;
            }
            offset += segmentLength;
        }

        return false;
    }
}
