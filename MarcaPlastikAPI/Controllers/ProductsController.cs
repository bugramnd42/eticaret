using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using MarcaPlastikAPI.Data;
using MarcaPlastikAPI.Models;

namespace MarcaPlastikAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProductsController(AppDbContext context)
        {
            _context = context;
        }

        // Herkese açık — sadece aktif ürünleri listele
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Product>>> GetProducts()
        {
            return await _context.Products
                .Where(p => p.IsActive)
                .ToListAsync();
        }

        // Herkese açık — tek ürün detayı
        [HttpGet("{id}")]
        public async Task<ActionResult<Product>> GetProduct(int id)
        {
            var product = await _context.Products
                .FirstOrDefaultAsync(p => p.ProductID == id && p.IsActive);

            if (product == null)
                return NotFound(new { ResultStatus = -1, ResultMessageContent = "Ürün bulunamadı." });

            return product;
        }

        // Sadece admin ekleyebilir
        [HttpPost]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> AddProduct([FromBody] Product product)
        {
            _context.Products.Add(product);
            await _context.SaveChangesAsync();
            return Ok(new { ResultStatus = 1, ResultMessageContent = "Ürün eklendi.", ProductID = product.ProductID });
        }

        // Sadece admin güncelleyebilir
        [HttpPut("{id}")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> UpdateProduct(int id, [FromBody] Product updated)
        {
            var product = await _context.Products.FindAsync(id);
            if (product == null)
                return NotFound();

            product.Title = updated.Title;
            product.Description = updated.Description;
            product.Price = updated.Price;
            product.Category = updated.Category;
            product.StockQuantity = updated.StockQuantity;
            product.ImageURL = updated.ImageURL;
            product.IsActive = updated.IsActive;

            await _context.SaveChangesAsync();
            return Ok(new { ResultStatus = 1, ResultMessageContent = "Ürün güncellendi." });
        }

        // Sadece admin silebilir (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            var product = await _context.Products.FindAsync(id);
            if (product == null)
                return NotFound();

            product.IsActive = false; // Gerçekten silmiyoruz, pasife alıyoruz
            await _context.SaveChangesAsync();
            return Ok(new { ResultStatus = 1, ResultMessageContent = "Ürün kaldırıldı." });
        }
    }
}