/**
 * ui.js
 * Shared navbar, footer, toast notifications, auth guard, and formatting helpers.
 */

const UI = {
  formatPrice(amount) {
    return `₹${Number(amount).toLocaleString("en-IN")}`;
  },

  formatDateTime(iso) {
    try {
      const date = new Date(iso);
      return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  requireStudentAuth() {
    const user = Store.getUser();
    if (!user) {
      window.location.href = "login.html";
      return null;
    }
    return user;
  },

  requireStaffAuth() {
    if (Store.getUser()) {
      window.location.href = "index.html";
      return null;
    }
    const staff = Store.getStaff();
    if (!staff) {
      window.location.href = "login.html?tab=staff";
      return null;
    }
    return staff;
  },

  getStatusBadgeClass(status) {
    switch (status) {
      case "Pending":
        return "status-pending";
      case "Preparing":
        return "status-preparing";
      case "Ready":
        return "status-ready";
      case "Collected":
        return "status-collected";
      default:
        return "status-pending";
    }
  },

  renderStatusBadge(status) {
    const cls = this.getStatusBadgeClass(status);
    return `<span class="status-badge caption-3 ${cls}">${this.escapeHtml(status)}</span>`;
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  },

  showToast(message, type = "info") {
    let container = document.getElementById("canteen-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "canteen-toast-container";
      container.className = "fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none";
      document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    const borderClass =
      type === "error"
        ? "border-red-300 bg-red-50 text-red-900"
        : type === "success"
          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
          : "border-zinc-200 bg-white text-zinc-900";

    toast.className = `canteen-toast is-entering pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${borderClass}`;
    toast.setAttribute("role", "status");
    toast.innerHTML = `
      <i data-lucide="${type === "error" ? "alert-circle" : type === "success" ? "check-circle-2" : "info"}" class="w-4 h-4 shrink-0"></i>
      <span class="body-5">${this.escapeHtml(message)}</span>
    `;
    container.appendChild(toast);
    this.refreshIcons();

    requestAnimationFrame(() => {
      toast.classList.remove("is-entering");
    });

    setTimeout(() => {
      toast.classList.add("is-entering");
      setTimeout(() => toast.remove(), 400);
    }, 3200);
  },

  renderNavbar(activePage = "menu", options = {}) {
    const navRoot = document.getElementById("navbar-root");
    if (!navRoot) return;

    const user = Store.getUser();
    const { count } = Store.getCartSummary();
    const isAdmin = Boolean(options.isAdmin);

    const navLinkClass = (key) =>
      activePage === key
        ? "title-4 px-3 py-2 rounded-lg bg-zinc-900 text-white"
        : "title-4 px-3 py-2 rounded-lg text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors duration-300";

    navRoot.innerHTML = `
      <a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 btn-canteen button-sm">
        Skip to content
      </a>
      <header class="sticky top-0 z-40 px-4 pt-3 pb-2">
        <nav aria-label="Main navigation" class="floating-nav max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
          <a href="${isAdmin ? "admin.html" : "index.html"}" class="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-orange-600 rounded-lg p-1">
            <span class="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center">
              <i data-lucide="utensils" class="w-4 h-4"></i>
            </span>
            <span class="heading-6 text-zinc-900 tracking-tight">Smart Canteen</span>
          </a>

          <!-- Desktop Nav Links -->
          <div class="hidden md:flex items-center gap-2">
            ${isAdmin
        ? `
                  <a href="admin.html" class="${navLinkClass("admin")}" ${activePage === "admin" ? 'aria-current="page"' : ""}>Staff Desk</a>
                  <a href="index.html" class="${navLinkClass("menu")}">Student Menu</a>
                `
        : `
                  <a href="index.html" class="${navLinkClass("menu")}" ${activePage === "menu" ? 'aria-current="page"' : ""}>Menu</a>
                  <a href="orders.html" class="${navLinkClass("orders")}" ${activePage === "orders" ? 'aria-current="page"' : ""}>My Orders</a>
                  <a href="cart.html" class="${navLinkClass("cart")} inline-flex items-center gap-2" ${activePage === "cart" ? 'aria-current="page"' : ""}>
                    <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                    <span>Cart</span>
                    <span id="nav-cart-badge" class="caption-3 px-2 py-0.5 rounded-full ${activePage === "cart" ? "bg-orange-600 text-white" : "bg-orange-100 text-orange-800"} font-mono-num">${count}</span>
                  </a>
                `
      }
          </div>

          <!-- Desktop User & Actions -->
          <div class="hidden md:flex items-center gap-3">
            ${isAdmin
        ? `
                  ${Store.getStaff()
          ? `
                        <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200">
                          <i data-lucide="chef-hat" class="w-4 h-4 text-zinc-600"></i>
                          <span class="caption-1 text-zinc-900">${this.escapeHtml(Store.getStaff().name)}</span>
                          <span class="caption-5 text-zinc-500 font-mono-num">${this.escapeHtml(Store.getStaff().staffId)}</span>
                        </div>
                      `
          : `<span class="caption-3 px-3 py-1 rounded-full bg-zinc-100 text-zinc-800 border border-zinc-200">Canteen Staff</span>`
        }
                  <button type="button" id="staff-logout-btn" class="btn-canteen-outline button-sm">
                    <i data-lucide="log-out" class="w-4 h-4"></i>
                    <span>Logout</span>
                  </button>
                `
        : user
          ? `
                  <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200">
                    <i data-lucide="user" class="w-4 h-4 text-zinc-600"></i>
                    <span class="caption-1 text-zinc-900">${this.escapeHtml(user.name)}</span>
                    <span class="caption-5 text-zinc-500 font-mono-num">${this.escapeHtml(user.studentId)}</span>
                  </div>
                  <button type="button" id="logout-btn" class="btn-canteen-outline button-sm">
                    <i data-lucide="log-out" class="w-4 h-4"></i>
                    <span>Logout</span>
                  </button>
                `
          : `<a href="login.html" class="btn-canteen button-sm">Sign in</a>`
      }
          </div>

          <!-- Mobile Controls -->
          <div class="flex md:hidden items-center gap-2">
            ${!isAdmin
        ? `
                  <a href="cart.html" aria-label="View cart" class="relative p-2 rounded-lg border border-zinc-200 bg-white text-zinc-900">
                    <i data-lucide="shopping-bag" class="w-5 h-5"></i>
                    <span id="mobile-nav-cart-badge" class="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-orange-600 text-white caption-3 flex items-center justify-center font-mono-num">${count}</span>
                  </a>
                `
        : ""
      }
            <button type="button" id="mobile-menu-toggle" aria-label="Toggle navigation menu" aria-expanded="false" class="p-2 rounded-lg border border-zinc-200 bg-white text-zinc-900">
              <i data-lucide="menu" id="mobile-menu-icon" class="w-5 h-5"></i>
            </button>
          </div>
        </nav>

        <!-- Full Height Mobile Menu Panel -->
        <div id="mobile-menu-panel" class="mobile-menu-panel is-hidden fixed inset-0 top-[72px] z-30 md:hidden p-6 flex flex-col justify-between">
          <div class="flex flex-col gap-3">
            ${isAdmin
        ? `
                  <a href="admin.html" class="mobile-menu-link title-1 py-3 px-4 rounded-xl ${activePage === "admin" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"}" style="transition-delay: 0ms;">Staff Desk</a>
                  <a href="index.html" class="mobile-menu-link title-1 py-3 px-4 rounded-xl bg-zinc-100 text-zinc-900" style="transition-delay: 60ms;">Student Menu</a>
                `
        : `
                  <a href="index.html" class="mobile-menu-link title-1 py-3 px-4 rounded-xl ${activePage === "menu" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"}" style="transition-delay: 0ms;">Menu</a>
                  <a href="orders.html" class="mobile-menu-link title-1 py-3 px-4 rounded-xl ${activePage === "orders" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"}" style="transition-delay: 60ms;">My Orders</a>
                  <a href="cart.html" class="mobile-menu-link title-1 py-3 px-4 rounded-xl ${activePage === "cart" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"}" style="transition-delay: 120ms;">Cart</a>
                `
      }
          </div>
          <div class="mobile-menu-link pt-6 border-t border-zinc-200 flex flex-col gap-3" style="transition-delay: 180ms;">
            ${user && !isAdmin
        ? `
                  <div class="flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-100">
                    <span class="body-4 text-zinc-900">${this.escapeHtml(user.name)}</span>
                    <span class="caption-3 text-zinc-600 font-mono-num">${this.escapeHtml(user.studentId)}</span>
                  </div>
                  <button type="button" id="mobile-logout-btn" class="btn-canteen-outline button-md w-full">
                    <i data-lucide="log-out" class="w-4 h-4"></i>
                    <span>Logout</span>
                  </button>
                `
        : ""
      }
          </div>
        </div>
      </header>
    `;

    // Bind logout
    const handleLogout = () => {
      Store.logout();
      window.location.href = "login.html";
    };
    const handleStaffLogout = () => {
      Store.logoutStaff();
      window.location.href = "login.html?tab=staff";
    };
    document.getElementById("logout-btn")?.addEventListener("click", handleLogout);
    document.getElementById("mobile-logout-btn")?.addEventListener("click", handleLogout);
    document.getElementById("staff-logout-btn")?.addEventListener("click", handleStaffLogout);

    // Bind mobile menu toggle
    const toggleBtn = document.getElementById("mobile-menu-toggle");
    const panel = document.getElementById("mobile-menu-panel");
    if (toggleBtn && panel) {
      toggleBtn.addEventListener("click", () => {
        const isOpen = panel.classList.contains("is-open");
        panel.classList.toggle("is-open", !isOpen);
        panel.classList.toggle("is-hidden", isOpen);
        toggleBtn.setAttribute("aria-expanded", String(!isOpen));
        const icon = document.getElementById("mobile-menu-icon");
        if (icon) {
          icon.setAttribute("data-lucide", isOpen ? "menu" : "x");
          this.refreshIcons();
        }
      });
    }

    // Keep cart badge synced
    window.addEventListener("cart:updated", () => {
      const { count: newCount } = Store.getCartSummary();
      const desktopBadge = document.getElementById("nav-cart-badge");
      const mobileBadge = document.getElementById("mobile-nav-cart-badge");
      if (desktopBadge) desktopBadge.textContent = String(newCount);
      if (mobileBadge) mobileBadge.textContent = String(newCount);
    });

    this.refreshIcons();
  },

  renderFooter() {
    const footerRoot = document.getElementById("footer-root");
    if (!footerRoot) return;

    footerRoot.innerHTML = `
      <footer class="mt-auto border-t border-zinc-200 bg-white">
        <div class="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p class="title-4 text-zinc-900">Campus Smart Canteen</p>
            <p class="caption-2 text-zinc-500">Freshly prepared campus meals · Pickup open 9:00 AM to 5:00 PM</p>
          </div>
          <div class="flex flex-wrap items-center gap-4 caption-2 text-zinc-600">
            <a href="index.html" class="hover:text-zinc-900 transition-colors duration-300">Menu</a>
            <a href="orders.html" class="hover:text-zinc-900 transition-colors duration-300">My Orders</a>
            ${!Store.getUser() ? '<a href="admin.html" class="hover:text-zinc-900 transition-colors duration-300">Staff Desk</a>' : ""}
            <a href="login.html" class="hover:text-zinc-900 transition-colors duration-300">Switch Student</a>
          </div>
        </div>
      </footer>
    `;
  },

  handleImageError(imgEl, itemName) {
    const wrapper = imgEl.parentElement;
    if (!wrapper) return;
    wrapper.innerHTML = `
      <div class="w-full h-full bg-zinc-200 flex items-center justify-center p-4 text-center" role="img" aria-label="${this.escapeHtml(itemName)}">
        <span class="title-4 text-zinc-600">${this.escapeHtml(itemName)}</span>
      </div>
    `;
  }
};
