let cartCount = 0;
let wishlistCount = 0;
const cartItems = [];
const wishlistItems = new Set();
const SESSION_KEY = "vista_session_id";
let activeFilter = "all";
let lastOpenedProduct = null;

function getSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `guest_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function updateCartCount() {
  const cart = document.getElementById("cartCount");
  cart.textContent = cartCount;
}

function updateWishlistCount() {
  const wishlist = document.getElementById("wishlistCount");
  wishlist.textContent = wishlistCount;
}

function openDrawer(id) {
  document.getElementById(id).classList.add("open");
}

function closeDrawer(id) {
  document.getElementById(id).classList.remove("open");
}

function openModal() {
  document.getElementById("productModal").classList.add("open");
}

function closeModal() {
  document.getElementById("productModal").classList.remove("open");
}

function renderCart() {
  const list = document.getElementById("cartItems");
  const totalEl = document.getElementById("cartTotal");
  list.innerHTML = "";
  let total = 0;
  if (cartItems.length === 0) {
    list.innerHTML = `<div class="drawer-empty">Your cart is empty.</div>`;
  } else {
    cartItems.forEach((item, index) => {
      total += item.price;
      const row = document.createElement("div");
      row.className = "drawer-item";
      row.innerHTML = `
        <div>
          <strong>${item.name}</strong>
          <div class="muted">\u20B9${item.price}</div>
        </div>
        <button class="drawer-remove" data-remove-cart="${index}">Remove</button>
      `;
      list.appendChild(row);
    });
  }
  totalEl.textContent = `\u20B9${total}`;
}

function renderWishlist() {
  const list = document.getElementById("wishlistItems");
  list.innerHTML = "";
  if (wishlistItems.size === 0) {
    list.innerHTML = `<div class="muted">Your wishlist is empty.</div>`;
    return;
  }
  wishlistItems.forEach((name) => {
    const row = document.createElement("div");
    row.className = "drawer-item";
    row.innerHTML = `
      <div>
        <strong>${name}</strong>
        <div class="muted">Saved item</div>
      </div>
      <button class="icon-btn tiny" data-remove-wish="${name}">Remove</button>
    `;
    list.appendChild(row);
  });
}

function getProductFromCard(card) {
  return {
    name: card.dataset.name,
    price: Number(card.dataset.price || 0),
    category: card.dataset.category || "",
    tags: card.dataset.tags || "",
  };
}

function handleAddToCart(event) {
  if (!event.target.classList.contains("add-to-cart")) return;
  const card = event.target.closest("[data-product]");
  if (!card) return;
  const product = getProductFromCard(card);
  cartItems.push(product);
  cartCount += 1;
  updateCartCount();
  renderCart();
  event.target.textContent = "Added";
  setTimeout(() => {
    event.target.textContent = "Add";
  }, 1200);
}

function filterProducts(term) {
  const products = document.querySelectorAll("[data-product]");
  const query = term.toLowerCase();
  products.forEach((card) => {
    const name = card.dataset.name.toLowerCase();
    const tags = (card.dataset.tags || "").toLowerCase();
    const category = (card.dataset.category || "").toLowerCase();
    const matchesSearch = name.includes(query);
    const matchesFilter =
      activeFilter === "all" ||
      category.includes(activeFilter) ||
      tags.includes(activeFilter);
    card.style.display = matchesSearch && matchesFilter ? "flex" : "none";
  });
}

function toggleSupport(open) {
  const panel = document.getElementById("supportPanel");
  if (open) {
    panel.classList.add("open");
  } else {
    panel.classList.remove("open");
  }
}

function appendMessage(text) {
  const chat = document.getElementById("chat");
  const p = document.createElement("p");
  p.textContent = text;
  chat.appendChild(p);
  chat.scrollTop = chat.scrollHeight;
}

function appendTyping() {
  const chat = document.getElementById("chat");
  const p = document.createElement("p");
  p.className = "typing";
  p.textContent = "AI Support Service is typing...";
  chat.appendChild(p);
  chat.scrollTop = chat.scrollHeight;
}

function removeTyping() {
  const chat = document.getElementById("chat");
  const typing = chat.querySelector(".typing");
  if (typing) typing.remove();
}

function sendMessage() {
  const input = document.getElementById("msg");
  const message = input.value.trim();
  if (!message) return;

  appendMessage(`You: ${message}`);
  input.value = "";
  appendTyping();
  const delay = 500 + Math.floor(Math.random() * 800);

  fetch("http://127.0.0.1:5000/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, session_id: getSessionId() }),
  })
    .then((res) => res.json())
    .then((data) => {
      setTimeout(() => {
        removeTyping();
        appendMessage(`AI Support Service: ${data.reply}`);
      }, delay);
    })
    .catch(() => {
      setTimeout(() => {
        removeTyping();
        appendMessage("AI Support Service: I can't reach the server. Please ensure the backend is running and try again.");
      }, delay);
    });
}

document.addEventListener("DOMContentLoaded", () => {
  document.body.addEventListener("click", handleAddToCart);

  const searchInput = document.getElementById("searchInput");
  searchInput.addEventListener("input", (e) => filterProducts(e.target.value));

  document.getElementById("supportToggle").addEventListener("click", () => toggleSupport(true));
  document.getElementById("supportClose").addEventListener("click", () => toggleSupport(false));
  document.getElementById("sendBtn").addEventListener("click", sendMessage);
  document.getElementById("msg").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage();
  });

  document.getElementById("cartBtn").addEventListener("click", () => openDrawer("cartDrawer"));
  document.getElementById("wishlistBtn").addEventListener("click", () => {
    renderWishlist();
    openDrawer("wishlistDrawer");
  });

  document.getElementById("checkoutBtn").addEventListener("click", () => {
    appendMessage("AI Support Service: I can help with checkout or order tracking. Share your cart questions!");
    toggleSupport(true);
  });

  document.getElementById("joinStudioBtn").addEventListener("click", () => {
    appendMessage("AI Support Service: Studio signup is open. Want early access alerts?");
    toggleSupport(true);
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeFilter = chip.dataset.filter || "all";
      filterProducts(searchInput.value);
    });
  });

  document.querySelectorAll(".category-card").forEach((card) => {
    card.addEventListener("click", () => {
      activeFilter = card.dataset.filter || "all";
      filterProducts(searchInput.value);
    });
  });

  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter || "all";
      filterProducts(searchInput.value);
    });
  });

  document.querySelectorAll("[data-link]").forEach((link) => {
    link.addEventListener("click", () => {
      const target = link.dataset.link;
      const section = document.getElementById(target) || document.getElementById("spotlight");
      section.scrollIntoView({ behavior: "smooth" });
    });
  });

  document.body.addEventListener("click", (event) => {
    const wishBtn = event.target.closest("[data-wishlist]");
    if (wishBtn) {
      event.stopPropagation();
      const card = wishBtn.closest("[data-product]");
      if (!card) return;
      const product = getProductFromCard(card);
      if (wishlistItems.has(product.name)) {
        wishlistItems.delete(product.name);
        wishlistCount -= 1;
        wishBtn.textContent = "\u2661";
        wishBtn.classList.remove("active");
      } else {
        wishlistItems.add(product.name);
        wishlistCount += 1;
        wishBtn.textContent = "\u2665";
        wishBtn.classList.add("active");
      }
      updateWishlistCount();
      renderWishlist();
      return;
    }

    if (event.target.matches("[data-remove-cart]")) {
      const index = Number(event.target.dataset.removeCart);
      cartItems.splice(index, 1);
      cartCount = Math.max(0, cartCount - 1);
      updateCartCount();
      renderCart();
      return;
    }

    if (event.target.matches("[data-remove-wish]")) {
      const name = event.target.dataset.removeWish;
      if (wishlistItems.has(name)) {
        wishlistItems.delete(name);
        wishlistCount = Math.max(0, wishlistCount - 1);
        updateWishlistCount();
        renderWishlist();
      }
      return;
    }

    if (event.target.matches("[data-close='cart']")) closeDrawer("cartDrawer");
    if (event.target.matches("[data-close='wishlist']")) closeDrawer("wishlistDrawer");
    if (event.target.matches("[data-close='modal']")) closeModal();

    const productCard = event.target.closest("[data-product]");
    if (productCard && !event.target.classList.contains("add-to-cart")) {
      lastOpenedProduct = getProductFromCard(productCard);
      document.getElementById("modalTitle").textContent = lastOpenedProduct.name;
      document.getElementById("modalMeta").textContent = `\u20B9${lastOpenedProduct.price} · ${lastOpenedProduct.category}`;
      document.getElementById("modalTags").textContent = `Tags: ${lastOpenedProduct.tags}`;
      openModal();
    }
  });

  document.getElementById("modalAddCart").addEventListener("click", () => {
    if (!lastOpenedProduct) return;
    cartItems.push(lastOpenedProduct);
    cartCount += 1;
    updateCartCount();
    renderCart();
    closeModal();
  });

  document.getElementById("modalAddWish").addEventListener("click", () => {
    if (!lastOpenedProduct) return;
    if (!wishlistItems.has(lastOpenedProduct.name)) {
      wishlistItems.add(lastOpenedProduct.name);
      wishlistCount += 1;
      updateWishlistCount();
      renderWishlist();
    }
    closeModal();
  });

  updateCartCount();
  updateWishlistCount();
});
