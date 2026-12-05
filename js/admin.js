/**
 * admin.js
 * Handles canteen staff order queue, status advancement, summary stats, and menu stock toggles.
 */

const ORDER_FILTERS = ["All", "Pending", "Preparing", "Ready", "Collected"];
let activeStatusFilter = "All";

document.addEventListener("DOMContentLoaded", async () => {
  const staff = UI.requireStaffAuth();
  if (!staff) return;

  Store.seedOrdersIfNeeded();
  UI.renderNavbar("admin", { isAdmin: true });
  UI.renderFooter();

  renderStatusFilters();
  renderOrdersSection();
  await loadAndRenderMenuStock();

  document.getElementById("admin-retry-menu")?.addEventListener("click", loadAndRenderMenuStock);

  setInterval(renderOrdersSection, 4000);
  window.addEventListener("storage", (e) => {
    if (e.key === "canteen_orders") renderOrdersSection();
    if (e.key === "canteen_menu") loadAndRenderMenuStock();
  });
});

function renderStatusFilters() {
  const container = document.getElementById("admin-status-filters");
  if (!container) return;

  container.innerHTML = ORDER_FILTERS.map((status) => {
    const isActive = status === activeStatusFilter;
    return `
      <button
        type="button"
        role="tab"
        aria-selected="${isActive}"
        data-filter="${status}"
        class="px-3 py-1.5 rounded-lg border caption-3 transition-colors duration-300 ${isActive
        ? "bg-zinc-900 text-white border-zinc-900"
        : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100"
      }"
      >
        ${status}
      </button>
    `;
  }).join("");

  container.querySelectorAll("button[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStatusFilter = btn.getAttribute("data-filter");
      renderStatusFilters();
      renderOrdersSection();
    });
  });
}

function getNextActionLabel(status) {
  switch (status) {
    case "Pending":
      return "Start preparing";
    case "Preparing":
      return "Mark ready";
    case "Ready":
      return "Mark collected";
    default:
      return null;
  }
}

function renderOrdersSection() {
  const loadingEl = document.getElementById("admin-orders-loading");
  const emptyEl = document.getElementById("admin-orders-empty");
  const listEl = document.getElementById("admin-orders-list");

  loadingEl.classList.add("hidden");

  const allOrders = Store.getOrders().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Update summary stats
  const pendingCount = allOrders.filter((o) => o.status === "Pending").length;
  const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  document.getElementById("stat-orders-today").textContent = String(allOrders.length);
  document.getElementById("stat-pending").textContent = String(pendingCount);
  document.getElementById("stat-revenue").textContent = UI.formatPrice(totalRevenue);

  const filtered =
    activeStatusFilter === "All"
      ? allOrders
      : allOrders.filter((o) => o.status === activeStatusFilter);

  if (filtered.length === 0) {
    emptyEl.classList.remove("hidden");
    listEl.classList.add("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  listEl.classList.remove("hidden");

  listEl.innerHTML = filtered
    .map((order) => {
      const nextLabel = getNextActionLabel(order.status);
      const itemsText = order.items
        .map((i) => `${i.qty}× ${UI.escapeHtml(i.name)}`)
        .join(", ");

      return `
        <article class="canteen-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="min-w-0 flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="title-2 text-zinc-900 font-mono-num">${UI.escapeHtml(order.orderNumber)}</span>
              ${UI.renderStatusBadge(order.status)}
              <span class="caption-2 text-zinc-500">Pickup ${UI.escapeHtml(order.pickupSlot)}</span>
            </div>
            <p class="body-4 text-zinc-900">${UI.escapeHtml(order.studentName)} <span class="caption-5 text-zinc-500 font-mono-num">(${UI.escapeHtml(order.studentId)})</span></p>
            <p class="body-6 text-zinc-600">${itemsText}</p>
            <p class="caption-3 text-zinc-800 font-mono-num">${UI.formatPrice(order.total)}</p>
          </div>

          <div class="shrink-0 flex items-center gap-2">
            ${nextLabel
          ? `
                  <button type="button" data-advance="${UI.escapeHtml(order.orderNumber)}" class="btn-canteen button-sm">
                    <span>${nextLabel}</span>
                    <i data-lucide="arrow-right" class="w-4 h-4"></i>
                  </button>
                `
          : `<span class="caption-3 text-zinc-500 px-3 py-1.5 rounded-lg bg-zinc-100">Completed</span>`
        }
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll("button[data-advance]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const orderNum = btn.getAttribute("data-advance");
      const updated = Store.advanceOrderStatus(orderNum);
      if (updated) {
        UI.showToast(`${updated.orderNumber} updated to ${updated.status}.`, "success");
        renderOrdersSection();
      }
    });
  });

  UI.refreshIcons();
}

async function loadAndRenderMenuStock() {
  const loadingEl = document.getElementById("admin-menu-loading");
  const errorEl = document.getElementById("admin-menu-error");
  const listEl = document.getElementById("admin-menu-list");

  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  listEl.classList.add("hidden");

  try {
    const menu = await Store.loadMenu();
    loadingEl.classList.add("hidden");
    listEl.classList.remove("hidden");
    renderMenuStockList(menu);
  } catch {
    loadingEl.classList.add("hidden");
    errorEl.classList.remove("hidden");
  }
}

function renderMenuStockList(menu) {
  const listEl = document.getElementById("admin-menu-list");
  if (!listEl) return;

  listEl.innerHTML = menu
    .map(
      (item) => `
      <div class="py-3 px-2 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="body-4 text-zinc-900 truncate">${UI.escapeHtml(item.name)}</p>
          <p class="caption-5 text-zinc-500">${UI.escapeHtml(item.category)} · <span class="font-mono-num">${UI.formatPrice(item.price)}</span></p>
        </div>
        <label class="flex items-center gap-2 cursor-pointer shrink-0">
          <span class="caption-3 ${item.available ? "text-emerald-700" : "text-zinc-500"}">${item.available ? "In stock" : "Out"}</span>
          <input
            type="checkbox"
            class="toggle toggle-sm toggle-success"
            data-toggle-stock="${UI.escapeHtml(item.id)}"
            ${item.available ? "checked" : ""}
            aria-label="Toggle availability for ${UI.escapeHtml(item.name)}"
          />
        </label>
      </div>
    `
    )
    .join("");

  listEl.querySelectorAll("input[data-toggle-stock]").forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.getAttribute("data-toggle-stock");
      const updatedMenu = Store.toggleItemAvailability(id);
      const changed = updatedMenu.find((m) => m.id === id);
      if (changed) {
        UI.showToast(
          `${changed.name} marked ${changed.available ? "in stock" : "out of stock"}.`,
          "info"
        );
        renderMenuStockList(updatedMenu);
      }
    });
  });
}
