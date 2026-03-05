namespace MarcaPlastikAPI.Models
{
    public class Product
    {
        public int ProductID { get; set; }
        public string? Title { get; set; }
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public string? Category { get; set; }
        public int StockQuantity { get; set; }
        public string? ImageURL { get; set; }
        public bool IsActive { get; set; } = true;
    }
}