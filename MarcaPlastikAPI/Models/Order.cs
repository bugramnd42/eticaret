namespace MarcaPlastikAPI.Models
{
    public class Order
    {
        public int OrderID { get; set; }
        public int? UserID { get; set; } // Şimdilik misafir alışverişine izin vermek için null (?) olabilir yaptık
        public decimal TotalAmount { get; set; }
        public DateTime OrderDate { get; set; } = DateTime.Now;
    }
}