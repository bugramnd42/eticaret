using System.Text.RegularExpressions;

namespace MarcaPlastikAPI.Helpers
{
    public static class Extensions
    {
        public static string ToSeoUrl(this string s)
        {
            if (string.IsNullOrEmpty(s)) return "";
            s = s.ToLower();
            s = s.Replace("ş", "s").Replace("ğ", "g").Replace("ı", "i")
                 .Replace("ç", "c").Replace("ö", "o").Replace("ü", "u");
            s = s.Replace("'", "").Replace("\"", "");
            Regex r = new Regex("[^a-zA-Z0-9_-]");
            s = r.Replace(s, "-");
            while (s.IndexOf("--") > -1)
                s = s.Replace("--", "-");
            return s.Trim('-');
        }

        public static string ToMoneyFormat(this decimal str)
        {
            string value = String.Format("{0:0.00}", str);
            if (value.StartsWith(",")) value = "0" + value;
            return value;
        }
    }
}