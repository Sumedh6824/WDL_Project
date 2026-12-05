/**
 * status.js
 * Displays 4-step live order tracker and auto-refreshes every 3 seconds.
 */

const STEP_META = [
  { key: "Pending", label: "Pending", desc: "Order received", icon: "clock" },
  { key: "Preparing", label: "Preparing", desc: "Cooking in kitchen", icon: "flame" },
  { key: "Ready", label: "Ready", desc: "At pickup counter", icon: "package-check" },
  { key: "Collected", label: "Collected", desc: "Enjoy your meal", icon: "check-circle-2" }
];

let targetOrderNumber = null;

document.addEventListener("DOMContentLoaded", () => {
  const user = UI.requireStudentAuth();
  if (!user) return;

  Store.seedOrdersIfNeeded();
  UI.renderNavbar("orders");
  UI.renderFooter();

  const params = new URLSearchParams(window.location.search);
  targetOrderNumber = params.get("order");

  if (!targetOrderNumber) {
    const orders = Store.getOrdersForStudent(user.studentId);
    if (orders.length > 0) {
      targetOrderNumber = orders[0].orderNumber;
    }
  }

  renderStatus();

  // Auto refresh every 3 seconds and on cross-tab localStorage changes
  setInterval(renderStatus, 3000);
  window.addEventListener("storage", (e) => {
    if (e.key === "canteen_orders") {
      renderStatus();
    }
  });
});

function renderStatus() {
  const loadingEl = document.getElementById("status-loading");
  const emptyEl = document.getElementById("status-empty");
  const contentEl = document.getElementById("status-content");

  loadingEl.classList.add("hidden");

  const order = targetOrderNumber ? Store.getOrderByNumber(targetOrderNumber) : null;
  if (!order) {
    emptyEl.classList.remove("hidden");
    contentEl.classList.add("hidden");
    UI.refreshIcons();
    return;
  }

  emptyEl.classList.add("hidden");
  contentEl.classList.remove("hidden");

  document.getElementById("status-order-number").textContent = order.orderNumber;
  document.getElementById("status-placed-at").textContent = `Placed ${UI.formatDateTime(order.createdAt)}`;
  document.getElementById("status-pickup-slot").textContent = order.pickupSlot;
  document.getElementById("status-current-badge").innerHTML = UI.renderStatusBadge(order.status);
  document.getElementById("status-total").textContent = UI.formatPrice(order.total);

  const currentIdx = Store.ORDER_STATUSES.indexOf(order.status);
  const stepperEl = document.getElementById("status-stepper");
  stepperEl.innerHTML = STEP_META.map((step, idx) => {
    const isReached = idx <= currentIdx;
    const isCurrent = idx === currentIdx;
    const statusClass = isReached ? UI.getStatusBadgeClass(step.key) : "bg-zinc-50 text-zinc-400 border-zinc-200";

    return `
      <li class="p-3 rounded-xl border ${statusClass} ${isCurrent ? "ring-2 ring-offset-1 ring-zinc-900/10" : ""} transition-colors duration-300">
        <div class="flex items-center gap-2 mb-1">
          <i data-lucide="${step.icon}" class="w-4 h-4 shrink-0"></i>
          <span class="title-4">${step.label}</span>
        </div>
        <p class="caption-5 opacity-90">${step.desc}</p>
      </li>
    `;
  }).join("");

  const itemsListEl = document.getElementById("status-items-list");
  itemsListEl.innerHTML = order.items
    .map(
      (item) => `
      <li class="flex items-center justify-between body-5 text-zinc-700">
        <span><span class="font-mono-num text-zinc-900">${item.qty}×</span> ${UI.escapeHtml(item.name)}</span>
        <span class="font-mono-num text-zinc-900">${UI.formatPrice(item.price * item.qty)}</span>
      </li>
    `
    )
    .join("");

  UI.refreshIcons();
}
