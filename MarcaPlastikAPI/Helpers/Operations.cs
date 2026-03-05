namespace MarcaPlastikAPI.Helpers
{
    public class Operations
    {
        // Guid tabanlı benzersiz sipariş numarası - çakışma riski sıfır
        public static string GetOrderNumber()
        {
            return Guid.NewGuid().ToString("N").Substring(0, 12).ToUpper();
        }

        public static string GetRandomPassword()
        {
            var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@$?_-";
            var random = new Random();
            return new string(
                Enumerable.Repeat(chars, 8)
                          .Select(s => s[random.Next(s.Length)])
                          .ToArray());
        }
    }
}