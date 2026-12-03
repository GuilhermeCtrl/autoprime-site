/* =========================================================
   dashboard.js — painel Kanban do OficinaFlow
   ========================================================= */

const STATUSES = window.AutoPrimeDB
  ? window.AutoPrimeDB.TICKET_STATUSES
  : ["Novo", "Contato Feito", "Aguardando Veículo", "Em Diagnóstico", "Proposta Enviada", "Em Serviço", "Finalizado"];

/** Dados de demonstração — usados só quando o Supabase não está configurado. */
const DEMO_TICKETS = [
  { id: "demo-1", nome: "João Silva", telefone: "(11) 99999-9999", email: "", marca: "Ford", modelo: "Focus", ano: "2011", motor: "2.0", cambio: "Automático", quilometragem: "168.000 km", sintomas: ["Volante pesado"], descricao: "Volante pesado desde ontem, luz de assistência acesa no painel.", urgencia: "hoje", status: "Novo", created_at: new Date().toISOString() },
  { id: "demo-2", nome: "Marcos Andrade", telefone: "(12) 98888-7777", email: "marcos@email.com", marca: "Chevrolet", modelo: "Onix", ano: "2019", motor: "1.0", cambio: "Manual", quilometragem: "62.000 km", sintomas: ["Freio fazendo barulho"], descricao: "Chiado ao frear em baixa velocidade.", urgencia: "agendar", status: "Contato Feito", created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: "demo-3", nome: "Juliana Prado", telefone: "(11) 97777-6666", email: "", marca: "Honda", modelo: "Civic", ano: "2016", motor: "2.0", cambio: "CVT", quilometragem: "98.000 km", sintomas: ["Ar-condicionado não gela"], descricao: "Ar parou de gelar de uma hora para outra.", urgencia: "agendar", status: "Aguardando Veículo", created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: "demo-4", nome: "Renato Souza", telefone: "(12) 96666-5555", email: "", marca: "Volkswagen", modelo: "Gol", ano: "2014", motor: "1.6", cambio: "Manual", quilometragem: "140.000 km", sintomas: ["Barulho na suspensão"], descricao: "Barulho ao passar em lombada, lado direito.", urgencia: "hoje", status: "Em Diagnóstico", created_at: new Date(Date.now() - 3 * 86400000).toISOString() },
  { id: "demo-5", nome: "Camila Torres", telefone: "(11) 95555-4444", email: "camila@email.com", marca: "Toyota", modelo: "Corolla", ano: "2020", motor: "2.0", cambio: "CVT", quilometragem: "45.000 km", sintomas: ["Luz da injeção acesa"], descricao: "Luz acesa fixa há 3 dias, sem perda de desempenho perceptível.", urgencia: "agendar", status: "Proposta Enviada", created_at: new Date(Date.now() - 4 * 86400000).toISOString() },
  { id: "demo-6", nome: "Eduardo Lima", telefone: "(12) 94444-3333", email: "", marca: "Fiat", modelo: "Argo", ano: "2018", motor: "1.3", cambio: "Manual", quilometragem: "80.000 km", sintomas: ["Revisão completa"], descricao: "Revisão antes de viagem longa.", urgencia: "agendar", status: "Em Serviço", created_at: new Date(Date.now() - 5 * 86400000).toISOString() },
  { id: "demo-7", nome: "Patrícia Nunes", telefone: "(11) 93333-2222", email: "", marca: "Hyundai", modelo: "HB20", ano: "2017", motor: "1.6", cambio: "Automático", quilometragem: "110.000 km", sintomas: ["Carro não liga"], descricao: "Carro não ligou hoje de manhã, só clique ao girar a chave.", urgencia: "emergencia", status: "Finalizado", created_at: new Date(Date.now() - 6 * 86400000).toISOString() }
];

const board = {
  tickets: [],
  filterText: "",
  filterStatus: "",
  sort: "recent",
  isDemo: false,
  unsubscribe: null
};

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.round(hours / 24);
  return `há ${days}d`;
}

function isToday(iso) {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

/* ---------------------------------------------------------
   Data loading
   --------------------------------------------------------- */
async function loadTickets() {
  if (!window.AutoPrimeDB || !window.AutoPrimeDB.isSupabaseConfigured) {
    board.isDemo = true;
    board.tickets = DEMO_TICKETS.slice();
    return;
  }
  const { data, error } = await window.AutoPrimeDB.TicketsAPI.list();
  if (error) {
    console.error("Erro ao carregar tickets:", error.message);
    board.tickets = [];
    return;
  }
  board.tickets = data;
}

async function moveTicket(id, newStatus) {
  const ticket = board.tickets.find(t => String(t.id) === String(id));
  if (!ticket) return;
  const previousStatus = ticket.status;
  ticket.status = newStatus; // atualização otimista
  renderBoard();

  if (board.isDemo) return;
  const { error } = await window.AutoPrimeDB.TicketsAPI.updateStatus(id, newStatus);
  if (error) {
    ticket.status = previousStatus; // desfaz se o Supabase recusar
    renderBoard();
    alert("Não foi possível mover o ticket: " + error.message);
  }
}

/* ---------------------------------------------------------
   Rendering
   --------------------------------------------------------- */
function getFilteredTickets() {
  let list = board.tickets.slice();
  if (board.filterStatus) list = list.filter(t => t.status === board.filterStatus);
  if (board.filterText) {
    const q = board.filterText.toLowerCase();
    list = list.filter(t =>
      (t.nome || "").toLowerCase().includes(q) ||
      (t.telefone || "").toLowerCase().includes(q) ||
      (t.marca || "").toLowerCase().includes(q) ||
      (t.modelo || "").toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => {
    const da = new Date(a.created_at).getTime();
    const db = new Date(b.created_at).getTime();
    return board.sort === "recent" ? db - da : da - db;
  });
  return list;
}

function renderStats() {
  const el = document.getElementById("dfStats");
  if (!el) return;
  const all = board.tickets;
  const today = all.filter(t => isToday(t.created_at)).length;
  const novos = all.filter(t => t.status === "Novo").length;
  const andamento = all.filter(t => !["Novo", "Finalizado"].includes(t.status)).length;
  const finalizados = all.filter(t => t.status === "Finalizado").length;
  const items = [
    ["Tickets hoje", today],
    ["Novos", novos],
    ["Em andamento", andamento],
    ["Finalizados", finalizados]
  ];
  el.innerHTML = items.map(([label, num]) => `
    <div class="df-stat"><div class="num">${num}</div><div class="label">${label}</div></div>
  `).join("");
}

function symptomVariant(s) {
  const t = (s || "").toLowerCase();
  if (/freio|vibra/.test(t)) return "t-red";
  if (/luz|inje|bateria|liga/.test(t)) return "t-blue";
  if (/motor|superaq|óleo|oleo/.test(t)) return "t-amber";
  if (/ar-cond|ar cond/.test(t)) return "t-cyan";
  if (/volante|suspens|dire/.test(t)) return "t-purple";
  return "t-gray";
}

function initials(name) {
  return (name || "?").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function ticketCardHtml(t) {
  const urgencyLabel = { hoje: "Hoje", emergencia: "Emergência" }[t.urgencia];
  const vehicle = [t.marca, t.modelo, t.ano].filter(Boolean).join(" · ");
  const sintomas = t.sintomas || [];
  const tags = sintomas.slice(0, 2).map(s => `<span class="df-tag ${symptomVariant(s)}">${escapeHtml(s)}</span>`).join("")
    + (sintomas.length > 2 ? `<span class="df-tag t-gray">+${sintomas.length - 2}</span>` : "");
  return `
    <div class="df-card" draggable="true" data-id="${t.id}">
      ${tags ? `<div class="df-tags">${tags}</div>` : ""}
      <div class="df-card-top">
        <div>
          <div class="df-card-name">${escapeHtml(t.nome)}</div>
          <div class="df-card-phone">${escapeHtml(t.telefone)}</div>
        </div>
        ${urgencyLabel ? `<span class="df-urgency-pill ${t.urgencia}">${urgencyLabel}</span>` : ""}
      </div>
      <div class="df-card-vehicle">${escapeHtml(vehicle)}</div>
      ${t.descricao ? `<div class="df-card-desc">${escapeHtml(t.descricao)}</div>` : ""}
      <div class="df-card-foot">
        <span class="df-avatar" title="${escapeHtml(t.nome)}">${escapeHtml(initials(t.nome))}</span>
        <span class="df-card-date">${timeAgo(t.created_at)}</span>
      </div>
    </div>
  `;
}

function snapshotRects() {
  const m = new Map();
  document.querySelectorAll(".df-card").forEach(c => m.set(c.dataset.id, c.getBoundingClientRect()));
  return m;
}

function playFlip(before) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".df-card").forEach((c, i) => {
    const old = before.get(c.dataset.id);
    if (old) {
      const now = c.getBoundingClientRect();
      const dx = old.left - now.left, dy = old.top - now.top;
      if (dx || dy) {
        c.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
          { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }
        );
      }
    } else {
      c.animate(
        [{ opacity: 0, transform: "translateY(8px) scale(.97)" }, { opacity: 1, transform: "none" }],
        { duration: 350, delay: Math.min(i, 12) * 40, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }
      );
    }
  });
}

function renderBoard() {
  const el = document.getElementById("dfBoard");
  if (!el) return;
  const before = snapshotRects();
  const filtered = getFilteredTickets();

  el.innerHTML = STATUSES.map(status => {
    const items = filtered.filter(t => t.status === status);
    return `
      <div class="df-column" data-status="${status}">
        <div class="df-column-head">
          <span>${status}</span>
          <span class="df-column-count">${items.length}</span>
        </div>
        <div class="df-column-body" data-status="${status}">
          <div class="df-drop-indicator"></div>
          ${items.length ? items.map(ticketCardHtml).join("") : `<div class="df-column-empty">Sem tickets</div>`}
        </div>
      </div>
    `;
  }).join("");

  const countEl = document.getElementById("dfCount");
  if (countEl) countEl.textContent = `${filtered.length} ticket(s)`;

  wireCardEvents();
  wireColumnDrop();
  renderStats();
  playFlip(before);
}

/* ---------------------------------------------------------
   Drag and drop (HTML5 nativo)
   --------------------------------------------------------- */
function wireCardEvents() {
  document.querySelectorAll(".df-card").forEach(card => {
    card.addEventListener("dragstart", (e) => {
      card.classList.add("dragging");
      e.dataTransfer.setData("text/plain", card.dataset.id);
      e.dataTransfer.effectAllowed = "move";
    });
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
    card.addEventListener("click", () => {
      window.location.href = `ticket.html?id=${encodeURIComponent(card.dataset.id)}`;
    });
  });
}

function wireColumnDrop() {
  document.querySelectorAll(".df-column").forEach(col => {
    col.addEventListener("dragover", (e) => {
      e.preventDefault();
      col.classList.add("drag-over");
    });
    col.addEventListener("dragleave", (e) => {
  if (!col.contains(e.relatedTarget)) col.classList.remove("drag-over");
});
    col.addEventListener("drop", (e) => {
      e.preventDefault();
      col.classList.remove("drag-over");
      const id = e.dataTransfer.getData("text/plain");
      const newStatus = col.dataset.status;
      moveTicket(id, newStatus);
    });
  });
}

/* ---------------------------------------------------------
   Filters
   --------------------------------------------------------- */
function wireFilters() {
  const search = document.getElementById("dfSearch");
  const statusSelect = document.getElementById("dfStatusFilter");
  const sortSelect = document.getElementById("dfSort");

  if (search) search.addEventListener("input", () => { board.filterText = search.value.trim(); renderBoard(); });
  if (statusSelect) {
    statusSelect.innerHTML = `<option value="">Todos os status</option>` + STATUSES.map(s => `<option value="${s}">${s}</option>`).join("");
    statusSelect.addEventListener("change", () => { board.filterStatus = statusSelect.value; renderBoard(); });
  }
  if (sortSelect) sortSelect.addEventListener("change", () => { board.sort = sortSelect.value; renderBoard(); });
}

/* ---------------------------------------------------------
   Realtime
   --------------------------------------------------------- */
function wireRealtime() {
  if (board.isDemo || !window.AutoPrimeDB) return;
  board.unsubscribe = window.AutoPrimeDB.TicketsAPI.subscribe((payload) => {
    if (payload.eventType === "INSERT") {
      board.tickets.unshift(payload.new);
    } else if (payload.eventType === "UPDATE") {
      const idx = board.tickets.findIndex(t => String(t.id) === String(payload.new.id));
      if (idx > -1) board.tickets[idx] = payload.new;
    }
    renderBoard();
  });
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
async function initDashboard() {
  const root = document.getElementById("dfRoot");
  root.innerHTML = `
    <header class="df-topbar">
      <div class="df-brand">
        <span class="df-brand-mark">OF</span>
        <span>OficinaFlow<small>PAINEL DO MECÂNICO</small></span>
      </div>
      <div class="df-topbar-actions">
        <span class="df-demo-badge" id="dfDemoBadge" style="display:none;">Modo demonstração</span>
        <a href="../index.html" class="df-btn">Ver site público</a>
        <a href="configuracoes.html" class="df-btn">Configurações</a>
        <button class="df-btn" id="dfLogout">Sair</button>
      </div>
    </header>
    <main class="df-shell">
      <div class="df-stats" id="dfStats"></div>
      <div class="df-filters">
        <input type="search" id="dfSearch" placeholder="Buscar por nome, telefone ou veículo...">
        <select id="dfStatusFilter"></select>
        <select id="dfSort">
          <option value="recent">Mais recentes</option>
          <option value="oldest">Mais antigos</option>
        </select>
        <span class="df-count" id="dfCount"></span>
      </div>
      <div class="df-board" id="dfBoard"></div>
    </main>
  `;

  document.getElementById("dfLogout").addEventListener("click", () => AuthGuard.signOut());
  if (board.isDemo) document.getElementById("dfDemoBadge").style.display = "inline-block";

  await Branding.load();
  Branding.applyTopbar();

  await loadTickets();
  wireFilters();
  renderBoard();
  wireRealtime();
}

document.addEventListener("DOMContentLoaded", () => {
  AuthGuard.require(() => {
    board.isDemo = !(window.AutoPrimeDB && window.AutoPrimeDB.isSupabaseConfigured);
    initDashboard();
  });
});
