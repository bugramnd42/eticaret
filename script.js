// ==========================================
// 0. SABİTLER VE KULLANICI DURUMU
// ==========================================
const API_BASE_URL = "https://localhost:7101/api";

function getToken() {
    return localStorage.getItem("marcaToken");
}

function getAuthHeaders() {
    const token = getToken();
    return token
        ? { "Content-Type": "application/json", "Authorization": "Bearer " + token }
        : { "Content-Type": "application/json" };
}

const aktifKullanici = localStorage.getItem("marcaKullanici");
const aktifRole = localStorage.getItem("marcaRole");

// ==========================================
// 1. NAVBAR KULLANICI DURUMU
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    const userBtn = document.getElementById("userBtn");
    if (userBtn) {
        if (aktifKullanici) {
            userBtn.innerHTML = `👤 ${aktifKullanici}`;
            userBtn.href = "profil.html";
        } else {
            userBtn.innerHTML = "👤 Giriş Yap";
            userBtn.href = "giris.html";
        }
    }
});

// ==========================================
// 2. SEPET SİSTEMİ
// ==========================================
let sepetListesi = JSON.parse(localStorage.getItem("marcaSepet")) || [];

function sepetArayuzunuGuncelle() {
    const cartCount = document.getElementById("cartCount");
    const cartItems = document.getElementById("cartItems");
    const cartTotal = document.getElementById("cartTotal");

    const toplamAdet = sepetListesi.reduce((t, u) => t + u.miktar, 0);
    if (cartCount) cartCount.innerText = toplamAdet;

    if (cartItems) {
        if (sepetListesi.length === 0) {
            cartItems.innerHTML = "<p style='text-align:center; color:#718096; padding:20px;'>Sepetiniz boş.</p>";
        } else {
            cartItems.innerHTML = sepetListesi.map((u, i) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #e2e8f0;">
                    <div>
                        <div style="font-weight:600; font-size:0.9em;">${u.ad}</div>
                        <div style="color:#718096; font-size:0.85em;">${u.fiyat} TL x ${u.miktar}</div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <button onclick="sepetMiktarDegistir(${i}, -1)" style="width:24px; height:24px; border:1px solid #e2e8f0; border-radius:4px; cursor:pointer; background:white;">-</button>
                        <span>${u.miktar}</span>
                        <button onclick="sepetMiktarDegistir(${i}, 1)" style="width:24px; height:24px; border:1px solid #e2e8f0; border-radius:4px; cursor:pointer; background:white;">+</button>
                        <button onclick="sepettenSil(${i})" style="color:red; border:none; background:none; cursor:pointer; font-size:1.2em;">×</button>
                    </div>
                </div>
            `).join("");
        }
    }

    const toplam = sepetListesi.reduce((t, u) => t + u.fiyat * u.miktar, 0);
    if (cartTotal) cartTotal.innerText = toplam.toFixed(2) + " TL";

    // Sepeti localStorage'a kaydet
    localStorage.setItem("marcaSepet", JSON.stringify(sepetListesi));
}

function sepetMiktarDegistir(index, miktar) {
    sepetListesi[index].miktar += miktar;
    if (sepetListesi[index].miktar <= 0) sepetListesi.splice(index, 1);
    sepetArayuzunuGuncelle();
}

function sepettenSil(index) {
    sepetListesi.splice(index, 1);
    sepetArayuzunuGuncelle();
}

// Sepete ekleme — event delegation
document.body.addEventListener("click", function (event) {
    const buton = event.target;

    if (buton.classList.contains("btn-add") || 
        (buton.classList.contains("btn-primary") && buton.closest(".discount-area")) ||
        buton.classList.contains("btn-large")) {

        if (buton.id === "btnSiparisiOnayla" || buton.classList.contains("slider-btn") || buton.id === "btnBulten") return;

        event.preventDefault();

        const urunKarti = buton.closest(".product-card, .discount-area, .product-info");
        if (!urunKarti) return;

        let urunAdi = "";
        let urunFiyatiMetin = "";
        let urunId = parseInt(buton.getAttribute("data-id")) || 0;

        if (urunKarti.classList.contains("product-card") || urunKarti.classList.contains("discount-area")) {
            urunAdi = urunKarti.querySelector(".product-title, h3")?.innerText || "";
            urunFiyatiMetin = urunKarti.querySelector(".price, .discount-price .price")?.innerText || "0";
        } else if (urunKarti.classList.contains("product-info")) {
            urunAdi = urunKarti.querySelector("h1")?.innerText || "";
            urunFiyatiMetin = urunKarti.querySelector(".detail-price")?.innerText || "0";
        }

        const urunFiyati = parseFloat(urunFiyatiMetin.replace(" TL", "").replace(",", "."));

        let mevcutUrun = sepetListesi.find(u => u.ad === urunAdi);
        if (mevcutUrun) {
            mevcutUrun.miktar += 1;
        } else {
            sepetListesi.push({ id: urunId, ad: urunAdi, fiyat: urunFiyati, miktar: 1 });
        }

        sepetArayuzunuGuncelle();
        if (typeof showToast === "function") showToast(urunAdi + " sepete eklendi!");
    }
});

document.addEventListener("DOMContentLoaded", sepetArayuzunuGuncelle);

// ==========================================
// 3. TOAST BİLDİRİM SİSTEMİ
// ==========================================
function showToast(mesaj, tip = 'success') {
    let toastBox = document.getElementById("toastBox");
    if (!toastBox) {
        toastBox = document.createElement("div");
        toastBox.id = "toastBox";
        toastBox.style.cssText = "position:fixed; bottom:20px; right:20px; z-index:9999;";
        document.body.appendChild(toastBox);
    }

    let toast = document.createElement("div");
    toast.classList.add("toast");
    if (tip === 'error') toast.classList.add("error");
    toast.innerHTML = (tip === 'error' ? '⚠️' : '✅') + ' ' + mesaj;
    toastBox.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ==========================================
// 4. KATEGORİ VE ARAMA FİLTRELEME
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("searchInput");
    const filterButtons = document.querySelectorAll(".filter-btn");
    const productCards = document.querySelectorAll("#katalogGrid .product-card");

    if (searchInput) {
        searchInput.addEventListener("keyup", function (e) {
            const arananKelime = e.target.value.toLowerCase().trim();
            productCards.forEach(card => {
                const urunAdi = card.querySelector(".product-title")?.innerText.toLowerCase() || "";
                card.style.display = urunAdi.includes(arananKelime) ? "block" : "none";
            });
            filterButtons.forEach(btn => btn.classList.remove("active"));
            document.querySelector('.filter-btn[data-filter="all"]')?.classList.add("active");
        });
    }

    filterButtons.forEach(button => {
        button.addEventListener("click", function () {
            filterButtons.forEach(btn => btn.classList.remove("active"));
            this.classList.add("active");
            const secilenKategori = this.getAttribute("data-filter");
            if (searchInput) searchInput.value = "";
            productCards.forEach(card => {
                const urunKategorisi = card.getAttribute("data-category");
                card.style.display = (secilenKategori === "all" || secilenKategori === urunKategorisi) ? "block" : "none";
            });
        });
    });
});

// ==========================================
// 5. SLIDER
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    const sliderWrapper = document.getElementById("mainSliderWrapper");
    if (sliderWrapper) {
        const slides = sliderWrapper.querySelectorAll(".slide");
        let currentSlide = 0;

        function gosterSlide(index) {
            slides.forEach(slide => slide.classList.remove("active"));
            if (index >= slides.length) currentSlide = 0;
            if (index < 0) currentSlide = slides.length - 1;
            slides[currentSlide].classList.add("active");
        }

        document.getElementById("btnSlidePrev")?.addEventListener("click", () => { currentSlide--; gosterSlide(currentSlide); });
        document.getElementById("btnSlideNext")?.addEventListener("click", () => { currentSlide++; gosterSlide(currentSlide); });
        setInterval(() => { currentSlide++; gosterSlide(currentSlide); }, 5000);
    }
});

// ==========================================
// 6. FAVORİLER
// ==========================================
let favoriListesi = JSON.parse(localStorage.getItem("marcaFavoriler")) || [];

function favorileriGuncelle() {
    const favSayaci = document.getElementById("favCount");
    if (favSayaci) favSayaci.innerText = favoriListesi.length;

    document.querySelectorAll(".btn-fav").forEach(buton => {
        let urunKarti = buton.closest(".product-card, .discount-area");
        if (urunKarti) {
            let urunAdi = urunKarti.querySelector(".product-title, h3")?.innerText || "";
            buton.classList.toggle("active", favoriListesi.includes(urunAdi));
        }
    });
}

document.addEventListener("click", function (e) {
    if (e.target.classList.contains("btn-fav")) {
        if (!localStorage.getItem("marcaToken")) {
            showToast("Favorilere eklemek için önce giriş yapmalısınız!", "error");
            setTimeout(() => window.location.href = "giris.html", 2000);
            return;
        }
        let urunKarti = e.target.closest(".product-card, .discount-area");
        let urunAdi = urunKarti?.querySelector(".product-title, h3")?.innerText || "";
        let index = favoriListesi.indexOf(urunAdi);
        if (index === -1) {
            favoriListesi.push(urunAdi);
            showToast(urunAdi + " favorilere eklendi!");
        } else {
            favoriListesi.splice(index, 1);
            showToast("Ürün favorilerden çıkarıldı.", "error");
        }
        localStorage.setItem("marcaFavoriler", JSON.stringify(favoriListesi));
        favorileriGuncelle();
    }
});

document.addEventListener("DOMContentLoaded", favorileriGuncelle);

// ==========================================
// 7. GLOBAL ARAMA YÖNLENDİRME
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    const globalSearchInput = document.getElementById("globalSearchInput");
    const btnGlobalSearch = document.getElementById("btnGlobalSearch");

    function aramaYap() {
        if (globalSearchInput?.value.trim()) {
            window.location.href = "kategoriler.html?ara=" + encodeURIComponent(globalSearchInput.value.trim());
        }
    }

    btnGlobalSearch?.addEventListener("click", aramaYap);
    globalSearchInput?.addEventListener("keypress", e => { if (e.key === "Enter") aramaYap(); });
});

// ==========================================
// 8. E-BÜLTEN VE YUKARI ÇIK
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    const scrollTopBtn = document.getElementById("scrollTopBtn");
    if (scrollTopBtn) {
        window.addEventListener("scroll", () => {
            scrollTopBtn.style.display = window.scrollY > 300 ? "flex" : "none";
        });
        scrollTopBtn.addEventListener("click", e => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    const bultenBtn = document.getElementById("btnBulten");
    if (bultenBtn) {
        bultenBtn.addEventListener("click", e => {
            e.preventDefault();
            const email = document.getElementById("bultenEmail")?.value || "";
            if (email.includes("@") && email.includes(".")) {
                showToast("Bültene başarıyla abone oldunuz! 🎉");
                document.getElementById("bultenEmail").value = "";
            } else {
                showToast("Lütfen geçerli bir e-posta giriniz.", "error");
            }
        });
    }
});

// ==========================================
// 9. PROFİL SAYFASI
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    if (!window.location.pathname.includes("profil.html")) return;

    const profilIsim = document.getElementById("profilIsim");
    if (profilIsim) profilIsim.innerText = aktifKullanici || "Misafir Kullanıcı";

    // Giriş yapılmamışsa yönlendir
    if (!getToken()) {
        window.location.href = "giris.html";
        return;
    }

    // Çıkış yap
    document.getElementById("btnGercekCikis")?.addEventListener("click", e => {
        e.preventDefault();
        localStorage.removeItem("marcaToken");
        localStorage.removeItem("marcaKullanici");
        localStorage.removeItem("marcaKullaniciId");
        localStorage.removeItem("marcaRole");
        localStorage.removeItem("marcaSepet");
        window.location.href = "index.html";
    });

    // Favorileri listele
    const favoriAlani = document.getElementById("profilFavoriler");
    if (favoriAlani) {
        if (!favoriListesi || favoriListesi.length === 0) {
            favoriAlani.innerHTML = "<p style='color:#718096;'>Henüz favori ürününüz yok.</p>";
        } else {
            favoriListesi.forEach(urunAdi => {
                favoriAlani.innerHTML += `
                    <div class="product-card" style="width:31%; margin-bottom:20px;">
                        <button class="btn-fav active" style="position:relative; float:right;">♥</button>
                        <div class="product-image-wrapper" style="height:150px; clear:both;">
                            <img src="https://images.unsplash.com/photo-1590212151175-e58edd96185b?auto=format&fit=crop&q=80&w=300"
                                style="width:100%; height:100%; object-fit:cover; border-radius:4px;">
                        </div>
                        <h3 class="product-title" style="font-size:1.1em;">${urunAdi}</h3>
                        <a href="kategoriler.html" class="btn-add" style="display:block; text-decoration:none; margin-top:10px;">Kataloğa Git</a>
                    </div>`;
            });
        }
    }

    // Siparişleri API'den çek
    siparisleriGetir();
});

async function siparisleriGetir() {
    const siparisAlani = document.getElementById("profilSiparisler");
    if (!siparisAlani) return;

    try {
        const response = await fetch(`${API_BASE_URL}/Orders/my`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            siparisAlani.innerHTML = "<p style='color:#718096;'>Siparişler yüklenemedi.</p>";
            return;
        }

        const siparisler = await response.json();

        if (siparisler.length === 0) {
            siparisAlani.innerHTML = "<p style='color:#718096;'>Henüz siparişiniz bulunmuyor.</p>";
        } else {
            siparisAlani.innerHTML = siparisler.map(s => `
                <div style="padding:15px; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:10px;">
                    <div style="display:flex; justify-content:space-between;">
                        <span style="font-weight:600;">Sipariş #${s.orderID}</span>
                        <span style="color:#16a34a; font-weight:600;">${s.totalAmount} TL</span>
                    </div>
                    <div style="color:#718096; font-size:0.85em; margin-top:5px;">
                        ${new Date(s.orderDate).toLocaleDateString('tr-TR')}
                    </div>
                </div>
            `).join("");
        }
    } catch (err) {
        siparisAlani.innerHTML = "<p style='color:#718096;'>Siparişler yüklenemedi.</p>";
    }
}

// ==========================================
// 10. DİNAMİK ÜRÜN ÇEKME
// ==========================================
async function urunleriGetir() {
    try {
        const response = await fetch(`${API_BASE_URL}/Products`);
        if (!response.ok) throw new Error("API'den veri çekilemedi.");

        const products = await response.json();

        const homeGrid = document.getElementById("homeProductGrid");
        const katalogGrid = document.getElementById("katalogGrid");

        if (homeGrid) urunleriEkranaBas(products.slice(0, 6), homeGrid);
        if (katalogGrid) urunleriEkranaBas(products, katalogGrid);

    } catch (error) {
        console.error("Ürün yükleme hatası:", error);
    }
}

function urunleriEkranaBas(urunler, container) {
    if (!container) return;
    container.innerHTML = "";

    if (urunler.length === 0) {
        container.innerHTML = "<p style='text-align:center; color:#718096; padding:40px;'>Henüz ürün bulunmuyor.</p>";
        return;
    }

    urunler.forEach(urun => {
        const imgUrl = urun.imageURL || "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&q=80&w=400";
        const category = urun.category ? urun.category.toLowerCase() : "genel";

        container.innerHTML += `
            <div class="product-card" data-category="${category}">
                <button class="btn-fav">♥</button>
                <div class="product-image-wrapper">
                    <img src="${imgUrl}" class="img-primary" alt="${urun.title}">
                </div>
                <h3 class="product-title">${urun.title}</h3>
                <div class="price">${urun.price} TL</div>
                <button class="btn-add" data-id="${urun.productID}">Sepete Ekle</button>
            </div>`;
    });

    favorileriGuncelle();
}

document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("homeProductGrid") || document.getElementById("katalogGrid")) {
        urunleriGetir();
    }
});

// ==========================================
// 11. GÖRSEL GALERİ
// ==========================================
function changeImage(element) {
    const mainImage = document.getElementById("mainImage");
    if (mainImage) mainImage.src = element.src;
    document.querySelectorAll(".thumb").forEach(img => img.classList.remove("active"));
    element.classList.add("active");
}