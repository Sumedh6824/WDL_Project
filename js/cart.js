/**
 * cart.js
 * Handles cart item list, quantity updates, pickup slot selection, and order placement.
 */

document.addEventListener("DOMContentLoaded", () => {
  const user = UI.requireStudentAuth();
  if (!user) return;

  UI.renderNavbar("cart");
  UI.renderFooter();

  updatePickupWindowDisplay();
  renderCart();

  document.getElementById("place-order-btn")?.addEventListener("click", handlePlaceOrder);
  window.addEventListener("cart:updated", renderCart);
});

function updatePickupWindowDisplay() {
  const el = document.getElementById("pickup-window-text");
  if (!el) return;
  const { label } = Store.getFifteenMinPickupTime();
  el.textContent = label;
}

function renderCart() {
  const loadingEl = document.getElementById("cart-loading");
  const emptyEl = document.getElementById("cart-empty");
  const contentEl = document.getElementById("cart-content");
  const confirmEl = document.getElementById("order-confirmation");

  loadingEl.classList.add("hidden");

  // Keep confirmation visible if order was just placed
  if (!confirmEl.classList.contains("hidden")) return;

  const cart = Store.getCart();
  if (cart.length === 0) {
    emptyEl.classList.remove("hidden");
    contentEl.classList.add("hidden");
    UI.refreshIcons();
    return;
  }

  emptyEl.classList.add("hidden");
  contentEl.classList.remove("hidden");

  const listEl = document.getElementById("cart-items-list");
  listEl.innerHTML = cart
    .map(
      (item) => `
      <article class="canteen-card p-3 flex items-center gap-4">
        <div class="w-24 h-16 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
          <img
            src="${UI.escapeHtml(item.image)}"
            alt="${UI.escapeHtml(item.name)}"
            class="w-full h-full object-cover"
            onerror="UI.handleImageError(this, '${UI.escapeHtml(item.name)}')"
          />
        </div>
        <div class="flex-1 min-w-0">
          <h3 class="title-3 text-zinc-900 truncate">${UI.escapeHtml(item.name)}</h3>
          <p class="caption-2 text-zinc-500 font-mono-num">${UI.formatPrice(item.price)} each</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" data-dec="${UI.escapeHtml(item.id)}" aria-label="Decrease quantity of ${UI.escapeHtml(item.name)}" class="w-8 h-8 rounded-lg border border-zinc-200 bg-white text-zinc-900 flex items-center justify-center hover:bg-zinc-100">
            <i data-lucide="minus" class="w-4 h-4"></i>
          </button>
          <span class="w-6 text-center body-4 font-mono-num">${item.qty}</span>
          <button type="button" data-inc="${UI.escapeHtml(item.id)}" aria-label="Increase quantity of ${UI.escapeHtml(item.name)}" class="w-8 h-8 rounded-lg border border-zinc-200 bg-white text-zinc-900 flex items-center justify-center hover:bg-zinc-100">
            <i data-lucide="plus" class="w-4 h-4"></i>
          </button>
        </div>
        <div class="text-right shrink-0 ml-2">
          <p class="title-3 text-zinc-900 font-mono-num">${UI.formatPrice(item.price * item.qty)}</p>
          <button type="button" data-remove="${UI.escapeHtml(item.id)}" class="caption-4 text-red-600 hover:underline mt-1">Remove</button>
        </div>
      </article>
    `
    )
    .join("");

  const { count, total } = Store.getCartSummary();
  document.getElementById("summary-count").textContent = String(count);
  document.getElementById("summary-total").textContent = UI.formatPrice(total);

  listEl.querySelectorAll("button[data-inc]").forEach((btn) => {
    btn.addEventListener("click", () => Store.updateCartQty(btn.getAttribute("data-inc"), 1));
  });
  listEl.querySelectorAll("button[data-dec]").forEach((btn) => {
    btn.addEventListener("click", () => Store.updateCartQty(btn.getAttribute("data-dec"), -1));
  });
  listEl.querySelectorAll("button[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Store.removeFromCart(btn.getAttribute("data-remove"));
      UI.showToast("Item removed from cart.");
    });
  });

  UI.refreshIcons();
}

function handlePlaceOrder() {
  const errorBox = document.getElementById("cart-error");
  const errorText = document.getElementById("cart-error-text");

  errorBox.classList.add("hidden");

  try {
    const pickup = Store.getFifteenMinPickupTime();
    const order = Store.placeOrder(pickup.value);
    document.getElementById("cart-content").classList.add("hidden");
    const confirmEl = document.getElementById("order-confirmation");
    confirmEl.classList.remove("hidden");

    document.getElementById("confirmed-order-number").textContent = order.orderNumber;
    document.getElementById("confirmed-order-meta").textContent =
      `Pickup scheduled for ${order.pickupSlot}. Total paid: ${UI.formatPrice(order.total)}.`;
    document.getElementById("track-order-link").href = `status.html?order=${encodeURIComponent(order.orderNumber)}`;

    UI.refreshIcons();
  } catch (err) {
    errorText.textContent = err.message || "Could not place your order. Please try again.";
    errorBox.classList.remove("hidden");
  }
}
