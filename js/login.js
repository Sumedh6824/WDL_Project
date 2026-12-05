/**
 * login.js
 * Handles student and canteen staff sign in validation and role tab switching.
 */

document.addEventListener("DOMContentLoaded", () => {
  Store.seedOrdersIfNeeded();
  UI.renderFooter();
  UI.refreshIcons();

  const existingStudent = Store.getUser();
  if (existingStudent) {
    document.getElementById("student-name").value = existingStudent.name;
    document.getElementById("student-id").value = existingStudent.studentId;
  }

  const existingStaff = Store.getStaff();
  if (existingStaff) {
    document.getElementById("staff-name").value = existingStaff.name;
    document.getElementById("staff-id").value = existingStaff.staffId;
  }

  const tabStudent = document.getElementById("tab-student");
  const tabStaff = document.getElementById("tab-staff");
  const roleTablist = tabStudent?.parentElement;
  const studentForm = document.getElementById("login-form");
  const staffForm = document.getElementById("staff-login-form");

  const setActiveTab = (role) => {
    if (role === "staff" && Store.getUser()) {
      return;
    }
    const isStaff = role === "staff";
    tabStudent.setAttribute("aria-selected", String(!isStaff));
    tabStaff.setAttribute("aria-selected", String(isStaff));

    tabStudent.className = `py-2 px-3 rounded-lg button-sm transition-colors duration-300 ${
      !isStaff ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
    }`;
    tabStaff.className = `py-2 px-3 rounded-lg button-sm transition-colors duration-300 ${
      isStaff ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
    }`;

    studentForm.classList.toggle("hidden", isStaff);
    staffForm.classList.toggle("hidden", !isStaff);
  };

  if (existingStudent && roleTablist) {
    // Once a student is logged in, hide Canteen Staff login until they log out
    roleTablist.classList.add("hidden");
  } else {
    tabStudent.addEventListener("click", () => setActiveTab("student"));
    tabStaff.addEventListener("click", () => setActiveTab("staff"));

    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "staff") {
      setActiveTab("staff");
    }
  }

  // Student form submit
  const studentErrorBox = document.getElementById("login-error");
  const studentErrorText = document.getElementById("login-error-text");

  studentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    studentErrorBox.classList.add("hidden");

    const name = document.getElementById("student-name").value.trim();
    const studentId = document.getElementById("student-id").value.trim();

    if (name.length < 2) {
      studentErrorText.textContent = "Enter your full name to continue.";
      studentErrorBox.classList.remove("hidden");
      document.getElementById("student-name").focus();
      return;
    }

    if (studentId.length < 3) {
      studentErrorText.textContent = "Enter a valid student ID with at least 3 characters.";
      studentErrorBox.classList.remove("hidden");
      document.getElementById("student-id").focus();
      return;
    }

    Store.setUser(name, studentId);
    window.location.href = "index.html";
  });

  // Staff form submit
  const staffErrorBox = document.getElementById("staff-login-error");
  const staffErrorText = document.getElementById("staff-login-error-text");

  staffForm.addEventListener("submit", (e) => {
    e.preventDefault();
    staffErrorBox.classList.add("hidden");

    const name = document.getElementById("staff-name").value.trim();
    const staffId = document.getElementById("staff-id").value.trim();

    if (name.length < 2) {
      staffErrorText.textContent = "Enter your staff name to continue.";
      staffErrorBox.classList.remove("hidden");
      document.getElementById("staff-name").focus();
      return;
    }

    if (staffId.length < 3) {
      staffErrorText.textContent = "Enter a valid staff ID with at least 3 characters.";
      staffErrorBox.classList.remove("hidden");
      document.getElementById("staff-id").focus();
      return;
    }

    Store.setStaff(name, staffId);
    window.location.href = "admin.html";
  });
});
