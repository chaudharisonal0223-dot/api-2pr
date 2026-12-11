// ===== API (TheMealDB – free, no key) =====
const API = "https://www.themealdb.com/api/json/v1/1/";

// ===== Offline backup data =====
const offlineMeals = [
  { idMeal: "1", strMeal: "Paneer Butter Masala", strCategory: "Vegetarian", emoji: "🍛" },
  { idMeal: "2", strMeal: "Veg Biryani", strCategory: "Vegetarian", emoji: "🍚" },
  { idMeal: "3", strMeal: "Masala Dosa", strCategory: "Vegetarian", emoji: "🥞" },
  { idMeal: "4", strMeal: "Chicken Curry", strCategory: "Chicken", emoji: "🍗" },
  { idMeal: "5", strMeal: "Chicken Biryani", strCategory: "Chicken", emoji: "🍛" },
  { idMeal: "6", strMeal: "Margherita Pizza", strCategory: "Pasta", emoji: "🍕" },
  { idMeal: "7", strMeal: "White Sauce Pasta", strCategory: "Pasta", emoji: "🍝" },
  { idMeal: "8", strMeal: "Gulab Jamun", strCategory: "Dessert", emoji: "🍮" },
  { idMeal: "9", strMeal: "Chocolate Cake", strCategory: "Dessert", emoji: "🍰" }
];

const $ = id => document.getElementById(id);
let meals = [];                                              // abhi dikh rahi dishes
let checkoutItems = [];

function setOffline(off) {
  $("status").textContent = off ? "Offline" : "Online";
  $("status").classList.toggle("off", off);
}

// fetch + then + catch ka common function
function getData(url) {
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error("Server error " + res.status);
    return res.json();
  });
}

// API me price/rating nahi hota, isliye id se demo values
function addInfo(m) {
  const n = Number(m.idMeal);
  m.price = (n % 200) + 99;
  m.mrp = m.price + 40 + (n % 60);
  m.rating = Math.min(5, 3.6 + (n % 15) / 10).toFixed(1);
  m.reviews = (n % 900) + 40;
  return m;
}

// ===== Categories =====
function loadCategories() {
  getData(API + "categories.php")
    .then(function (data) {
      setOffline(false);
      const cats = data.categories.map(c => c.strCategory).slice(0, 10);
      localStorage.setItem("cats", JSON.stringify(cats));
      showCategories(cats);
    })
    .catch(function () {
      setOffline(true);
      const saved = JSON.parse(localStorage.getItem("cats") || "null");
      showCategories(saved || [...new Set(offlineMeals.map(m => m.strCategory))]);
    });
}

function showCategories(cats) {
  $("categories").innerHTML = "";
  cats.forEach(function (cat, i) {
    const btn = document.createElement("button");
    btn.textContent = cat;
    btn.addEventListener("click", function () {
      document.querySelectorAll(".cats button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      loadMeals(cat);
    });
    $("categories").appendChild(btn);
    if (i === 0) btn.click();
  });
}

// ===== Meals =====
function loadMeals(cat) {
  $("message").textContent = "· load ho raha hai…";
  getData(API + "filter.php?c=" + encodeURIComponent(cat))
    .then(function (data) {
      setOffline(false);
      const list = (data.meals || []).slice(0, 16).map(addInfo);
      localStorage.setItem("meals_" + cat, JSON.stringify(list));
      showMeals(list, false);
    })
    .catch(function () {
      setOffline(true);
      const saved = JSON.parse(localStorage.getItem("meals_" + cat) || "null");
      showMeals(saved || offlineMeals.filter(m => m.strCategory === cat).map(addInfo), true);
    });
}

function searchMeals() {
  const q = $("searchInput").value.trim();
  if (!q) return;
  getData(API + "search.php?s=" + encodeURIComponent(q))
    .then(function (data) {
      setOffline(false);
      showMeals((data.meals || []).slice(0, 16).map(addInfo), false);
    })
    .catch(function () {
      setOffline(true);
      showMeals(offlineMeals.filter(m => m.strMeal.toLowerCase().includes(q.toLowerCase())).map(addInfo), true);
    });
}

function showMeals(list, offline) {
  meals = list;
  $("message").textContent = offline ? "· Offline – saved menu" : "";
  render();
}

// ===== Sort + filter + cards =====
function render() {
  const sort = $("sortBy").value, max = Number($("maxPrice").value);
  $("maxPriceLabel").textContent = max;
  const list = meals.filter(m => m.price <= max);
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
  $("resultCount").textContent = list.length + " dishes";
  $("menu").innerHTML = list.length ? "" : "<p>Koi dish nahi mili. Filter ya search badlo.</p>";

  list.forEach(function (m) {
    const off = Math.round((m.mrp - m.price) / m.mrp * 100);
    const stars = Math.round(m.rating);
    const card = document.createElement("div");
    card.className = "dish";
    card.innerHTML = `<div class="pic"></div><div class="info">
      <h4>${m.strMeal}</h4>
      <div class="stars" aria-label="Rating ${m.rating}">${"★".repeat(stars)}${"☆".repeat(5 - stars)} <small>${m.rating} (${m.reviews})</small></div>
      <div class="price-row"><b>₹${m.price}</b><s>₹${m.mrp}</s><span class="off">${off}% off</span></div>
      <p class="free">Free delivery · 30 min</p>
      <button class="add">Order karo</button></div>`;
    const pic = card.querySelector(".pic");
    if (m.strMealThumb) {
      const img = document.createElement("img");
      img.src = m.strMealThumb + "/preview";
      img.alt = m.strMeal;
      img.onerror = () => { pic.textContent = "🍽️"; };
      pic.appendChild(img);
    } else pic.textContent = m.emoji || "🍽️";
    card.querySelector(".add").addEventListener("click", () =>
      openCheckout([{ id: m.idMeal, name: m.strMeal, price: m.price, qty: 1 }]));
    $("menu").appendChild(card);
  });
}

// ===== Chhota message =====
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 1800);
}

// ===== Checkout (details form) =====
function openCheckout(items) {
  checkoutItems = items;
  $("checkoutList").innerHTML = items.map(i => `<li><span>${i.qty} × ${i.name}</span><b>₹${i.price * i.qty}</b></li>`).join("");
  $("checkoutTotal").textContent = items.reduce((s, i) => s + i.price * i.qty, 0);
  $("checkoutForm").reset();          // har baar khali form
  $("formError").textContent = "";
  $("checkout").hidden = false;
  $("custName").focus();
}

$("checkoutForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = $("custName").value.trim(), phone = $("custPhone").value.trim();
  const address = $("custAddress").value.trim(), pay = $("custPay").value;
  const err = $("formError");
  if (name.length < 3) { err.textContent = "Naam kam se kam 3 akshar ka likho."; return; }
  if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = "Sahi 10 digit mobile number likho."; return; }
  if (address.length < 10) { err.textContent = "Pura address likho (kam se kam 10 akshar)."; return; }
  if (!pay) { err.textContent = "Payment ka tarika chuno."; return; }

  // ===== Order information dikhao =====
  const total = $("checkoutTotal").textContent;
  const eta = new Date(Date.now() + 30 * 60000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  $("orderId").textContent = "Order ID: TE" + Date.now().toString().slice(-6);
  $("receiptList").innerHTML = $("checkoutList").innerHTML;
  $("receiptInfo").innerHTML = `
    <dt>Naam</dt><dd>${name}</dd>
    <dt>Mobile</dt><dd>${phone}</dd>
    <dt>Address</dt><dd>${address}</dd>
    <dt>Payment</dt><dd>${pay}</dd>
    <dt>Total</dt><dd><b>₹${total}</b></dd>
    <dt>Delivery</dt><dd>${eta} tak (30 min)</dd>`;
  $("receipt").hidden = false;
  $("orderMsg").textContent = `Shukriya ${name}! Aapka ₹${total} ka order raste mein hai.`;
  $("checkout").hidden = true;
  this.reset();                       // details hata do – next user ke liye
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ===== Events =====
$("closeReceipt").addEventListener("click", () => $("receipt").hidden = true);
$("cancelOrder").addEventListener("click", () => $("checkout").hidden = true);
$("sortBy").addEventListener("change", render);
$("maxPrice").addEventListener("input", render);
$("searchBtn").addEventListener("click", searchMeals);
$("searchInput").addEventListener("keydown", e => { if (e.key === "Enter") searchMeals(); });
$("toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
window.addEventListener("online", () => { setOffline(false); loadCategories(); });
window.addEventListener("offline", () => setOffline(true));

// Banner me deals badalte rahenge
const deals = ["Pehle order par 20% off", "Desserts ab ₹99 se shuru", "Raat 11 baje tak delivery"];
let d = 0;
setInterval(() => { d = (d + 1) % deals.length; $("dealText").textContent = deals[d]; }, 3500);

// ===== Start =====
localStorage.removeItem("customer");
localStorage.removeItem("cart"); // purana cart data bhi hata do
loadCategories();
