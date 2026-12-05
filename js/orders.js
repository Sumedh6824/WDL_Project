/**
 * orders.js
 * Renders past student orders with status badges, tracking link, and reorder button.
 */

document.addEventListener("DOMContentLoaded", async () => {
  const user = UI.requireStudentAuth();
  if (!user) return;

  Store.seedOrdersIfNeeded();
  UI.renderNavbar("orders");
  UI.renderFooter();

  // Ensure menu cache is loaded so Reorder has full item metadata/availability
  if (Store.getCachedMenu().length === 0) {
    try {
      await Store.loadMenu();
    } catch {
      // Fallback handled in reorder
    }
  }

  renderOrders(user.studentId);

  setInterval(() => renderOrders(user.studentId), 4000);
  window.addEventListener("storage", (e) => {
    if (e.key === "canteen_orders") renderOrders(user.studentId);
  });
});

function renderOrders(studentId) {
  const loadingEl = document.getElementById("orders-loading");
  const emptyEl = document.getElementById("orders-empty");
  const listEl = document.getElementById("orders-list");

  loadingEl.classList.add("hidden");

  const orders = Store.getOrdersForStudent(studentId);
  if (orders.length === 0) {
    emptyEl.classList.remove("hidden");
    listEl.classList.add("hidden");
    UI.refreshIcons();
    return;
  }

  emptyEl.classList.add("hidden");
  listEl.classList.remove("hidden");

  listEl.innerHTML = orders
    .map((order) => {
      const itemsSummary = order.items
        .map((i) => `${i.qty}× ${UI.escapeHtml(i.name)}`)
        .join(", ");

      return `
        <article class="canteen-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex flex-col gap-1.5 min-w-0">
            <div class="flex flex-wrap items-center gap-2.5">
              <span class="title-2 text-zinc-900 font-mono-num">${UI.escapeHtml(order.orderNumber)}</span>
              ${UI.renderStatusBadge(order.status)}
              <span class="caption-2 text-zinc-500">Pickup ${UI.escapeHtml(order.pickupSlot)}</span>
            </div>
            <p class="body-5 text-zinc-700 truncate">${itemsSummary}</p>
            <p class="caption-5 text-zinc-500">${UI.formatDateTime(order.createdAt)} · Total <span class="font-mono-num text-zinc-800">${UI.formatPrice(order.total)}</span></p>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <a href="status.html?order=${encodeURIComponent(order.orderNumber)}" class="btn-canteen-outline button-sm">
              <i data-lucide="clock" class="w-4 h-4"></i>
              <span>Track</span>
            </a>
            <button type="button" data-reorder="${UI.escapeHtml(order.orderNumber)}" class="btn-canteen button-sm">
              <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
              <span>Reorder</span>
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll("button[data-reorder]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const orderNum = btn.getAttribute("data-reorder");
      handleReorder(orderNum);
    });
  });

  UI.refreshIcons();
}

function handleReorder(orderNumber) {
  const order = Store.getOrderByNumber(orderNumber);
  if (!order) return;

  const menu = Store.getCachedMenu();
  let addedCount = 0;

  order.items.forEach((orderItem) => {
    const menuMatch = menu.find((m) => m.id === orderItem.id);
    if (menuMatch && !menuMatch.available) {
      UI.showToast(`${orderItem.name} is currently out of stock.`, "error");
      return;
    }

    const itemPayload = menuMatch || {
      id: orderItem.id,
      name: orderItem.name,
      price: orderItem.price,
      image: `images/menu/${orderItem.id}.jpg`,
      category: "Menu",
      available: true
    };

    for (let i = 0; i < orderItem.qty; i++) {
      Store.addToCart(itemPayload);
      addedCount += 1;
    }
  });

  if (addedCount > 0) {
    UI.showToast(`Added ${addedCount} items to your cart.`, "success");
    setTimeout(() => {
      window.location.href = "cart.html";
    }, 450);
  }
}
