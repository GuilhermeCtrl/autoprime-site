/* branding.js — nome e logo da oficina logada (compartilhado pelo painel) */
const Branding = (() => {
  const state = { workshop: null };

  const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const initials = (name) =>
    (name || "OF").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  async function load() {
    if (!window.AutoPrimeDB || !window.AutoPrimeDB.isSupabaseConfigured) {
      state.workshop = { id: "demo", name: "AutoPrime Mecânica", logo_url: null, demo: true };
      return state.workshop;
    }
    try {
      const { data, error } = await window.AutoPrimeDB.WorkshopAPI.getCurrent();
      if (error) console.warn("Branding: não foi possível carregar a oficina —", error.message);
      state.workshop = data || null;
    } catch (e) {
      console.warn("Branding: erro inesperado —", e);
      state.workshop = null;
    }
    return state.workshop;
  }

  /** Troca a marca do topo (.df-brand) pela da oficina. */
  function applyTopbar() {
    const w = state.workshop;
    const brand = document.querySelector(".df-brand");
    if (!w || !brand) return;
    const mark = w.logo_url
      ? `<img class="df-brand-logo" src="${esc(w.logo_url)}" alt="${esc(w.name)}">`
      : `<span class="df-brand-mark">${esc(initials(w.name))}</span>`;
    brand.innerHTML = `${mark}<span>${esc(w.name)}<small>OFICINAFLOW</small></span>`;
  }

  /** Cabeçalho HTML para a proposta impressa. */
  function printHeaderHtml() {
    const w = state.workshop;
    if (!w) return "";
    return w.logo_url
      ? `<img src="${esc(w.logo_url)}" alt="${esc(w.name)}" style="max-height:64px;max-width:220px;object-fit:contain;">`
      : `<div style="font-size:22px;font-weight:700;">${esc(w.name)}</div>`;
  }

  return {
    load, applyTopbar, printHeaderHtml, initials, esc,
    get current() { return state.workshop; },
    set current(w) { state.workshop = w; },
  };
})();
