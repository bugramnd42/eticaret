using Microsoft.AspNetCore.Mvc;
using Iyzipay;
using Iyzipay.Model;
using Iyzipay.Request;
using MarcaPlastikAPI.Data;
using System.Security.Claims;

namespace MarcaPlastikAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PaymentController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _config;

        public PaymentController(AppDbContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        [HttpPost("pay")]
        public async Task<IActionResult> Pay([FromBody] PaymentRequest request)
        {
            try
            {
                // İyzico bağlantı ayarları — appsettings.json'dan okunuyor
                Options options = new Options();
                options.ApiKey = _config["Iyzico:ApiKey"];
                options.SecretKey = _config["Iyzico:SecretKey"];
                options.BaseUrl = _config["Iyzico:BaseUrl"];

                // Ödeme isteği oluştur
                CreatePaymentRequest paymentRequest = new CreatePaymentRequest();
                paymentRequest.Locale = Locale.TR.ToString();
                paymentRequest.ConversationId = Guid.NewGuid().ToString("N").Substring(0, 12);
                paymentRequest.Price = request.TotalAmount.ToString("F2").Replace(",", ".");
                paymentRequest.PaidPrice = request.TotalAmount.ToString("F2").Replace(",", ".");
                paymentRequest.Currency = Currency.TRY.ToString();
                paymentRequest.Installment = 1;
                paymentRequest.BasketId = "B" + DateTime.Now.Ticks;
                paymentRequest.PaymentChannel = PaymentChannel.WEB.ToString();
                paymentRequest.PaymentGroup = PaymentGroup.PRODUCT.ToString();

                // Kart bilgileri
                PaymentCard paymentCard = new PaymentCard();
                paymentCard.CardHolderName = request.CardHolderName;
                paymentCard.CardNumber = request.CardNumber;
                paymentCard.ExpireMonth = request.ExpireMonth;
                paymentCard.ExpireYear = request.ExpireYear;
                paymentCard.Cvc = request.Cvc;
                paymentCard.RegisterCard = 0;
                paymentRequest.PaymentCard = paymentCard;

                // Alıcı bilgileri
                Buyer buyer = new Buyer();
                buyer.Id = "B" + (User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
                buyer.Name = request.BuyerName;
                buyer.Surname = request.BuyerSurname;
                buyer.GsmNumber = request.BuyerPhone;
                buyer.Email = request.BuyerEmail;
                buyer.IdentityNumber = "11111111111"; // Gerçek projede kullanıcıdan alınmalı
                buyer.LastLoginDate = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss");
                buyer.RegistrationDate = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss");
                buyer.RegistrationAddress = request.Address;
                buyer.Ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "85.34.78.112";
                buyer.City = request.City;
                buyer.Country = "Turkey";
                paymentRequest.Buyer = buyer;

                // Teslimat adresi
                Address shippingAddress = new Address();
                shippingAddress.ContactName = request.BuyerName + " " + request.BuyerSurname;
                shippingAddress.City = request.City;
                shippingAddress.Country = "Turkey";
                shippingAddress.Description = request.Address;
                paymentRequest.ShippingAddress = shippingAddress;

                // Fatura adresi
                Address billingAddress = new Address();
                billingAddress.ContactName = request.BuyerName + " " + request.BuyerSurname;
                billingAddress.City = request.City;
                billingAddress.Country = "Turkey";
                billingAddress.Description = request.Address;
                paymentRequest.BillingAddress = billingAddress;

                // Sepet kalemleri
                List<BasketItem> basketItems = new List<BasketItem>();
                foreach (var item in request.Items)
                {
                    BasketItem basketItem = new BasketItem();
                    basketItem.Id = "P" + item.ProductID;
                    basketItem.Name = item.ProductName;
                    basketItem.Category1 = item.Category;
                    basketItem.ItemType = BasketItemType.PHYSICAL.ToString();
                    basketItem.Price = (item.UnitPrice * item.Quantity).ToString("F2").Replace(",", ".");
                    basketItems.Add(basketItem);
                }
                paymentRequest.BasketItems = basketItems;

                // Ödemeyi gönder
                Payment payment = await Task.Run(() => Payment.Create(paymentRequest, options));

                if (payment.Status == "success")
                {
                    return Ok(new
                    {
                        ResultStatus = 1,
                        ResultMessageContent = "Ödeme başarılı!",
                        PaymentId = payment.PaymentId
                    });
                }
                else
                {
                    return BadRequest(new
                    {
                        ResultStatus = -1,
                        ResultMessageContent = "Ödeme başarısız: " + payment.ErrorMessage
                    });
                }
            }
            catch (Exception ex)
            {
                return BadRequest(new
                {
                    ResultStatus = -1,
                    ResultMessageContent = "Ödeme işlemi sırasında hata oluştu: " + ex.Message
                });
            }
        }
    }

    // Ödeme isteği DTO
    public class PaymentRequest
    {
        public decimal TotalAmount { get; set; }
        public string CardHolderName { get; set; }
        public string CardNumber { get; set; }
        public string ExpireMonth { get; set; }
        public string ExpireYear { get; set; }
        public string Cvc { get; set; }
        public string BuyerName { get; set; }
        public string BuyerSurname { get; set; }
        public string BuyerEmail { get; set; }
        public string BuyerPhone { get; set; }
        public string Address { get; set; }
        public string City { get; set; }
        public List<PaymentItem> Items { get; set; }
    }

    public class PaymentItem
    {
        public int ProductID { get; set; }
        public string ProductName { get; set; }
        public string Category { get; set; }
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
    }
}
