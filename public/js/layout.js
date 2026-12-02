"use strict";

(() => {

  const scriptUrl = new URL(document.currentScript.src);
  const rootUrl = new URL("../../", scriptUrl);

  const includeUrl = (name) =>
    new URL(`includes/${name}.html`, rootUrl);

  function refreshIcons() {
    if (window.lucide?.createIcons) {
      window.lucide.createIcons();
    }
  }

  function showLoadingFailure(placeholder, error, name) {
    placeholder.dataset.layoutError = "true";
    placeholder.textContent =
      `Unable to load shared layout: ${name}`;

    placeholder.setAttribute("role", "alert");

    console.error(
      `Failed to load shared layout "${name}":`,
      error
    );
  }

  async function loadInclude(name) {

    const response = await fetch(
      includeUrl(name),
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} ${response.statusText}`
      );
    }

    const html = await response.text();

    return new DOMParser().parseFromString(
      html,
      "text/html"
    );
  }

  /* ========================================
     SIDEBAR ACTIVE LINKS
  ======================================== */

  function applyPageSpecificSidebarVariant(
    sidebarTemplate,
    variant
  ) {

    let activeSelector = null;

    /* TEACHER PAGES */

    if (variant?.startsWith("teacher-")) {

      activeSelector =
        `[data-layout-active="${CSS.escape(variant)}"]`;

    } else {

      /* STUDENT PAGES */

      switch (variant) {

        case "student-dashboard":

          activeSelector =
            '[data-layout-active="dashboard-home"]';

          sidebarTemplate
            .querySelector(activeSelector)
            ?.setAttribute("href", "#home");

          sidebarTemplate
            .querySelector(
              '[data-layout-active="dashboard-progress"]'
            )
            ?.setAttribute("href", "#progress");

          break;

        case "student-course-details":
        case "student-courses":

          activeSelector =
            '[data-layout-active="student-courses"]';

          break;

        case "student-browse-courses":

          activeSelector =
            '[data-layout-active="student-browse-courses"]';

          break;

        case "student-assessment":

          activeSelector =
            'a[href$="Student-assessment.html"]';

          break;

        case "student-ai":

          activeSelector =
            '[data-layout-active="ai-tutor"]';

          break;

        case "student-notifications":

          activeSelector =
            '[data-layout-active="student-notifications"]';

          break;

      }

    }

    if (activeSelector) {

      const activeLink =
        sidebarTemplate.querySelector(activeSelector);

      activeLink?.classList.add("active");

      activeLink?.setAttribute(
        "aria-current",
        "page"
      );

    }

  }

  /* ========================================
     LOAD SHARED LAYOUT
  ======================================== */

  async function injectLayouts() {

    const placeholders = Array.from(
      document.querySelectorAll("[data-layout]")
    );

    if (placeholders.length === 0) return;

    const includeNames = [
      ...new Set(
        placeholders.map(
          placeholder => placeholder.dataset.layout
        )
      )
    ];

    const includeDocuments = new Map();

    await Promise.all(
      includeNames.map(async name => {

        try {

          const includeDocument =
            await loadInclude(name);

          includeDocuments.set(
            name,
            includeDocument
          );

        } catch (error) {

          for (const placeholder of placeholders.filter(
            item => item.dataset.layout === name
          )) {

            showLoadingFailure(
              placeholder,
              error,
              name
            );

          }

          throw error;

        }

      })
    );

    for (const placeholder of placeholders) {

      const name = placeholder.dataset.layout;

      const variant =
        placeholder.dataset.layoutVariant;

      if (!includeDocuments.has(name)) continue;

      let templateId;

      /* NAVBAR */

      if (name === "navbar") {

        if (variant?.startsWith("teacher-")) {

          templateId =
            "teacher-topbar-template";

        } else if (variant === "student-ai") {

          templateId =
            "student-ai-topbar-template";

        } else if (variant?.startsWith("student-")) {

          templateId =
            "student-dashboard-topbar-template";

        } else {

          templateId =
            `${variant}-navbar-template`;

        }

      }

      /* SIDEBAR */

      else if (name === "sidebar") {

        templateId =
          variant?.startsWith("teacher-")

            ? "teacher-sidebar-template"

            : "student-sidebar-template";

      }

      /* FOOTER */

      else if (name === "footer") {

        templateId =
          variant?.startsWith("teacher")

            ? "student-footer-template"

            : `${variant}-footer-template`;

      }

      const template = templateId

        ? includeDocuments
          .get(name)
          .querySelector(
            `#${CSS.escape(templateId)}`
          )

        : null;

      if (!(template instanceof HTMLTemplateElement)) {

        const error = new Error(
          `Missing template "#${templateId}"`
        );

        showLoadingFailure(
          placeholder,
          error,
          name
        );

        throw error;

      }

      const fragment =
        template.content.cloneNode(true);

      const sidebar =
        fragment.querySelector(".sd-sidebar");

      if (sidebar && variant) {

        applyPageSpecificSidebarVariant(
          sidebar,
          variant
        );

      }

      placeholder.replaceWith(fragment);

    }

    refreshIcons();

    document.dispatchEvent(
      new CustomEvent("edu-layouts-ready")
    );

  }

  /* ========================================
     INITIALIZATION
  ======================================== */

  const ready = injectLayouts();

  window.eduLayouts = Object.freeze({
    ready
  });

  ready.catch(error => {

    console.error(
      "Shared layout initialization failed:",
      error
    );

    document.dispatchEvent(
      new CustomEvent(
        "edu-layouts-error",
        {
          detail: error
        }
      )
    );

  });

})();

/* =========================================
   SHARED TEACHER NAVBAR NOTIFICATIONS
========================================= */

(() => {

  const NOTIFICATIONS_KEY =
    "edusaas.teacher.notifications.v1";

  const ANNOUNCEMENTS_KEY =
    "edusaas.announcements.v1";

  const $ = id => document.getElementById(id);

  function readArray(key) {

    try {

      const data = JSON.parse(
        localStorage.getItem(key) || "[]"
      );

      return Array.isArray(data) ? data : [];

    } catch (error) {

      console.error(error);
      return [];

    }

  }

  function getNotifications() {

    const notifications = readArray(
      NOTIFICATIONS_KEY
    ).filter(item => item && item.type !== "announcement");

    const announcements = readArray(
      ANNOUNCEMENTS_KEY
    ).filter(Boolean).map(item => ({

      ...item,

      type: "announcement",

      read: true

    }));

    return [
      ...notifications,
      ...announcements
    ].sort((a, b) =>
      new Date(b.createdAt) -
      new Date(a.createdAt)
    );

  }

  function getIcon(type) {

    const icons = {

      announcement: "megaphone",

      enrollment: "users",

      assessment: "clipboard-check",

      submission: "file-check",

      material: "book-open",

      system: "bell"

    };

    return icons[type] || "bell";

  }

  function formatTime(value) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

      return "";

    }

    const minutes = Math.max(
      0,
      Math.floor(
        (Date.now() - date.getTime()) / 60000
      )
    );

    if (minutes < 1) return "Just now";

    if (minutes < 60) {

      return `${minutes} min ago`;

    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {

      return `${hours}h ago`;

    }

    return date.toLocaleDateString("en-US", {

      month: "short",

      day: "numeric"

    });

  }

  function refreshIcons() {

    window.lucide?.createIcons();

  }

  function setPopup(open) {

    const popup = $("teacherNotificationDropdown");

    const bell = $("teacherNotificationBtn");

    if (!popup || !bell) return;

    popup.hidden = !open;

    bell.setAttribute(
      "aria-expanded",
      String(open)
    );

  }

  function markAsRead(id) {

    try {

      const notifications =
        readArray(NOTIFICATIONS_KEY);

      notifications.forEach(item => {

        if (
          item &&
          String(item.id) === String(id)
        ) {

          item.read = true;

        }

      });

      localStorage.setItem(

        NOTIFICATIONS_KEY,

        JSON.stringify(notifications)

      );

      renderNotifications();

    } catch (error) {

      console.error(error);

    }

  }

  function markAllAsRead() {

    try {

      const notifications =
        readArray(NOTIFICATIONS_KEY);

      notifications.forEach(item => {

        if (item) item.read = true;

      });

      localStorage.setItem(

        NOTIFICATIONS_KEY,

        JSON.stringify(notifications)

      );

      renderNotifications();

    } catch (error) {

      console.error(error);

    }

  }

  function renderNotifications() {

    const notifications = getNotifications();

    const unread = notifications.filter(
      item => !item.read
    ).length;

    const badge = $("teacherNavUnread");

    if (badge) {

      badge.textContent = unread;

      badge.hidden = unread === 0;

    }

    const dot = $("teacherTopDot");

    if (dot) {

      dot.hidden = unread === 0;

    }

    const list = $("teacherDropdownList");

    if (!list) return;

    $("teacherDropdownUnread").textContent =

      unread === 0

        ? "You're all caught up!"

        : `${unread} unread notification${unread === 1 ? "" : "s"
        }`;

    $("teacherDropdownMarkRead").disabled =
      unread === 0;

    list.replaceChildren();

    if (!notifications.length) {

      const empty = document.createElement("p");

      empty.textContent = "No notifications yet.";

      empty.style.padding = "24px";

      empty.style.textAlign = "center";

      empty.style.fontSize = "13px";

      empty.style.color = "#64748B";

      list.append(empty);

      return;

    }

    notifications.slice(0, 5).forEach(item => {

      const row = document.createElement("button");

      row.type = "button";

      row.className = "teacher-popup-item";

      row.classList.toggle(
        "is-unread",
        !item.read
      );

      const iconBox =
        document.createElement("span");

      iconBox.className =
        "teacher-popup-icon";

      if (item.type === "announcement") {

        iconBox.classList.add(
          "is-announcement"
        );

      }

      const icon = document.createElement("i");

      icon.setAttribute(
        "data-lucide",
        getIcon(item.type)
      );

      iconBox.append(icon);

      const content =
        document.createElement("div");

      content.className =
        "teacher-popup-content";

      const title =
        document.createElement("strong");

      title.textContent =
        item.title || "Notification";

      const message =
        document.createElement("p");

      message.textContent =
        item.message || "";

      const time =
        document.createElement("small");

      time.textContent =
        formatTime(item.createdAt);

      content.append(
        title,
        message,
        time
      );

      row.append(iconBox, content);

      row.addEventListener("click", () => {

        if (!item.read) {

          markAsRead(item.id);

        }

        setPopup(false);

        if (item.courseId) {

          window.location.href =
            "MyCourses.html?courseId=" +
            encodeURIComponent(item.courseId);

        } else {

          window.location.href =
            "Notifications.html";

        }

      });

      list.append(row);

    });

    refreshIcons();

  }

  function initialize() {

    if (!document.body.classList.contains("teacher-dashboard")) {
      return;
    }

    const bell = $("teacherNotificationBtn");

    const popup = $("teacherNotificationDropdown");

    if (!bell || !popup) return;

    /* Keep the bell hidden on Notifications page */

    if (
      document.body.classList.contains(
        "teacher-notifications-page"
      )
    ) {

      bell.closest(
        ".sd-notification-wrapper"
      ).hidden = true;

      return;

    }

    const wrapper = bell.closest(
      ".sd-notification-wrapper"
    );

    if (!wrapper) return;

    bell.addEventListener("click", () => {

      renderNotifications();

      setPopup(popup.hidden);

    });

    $("teacherCloseNotifications")
      ?.addEventListener("click", () => {

        setPopup(false);

        bell.focus();

      });

    $("teacherDropdownMarkRead")
      ?.addEventListener(
        "click",
        markAllAsRead
      );

    document.addEventListener("click", event => {

      if (!wrapper.contains(event.target)) {

        setPopup(false);

      }

    });

    document.addEventListener("keydown", event => {

      if (
        event.key === "Escape" &&
        !popup.hidden
      ) {

        setPopup(false);

        bell.focus();

      }

    });

    window.addEventListener("storage", event => {

      if (

        event.key === NOTIFICATIONS_KEY ||

        event.key === ANNOUNCEMENTS_KEY ||

        event.key === null

      ) {

        renderNotifications();

      }

    });

    window.addEventListener(
      "pageshow",
      renderNotifications
    );

    renderNotifications();

  }

  window.eduLayouts?.ready

    .then(initialize)

    .catch(error => {

      console.error(
        "Teacher notifications initialization failed:",
        error
      );

    });

})();
