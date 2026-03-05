using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using MarcaPlastikAPI.Data;
using MarcaPlastikAPI.Models;
using MarcaPlastikAPI.Helpers;

namespace MarcaPlastikAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class OrdersController : ControllerBase
    {
        private readonly AppDbContext _context;

        public OrdersController(AppDbContext context)
        {
            _context = context;
        }

        // Sipariş oluştur — giriş yapmış VEYA misafir kullanıcı
        [HttpPost]
        public async Task<IActionResult> CreateOrder([FromBody] OrderRequest request)
        {
            try
            {
                // 1. Stok kontrolü — önce tüm ürünleri kontrol et
                foreach (var item in request.Items)
                {
                    var product = await _context.Products.FindAsync(item.ProductID);
                    if (product == null)
                        return BadRequest(new { ResultStatus = -1, ResultMessageContent = $"Ürün bulunamadı (ID: {item.ProductID})" });

                    if (product.StockQuantity < item.Quantity)
                        return BadRequest(new { ResultStatus = -1, ResultMessageContent = $"'{product.Title}' için yeterli stok yok. Mevcut: {product.StockQuantity}" });
                }

                // 2. Giriş yapmış kullanıcı ise UserID'yi al
                int? userId = null;
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
                if (userIdClaim != null)
                    userId = int.Parse(userIdClaim.Value);

                // 3. Siparişi oluştur
                var newOrder = new Order
                {
                    UserID = userId,
                    TotalAmount = request.TotalAmount,
                    OrderDate = DateTime.Now
                };

                _context.Orders.Add(newOrder);
                await _context.SaveChangesAsync();

                // 4. Sipariş kalemlerini ekle ve stokları azalt
                foreach (var item in request.Items)
                {
                    var orderItem = new OrderItem
                    {
                        OrderID = newOrder.OrderID,
                        ProductID = item.ProductID,
                        Quantity = item.Quantity,
                        UnitPrice = item.UnitPrice
                    };
                    _context.OrderItems.Add(orderItem);

                    // Stok azalt
                    var product = await _context.Products.FindAsync(item.ProductID);
                    product.StockQuantity -= item.Quantity;
                }

                await _context.SaveChangesAsync();

                return Ok(new {
                    ResultStatus = 1,
                    ResultMessageTitle = "Başarılı",
                    ResultMessageContent = "Siparişiniz alındı. Sipariş No: " + Operations.GetOrderNumber(),
                    OrderID = newOrder.OrderID
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { ResultStatus = -1, ResultMessageContent = "Sipariş oluşturulamadı: " + ex.Message });
            }
        }

        // Kullanıcının kendi siparişlerini görme — JWT zorunlu
        [HttpGet("my")]
        [Authorize]
        public async Task<IActionResult> GetMyOrders()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (userIdClaim == null)
                return Unauthorized();

            int userId = int.Parse(userIdClaim.Value);

            var orders = await _context.Orders
                .Where(o => o.UserID == userId)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();

            return Ok(orders);
        }
    }

    public class OrderRequest
    {
        public decimal TotalAmount { get; set; }
        public List<OrderItemRequest> Items { get; set; }
    }

    public class OrderItemRequest
    {
        public int ProductID { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
    }
}