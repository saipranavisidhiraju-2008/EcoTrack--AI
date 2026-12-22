/* ==========================================================================
   EcoTrack AI — UI Helpers, Icons, Illustrations & Notifications
   ========================================================================== */

window.EcoUI = (function () {
  const ICONS = {
    leaf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
    dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    car: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
    food: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`,
    bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    recycle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/><path d="M11 19h8.2a1.8 1.8 0 0 0 1.55-.89 1.78 1.78 0 0 0 0-1.78l-1.4-2.33"/><path d="m14 16-3 3 3 3"/><path d="M8.293 13.596 7.196 9.5 3.1 10.598"/><path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843"/><path d="m13.378 9.633 4.096 1.098 1.097-4.096"/></svg>`,
    sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`,
    history: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
    bulb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    printer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
    bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
    bookmarkFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
    target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
    trendDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>`,
    trendUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`
  };

  function icon(name) {
    return ICONS[name] || ICONS.leaf;
  }

  function categoryIcon(category) {
    const map = { transport: "car", food: "food", electricity: "bolt", waste: "recycle" };
    return icon(map[category] || "leaf");
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Bespoke nature-themed SVG illustration for the dashboard hero
  const HERO_ILLUSTRATION = `
    <svg viewBox="0 0 280 210" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="145" cy="104" r="78" fill="rgba(255,255,255,0.14)"/>
      <circle cx="145" cy="104" r="58" fill="rgba(187,247,208,0.22)"/>
      <!-- Planet Earth -->
      <circle cx="145" cy="108" r="48" fill="#34d399"/>
      <path d="M111 94c10-6 21 0 26 9 4 7-3 15 2 22 4 5 12 4 17 11 4 6 2 13-1 19-28 0-48-22-48-48 0-4 2-9 4-13Z" fill="#059669"/>
      <path d="M158 64c16 5 29 18 33 35-8-2-15 3-20-2-6-6-2-14-9-19-5-4-8-9-4-14Z" fill="#059669"/>
      <path d="M167 116c9-3 19 1 24 8-3 14-12 25-25 30-2-10 3-17-3-23-4-4-2-12 4-15Z" fill="#047857"/>
      <!-- Soft clouds -->
      <rect x="86" y="88" width="38" height="10" rx="5" fill="rgba(255,255,255,0.82)"/>
      <rect x="166" y="128" width="42" height="10" rx="5" fill="rgba(255,255,255,0.72)"/>
      <!-- Orbit Ring -->
      <ellipse cx="145" cy="108" rx="84" ry="26" transform="rotate(-14 145 108)" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-dasharray="6 6"/>
      <!-- Little Trees on top -->
      <g transform="translate(132,36)">
        <rect x="11" y="18" width="4" height="10" rx="2" fill="#78350f"/>
        <circle cx="13" cy="12" r="10" fill="#dcfce7"/>
        <circle cx="8" cy="14" r="6" fill="#86efac"/>
        <circle cx="18" cy="14" r="6" fill="#4ade80"/>
      </g>
      <!-- Wind turbine left -->
      <g transform="translate(52,110)">
        <rect x="14" y="20" width="3.5" height="44" rx="1.5" fill="rgba(255,255,255,0.85)"/>
        <circle cx="15.8" cy="20" r="3.5" fill="#fff"/>
        <path d="M15.8 20L15.8 2M15.8 20L2 29M15.8 20L29 29" stroke="#ecfdf5" stroke-width="3" stroke-linecap="round"/>
      </g>
      <!-- Floating Leaf right -->
      <g transform="translate(205,52) rotate(18)">
        <path d="M2 26C2 10 14 2 28 2c0 14-8 26-24 26Z" fill="#bbf7d0"/>
        <path d="M4 26C10 18 16 12 24 6" stroke="#15803d" stroke-width="2" stroke-linecap="round"/>
      </g>
      <!-- Tiny Sparkles -->
      <circle cx="72" cy="56" r="3.5" fill="#fde68a"/>
      <circle cx="222" cy="138" r="3" fill="#a7f3d0"/>
      <circle cx="96" cy="166" r="2.5" fill="#ffffff"/>
    </svg>
  `;

  const EMPTY_ILLUSTRATION = `
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="52" fill="#f0fdf4"/>
      <circle cx="60" cy="60" r="38" fill="#dcfce7"/>
      <path d="M60 88V50" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>
      <path d="M60 66C44 66 36 55 36 42c13 0 24 8 24 24Z" fill="#4ade80"/>
      <path d="M60 56c16 0 24-11 24-24-13 0-24 8-24 24Z" fill="#16a34a"/>
      <ellipse cx="60" cy="88" rx="22" ry="6" fill="#bbf7d0"/>
    </svg>
  `;

  // Toast notifications
  function showToast(message, type = "success", duration = 3200) {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    const symbol = type === "success" ? icon("check") : type === "error" ? icon("close") : icon("sparkles");
    toast.innerHTML = `<span style="width:18px;height:18px;flex-shrink:0;display:flex;">${symbol}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(18px)";
      toast.style.transition = "all 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  // Shared modal helper
  function openModal({ title, bodyHtml, footerHtml = "", size = "" }) {
    const overlay = document.getElementById("appModalOverlay");
    const modal = document.getElementById("appModal");
    const titleEl = document.getElementById("appModalTitle");
    const bodyEl = document.getElementById("appModalBody");
    const footerEl = document.getElementById("appModalFooter");

    modal.className = `modal ${size}`;
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml || `<button type="button" class="btn btn-secondary" data-close-modal>Close</button>`;
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
    setTimeout(() => {
      const firstInput = bodyEl.querySelector("input, select, textarea");
      if (firstInput) firstInput.focus();
    }, 30);
  }

  function closeModal() {
    const overlay = document.getElementById("appModalOverlay");
    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  return {
    icon,
    categoryIcon,
    escapeHtml,
    HERO_ILLUSTRATION,
    EMPTY_ILLUSTRATION,
    showToast,
    openModal,
    closeModal
  };
})();
