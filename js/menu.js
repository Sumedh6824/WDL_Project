/**
 * menu.js
 * Handles menu loading, category tabs, search filtering, cart steppers, and mobile cart bar.
 */

const CATEGORIES = [
  "All",
  "Burgers & Sandwiches",
  "Pizza",
  "Snacks",
  "Chinese",
  "Indian Food",
  "Beverages"
];

let allMenuItems = [];
let activeCategory = "All";
let searchQuery = "";

document.addEventListener("DOMContentLoaded", async () => {
  const user = UI.requireStudentAuth();
  if (!user) return;

  Store.seedOrdersIfNeeded();
  UI.renderNavbar("menu");
  UI.renderFooter();

  renderCategoryTabs();
  bindFilterEvents();
  updateMobileCartBar();

  await fetchAndRenderMenu();

  window.addEventListener("cart:updated", () => {
    renderMenuGrid();
    updateMobileCartBar();
  });
});

async function fetchAndRenderMenu() {
  const loadingEl = document.getElementById("menu-loading");
  const errorEl = document.getElementById("menu-error");
  const gridEl = document.getElementById("menu-grid");

  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  gridEl.classList.add("hidden");

  try {
    allMenuItems = await Store.loadMenu();
    loadingEl.classList.add("hidden");
    renderMenuGrid();
  } catch {
    loadingEl.classList.add("hidden");
    errorEl.classList.remove("hidden");
    UI.refreshIcons();
  }
}

function renderCategoryTabs() {
  const container = document.getElementById("category-tabs");
  if (!container) return;

  container.innerHTML = CATEGORIES.map((cat) => {
    const isActive = cat === activeCategory;
    return `
      <button
        type="button"
        role="tab"
        aria-selected="${isActive}"
        data-category="${UI.escapeHtml(cat)}"
        class="shrink-0 px-3 py-2 rounded-lg border button-sm transition-colors duration-300 ${
          isActive
            ? "bg-zinc-900 text-white border-zinc-900"
            : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100"
        }"
      >
        ${UI.escapeHtml(cat)}
      </button>
    `;
  }).join("");

  container.querySelectorAll("button[data-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.getAttribute("data-category");
      renderCategoryTabs();
      renderMenuGrid();
    });
  });
}

function bindFilterEvents() {
  const searchInput = document.getElementById("menu-search");
  searchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderMenuGrid();
  });

  document.getElementById("retry-menu-btn")?.addEventListener("click", fetchAndRenderMenu);
  document.getElementById("reset-filters-btn")?.addEventListener("click", () => {
    activeCategory = "All";
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    renderCategoryTabs();
    renderMenuGrid();
  });
}

function getFilteredItems() {
  return allMenuItems.filter((item) => {
    const matchesCat = activeCategory === "All" || item.category === activeCategory;
    const matchesSearch =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery) ||
      item.description.toLowerCase().includes(searchQuery) ||
      item.category.toLowerCase().includes(searchQuery);
    return matchesCat && matchesSearch;
  });
}

function renderMenuGrid() {
  const gridEl = document.getElementById("menu-grid");
  const emptyEl = document.getElementById("menu-empty");
  if (!gridEl || !emptyEl) return;

  const items = getFilteredItems();
  const cart = Store.getCart();

  if (items.length === 0) {
    gridEl.classList.add("hidden");
    emptyEl.classList.remove("hidden");
    UI.refreshIcons();
    return;
  }

  emptyEl.classList.add("hidden");
  gridEl.classList.remove("hidden");

  gridEl.innerHTML = items
    .map((item) => {
      const cartItem = cart.find((c) => c.id === item.id);
      const qty = cartItem ? cartItem.qty : 0;

      return `
        <article class="canteen-card canteen-card-hover p-3 flex flex-col justify-between gap-3 ${!item.available ? "opacity-80" : ""}">
          <div>
            <div class="canteen-card-media relative mb-3">
              <img
                src="${UI.escapeHtml(item.image)}"
                alt="${UI.escapeHtml(item.name)}"
                loading="lazy"
                class="w-full h-full object-cover ${!item.available ? "grayscale" : ""}"
                onerror="UI.handleImageError(this, '${UI.escapeHtml(item.name)}')"
              />
              ${
                !item.available
                  ? `<span class="absolute top-2 left-2 px-2.5 py-1 rounded-md bg-zinc-900 text-white caption-3">Out of stock</span>`
                  : ""
              }
            </div>
            <div class="flex items-start justify-between gap-2 mb-1">
              <h2 class="title-2 text-zinc-900">${UI.escapeHtml(item.name)}</h2>
              <span class="title-2 text-zinc-900 font-mono-num shrink-0">${UI.formatPrice(item.price)}</span>
            </div>
            <p class="caption-2 text-zinc-500 line-clamp-2">${UI.escapeHtml(item.description)}</p>
          </div>

          <div class="pt-2">
            ${
              !item.available
                ? `<button type="button" disabled class="btn-canteen button-sm w-full">Out of stock</button>`
                : qty === 0
                ? `
                  <button type="button" data-add="${UI.escapeHtml(item.id)}" class="btn-canteen button-sm w-full">
                    <i data-lucide="plus" class="w-4 h-4"></i>
                    <span>Add to cart</span>
                  </button>
                `
                : `
                  <div class="flex items-center justify-between border border-orange-200 bg-orange-50 rounded-lg p-1">
                    <button type="button" data-dec="${UI.escapeHtml(item.id)}" aria-label="Decrease quantity of ${UI.escapeHtml(item.name)}" class="w-8 h-8 rounded-md bg-white text-zinc-900 border border-zinc-200 flex items-center justify-center hover:bg-zinc-100">
                      <i data-lucide="minus" class="w-4 h-4"></i>
                    </button>
                    <span class="button-sm text-orange-900 font-mono-num" aria-live="polite">${qty} in cart</span>
                    <button type="button" data-inc="${UI.escapeHtml(item.id)}" aria-label="Increase quantity of ${UI.escapeHtml(item.name)}" class="w-8 h-8 rounded-md bg-orange-600 text-white flex items-center justify-center hover:bg-orange-700">
                      <i data-lucide="plus" class="w-4 h-4"></i>
                    </button>
                  </div>
                `
            }
          </div>
        </article>
      `;
    })
    .join("");

  gridEl.querySelectorAll("button[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-add");
      const item = allMenuItems.find((m) => m.id === id);
      if (item) {
        Store.addToCart(item);
        UI.showToast(`${item.name} added to cart.`, "success");
      }
    });
  });

  gridEl.querySelectorAll("button[data-inc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Store.updateCartQty(btn.getAttribute("data-inc"), 1);
    });
  });

  gridEl.querySelectorAll("button[data-dec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Store.updateCartQty(btn.getAttribute("data-dec"), -1);
    });
  });

  UI.refreshIcons();
}

function updateMobileCartBar() {
  const bar = document.getElementById("mobile-cart-bar");
  const countEl = document.getElementById("mobile-bar-count");
  const totalEl = document.getElementById("mobile-bar-total");
  if (!bar || !countEl || !totalEl) return;

  const { count, total } = Store.getCartSummary();
  countEl.textContent = String(count);
  totalEl.textContent = UI.formatPrice(total);

  if (count > 0) {
    bar.classList.remove("is-hidden");
  } else {
    bar.classList.add("is-hidden");
  }
}
