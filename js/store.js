/**
 * store.js
 * Manages localStorage persistence for user session, menu items, cart, and orders.
 */

const STORAGE_KEYS = {
  USER: "canteen_user",
  STAFF: "canteen_staff",
  MENU: "canteen_menu",
  CART: "canteen_cart",
  ORDERS: "canteen_orders",
  SEEDED: "canteen_seeded_v1"
};

const ORDER_STATUSES = ["Pending", "Preparing", "Ready", "Collected"];

const Store = {
  ORDER_STATUSES,

  // -------------------------------------------------------
  // Auth / Student Session
  // -------------------------------------------------------
  getUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setUser(name, studentId) {
    const user = {
      name: name.trim(),
      studentId: studentId.trim().toUpperCase(),
      loggedInAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    return user;
  },

  logout() {
    localStorage.removeItem(STORAGE_KEYS.USER);
  },

  // -------------------------------------------------------
  // Auth / Staff Session
  // -------------------------------------------------------
  getStaff() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STAFF);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setStaff(name, staffId) {
    const staff = {
      name: name.trim(),
      staffId: staffId.trim().toUpperCase(),
      loggedInAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(staff));
    return staff;
  },

  logoutStaff() {
    localStorage.removeItem(STORAGE_KEYS.STAFF);
  },

  // -------------------------------------------------------
  // Menu Data
  // -------------------------------------------------------
  async loadMenu() {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.MENU);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      const response = await fetch("data/menu.json");
      if (!response.ok) {
        throw new Error("Unable to load menu data.");
      }
      const data = await response.json();
      localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(data));
      return data;
    } catch (err) {
      console.error("Menu load error:", err);
      throw err;
    }
  },

  getCachedMenu() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MENU);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  toggleItemAvailability(itemId) {
    const menu = this.getCachedMenu();
    const updated = menu.map((item) =>
      item.id === itemId ? { ...item, available: !item.available } : item
    );
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(updated));
    return updated;
  },

  // -------------------------------------------------------
  // Cart Management
  // -------------------------------------------------------
  getCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CART);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveCart(cart) {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent("cart:updated", { detail: { cart } }));
  },

  addToCart(item) {
    if (!item || !item.available) return this.getCart();
    const cart = this.getCart();
    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        category: item.category,
        qty: 1
      });
    }
    this.saveCart(cart);
    return cart;
  },

  updateCartQty(itemId, delta) {
    let cart = this.getCart();
    const target = cart.find((c) => c.id === itemId);
    if (!target) return cart;

    target.qty += delta;
    if (target.qty <= 0) {
      cart = cart.filter((c) => c.id !== itemId);
    }
    this.saveCart(cart);
    return cart;
  },

  removeFromCart(itemId) {
    const cart = this.getCart().filter((c) => c.id !== itemId);
    this.saveCart(cart);
    return cart;
  },

  clearCart() {
    this.saveCart([]);
  },

  getCartSummary() {
    const cart = this.getCart();
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    return { count, total };
  },

  // -------------------------------------------------------
  // Orders & Seeding
  // -------------------------------------------------------
  seedOrdersIfNeeded() {
    if (localStorage.getItem(STORAGE_KEYS.SEEDED)) return;

    const existing = this.getOrders();
    if (existing.length > 0) {
      localStorage.setItem(STORAGE_KEYS.SEEDED, "1");
      return;
    }

    const now = Date.now();
    const sampleOrders = [
      {
        orderNumber: "#CN-1041",
        studentName: "Aarav Kulkarni",
        studentId: "CS2418",
        items: [
          { id: "paneer-sandwich", name: "Paneer Sandwich", price: 80, qty: 1 },
          { id: "cold-coffee", name: "Cold Coffee", price: 50, qty: 1 }
        ],
        total: 130,
        pickupSlot: "1:15 PM",
        status: "Preparing",
        createdAt: new Date(now - 18 * 60 * 1000).toISOString(),
        isSample: true
      },
      {
        orderNumber: "#CN-1039",
        studentName: "Meera Nair",
        studentId: "EC2307",
        items: [
          { id: "hakka-noodles", name: "Hakka Noodles", price: 80, qty: 1 },
          { id: "veg-momos", name: "Veg Momos", price: 60, qty: 2 }
        ],
        total: 200,
        pickupSlot: "12:45 PM",
        status: "Ready",
        createdAt: new Date(now - 42 * 60 * 1000).toISOString(),
        isSample: true
      },
      {
        orderNumber: "#CN-1035",
        studentName: "Rohan Deshmukh",
        studentId: "ME2214",
        items: [
          { id: "pav-bhaji", name: "Pav Bhaji", price: 80, qty: 1 },
          { id: "masala-tea", name: "Masala Tea", price: 15, qty: 2 }
        ],
        total: 110,
        pickupSlot: "11:30 AM",
        status: "Collected",
        createdAt: new Date(now - 135 * 60 * 1000).toISOString(),
        isSample: true
      }
    ];

    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(sampleOrders));
    localStorage.setItem(STORAGE_KEYS.SEEDED, "1");
  },

  getOrders() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  },

  getOrdersForStudent(studentId) {
    this.seedOrdersIfNeeded();
    const all = this.getOrders();
    // Show orders placed by this student plus initial sample orders so first run is populated
    return all.filter((o) => o.studentId === studentId || o.isSample);
  },

  getOrderByNumber(orderNumber) {
    this.seedOrdersIfNeeded();
    const clean = decodeURIComponent(orderNumber || "").trim();
    return this.getOrders().find((o) => o.orderNumber === clean) || null;
  },

  generateOrderNumber() {
    const orders = this.getOrders();
    let maxNum = 1041;
    orders.forEach((o) => {
      const match = String(o.orderNumber).match(/(\d+)$/);
      if (match) {
        const val = parseInt(match[1], 10);
        if (val > maxNum) maxNum = val;
      }
    });
    return `#CN-${maxNum + 1}`;
  },

  placeOrder(pickupSlot) {
    const user = this.getUser();
    const cart = this.getCart();
    if (!user) throw new Error("Please sign in to place an order.");
    if (cart.length === 0) throw new Error("Your cart is empty.");

    const finalPickup = pickupSlot || this.getFifteenMinPickupTime().value;
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const newOrder = {
      orderNumber: this.generateOrderNumber(),
      studentName: user.name,
      studentId: user.studentId,
      items: cart.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
      total,
      pickupSlot: finalPickup,
      status: "Pending",
      createdAt: new Date().toISOString(),
      isSample: false
    };

    const orders = [newOrder, ...this.getOrders()];
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    this.clearCart();
    return newOrder;
  },

  advanceOrderStatus(orderNumber) {
    const orders = this.getOrders();
    let updatedOrder = null;
    const nextOrders = orders.map((o) => {
      if (o.orderNumber !== orderNumber) return o;
      const idx = ORDER_STATUSES.indexOf(o.status);
      if (idx === -1 || idx >= ORDER_STATUSES.length - 1) return o;
      updatedOrder = { ...o, status: ORDER_STATUSES[idx + 1] };
      return updatedOrder;
    });
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(nextOrders));
    return updatedOrder;
  },

  // -------------------------------------------------------
  // Pickup Time (Collect within 15 minutes of ordering)
  // -------------------------------------------------------
  getFifteenMinPickupTime() {
    const pickupDate = new Date(Date.now() + 15 * 60 * 1000);
    const formatted = pickupDate.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
    return {
      time: formatted,
      value: `By ${formatted} (within 15 mins)`,
      label: `Collect within 15 minutes (by ${formatted})`
    };
  }
};
