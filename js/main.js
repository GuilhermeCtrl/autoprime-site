/* =========================================================
   AUTOPRIME MECÂNICA — main.js
   To reuse this template for another workshop, edit only the
   BUSINESS object below (plus the brand name/colors in the HTML/CSS).
   ========================================================= */

const BUSINESS = {
  name: "AutoPrime Mecânica",
  whatsapp: "5512997380142", // digits only, with country + area code
  phoneDisplay: "(12) 99738-0142",
  address: "Av. Fictícia, 1234 — Bairro Central, São Paulo - SP",
  hours: "Seg a Sex: 08h–18h · Sáb: 08h–13h",
  defaultWhatsMessage: "Olá! Gostaria de falar sobre o meu carro.",
};

/* ---------------------------------------------------------
   Content data (services, differentiators, reviews, gallery, faq)
   --------------------------------------------------------- */
const ICONS = {
  oil: '<path d="M12 2C12 2 5 11 5 15a7 7 0 0 0 14 0c0-4-7-13-7-13z"/>',
  brake:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><line x1="12" y1="4" x2="12" y2="6.5"/><line x1="12" y1="17.5" x2="12" y2="20"/><line x1="4" y1="12" x2="6.5" y2="12"/><line x1="17.5" y1="12" x2="20" y2="12"/>',
  suspension: '<path d="M8 2v2.4l4 1.8-4 1.8 4 1.8-4 1.8 4 1.8-4 1.8v2.6"/>',
  steering:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><line x1="12" y1="6" x2="12" y2="10"/><line x1="7.8" y1="15.5" x2="10.2" y2="13.3"/><line x1="16.2" y1="15.5" x2="13.8" y2="13.3"/>',
  clutch: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><line x1="9.5" y1="2" x2="9.5" y2="7"/><line x1="14.5" y1="2" x2="14.5" y2="7"/><line x1="9.5" y1="17" x2="9.5" y2="22"/><line x1="14.5" y1="17" x2="14.5" y2="22"/><line x1="2" y1="9.5" x2="7" y2="9.5"/><line x1="2" y1="14.5" x2="7" y2="14.5"/><line x1="17" y1="9.5" x2="22" y2="9.5"/><line x1="17" y1="14.5" x2="22" y2="14.5"/>',
  snow: '<line x1="12" y1="2" x2="12" y2="22"/><line x1="4.5" y1="7" x2="19.5" y2="17"/><line x1="4.5" y1="17" x2="19.5" y2="7"/>',
  wave: '<path d="M2 12h4l2-7 3 14 2-9 2 5h7"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>',
  scale:
    '<line x1="12" y1="3" x2="12" y2="21"/><path d="M4 7h6M4 7l-2.4 5a3 3 0 0 0 6.8 0z"/><path d="M14 7h6M14 7l-2.4 5a3 3 0 0 0 6.8 0z"/><line x1="6" y1="21" x2="18" y2="21"/>',
  battery:
    '<rect x="3" y="8" width="16" height="9" rx="1.5"/><line x1="21" y1="11" x2="21" y2="14"/><line x1="7" y1="8" x2="7" y2="6"/><line x1="13" y1="8" x2="13" y2="6"/>',
  wrench:
    '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.8 2.8-2-2z"/>',
  bolt: '<path d="M13 2 3 14h7l-1 8 10-12h-7z"/>',
  doc: '<rect x="4" y="3" width="13" height="17" rx="1.5"/><circle cx="17" cy="17" r="3.5"/><line x1="19.5" y1="19.5" x2="22" y2="22"/>',
  shieldCheck:
    '<path d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
  ribbon: '<circle cx="12" cy="9" r="6"/><path d="M9 14l-2 7 5-3 5 3-2-7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>',
  building:
    '<rect x="4" y="3" width="16" height="18"/><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>',
  lift: '<line x1="8" y1="3" x2="8" y2="21"/><path d="M5 6l3-3 3 3"/><line x1="16" y1="3" x2="16" y2="21"/><path d="M13 18l3 3 3-3"/>',
  engine:
    '<rect x="3" y="8" width="14" height="9" rx="1"/><rect x="17" y="11" width="4" height="4"/><line x1="6" y1="8" x2="6" y2="5"/><line x1="10" y1="8" x2="10" y2="5"/><line x1="14" y1="8" x2="14" y2="5"/>',
};

function icon(name, size = 24) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ""}</svg>`;
}

const SERVICES = [
  [
    "oil",
    "Troca de óleo",
    "Óleo e filtro trocados com o produto correto para o seu motor.",
  ],
  [
    "brake",
    "Freios",
    "Pastilhas, discos e fluido revisados para uma frenagem segura.",
  ],
  [
    "suspension",
    "Suspensão",
    "Amortecedores, molas e batentes — fim dos barulhos na estrada.",
  ],
  [
    "steering",
    "Direção",
    "Diagnóstico de direção hidráulica e elétrica, do leve ao pesado.",
  ],
  ["clutch", "Embreagem", "Kit de embreagem e volante bimassa com garantia."],
  [
    "chip",
    "Injeção eletrônica",
    "Leitura de módulos e ajuste fino da injeção.",
  ],
  [
    "snow",
    "Ar-condicionado",
    "Recarga de gás, higienização e reparo de compressor.",
  ],
  [
    "wave",
    "Diagnóstico eletrônico",
    "Scanner automotivo para ler todos os códigos de falha.",
  ],
  [
    "target",
    "Alinhamento",
    "Geometria das rodas ajustada para rodar reto e sem desgaste.",
  ],
  [
    "scale",
    "Balanceamento",
    "Rodas balanceadas para acabar com a vibração no volante.",
  ],
  [
    "battery",
    "Bateria",
    "Teste de carga e troca com descarte correto da usada.",
  ],
  [
    "wrench",
    "Revisão completa",
    "Checklist de mais de 40 itens antes de qualquer viagem.",
  ],
];

const DIFFERENTIALS = [
  [
    "bolt",
    "Atendimento rápido",
    "Resposta em minutos e agendamento no mesmo dia quando possível.",
  ],
  [
    "doc",
    "Orçamento transparente",
    "Você aprova cada item antes de qualquer serviço ser iniciado.",
  ],
  [
    "shieldCheck",
    "Peças de qualidade",
    "Somente peças originais ou equivalentes homologados.",
  ],
  [
    "ribbon",
    "Garantia dos serviços",
    "Toda mão de obra e peça trocada sai com garantia por escrito.",
  ],
  [
    "wave",
    "Diagnóstico eletrônico",
    "Scanner de última geração antes de qualquer orçamento fechado.",
  ],
  [
    "user",
    "Profissionais especializados",
    "Equipe certificada e em constante atualização técnica.",
  ],
];

const REVIEWS = [
  [
    "Marcos Andrade",
    5,
    "Levei meu Focus com problema na direção elétrica e resolveram rapidamente.",
  ],
  [
    "Juliana Prado",
    5,
    "Orçamento chegou certinho no WhatsApp antes mesmo de eu levar o carro.",
  ],
  [
    "Renato Souza",
    4,
    "Suspensão parou de fazer barulho no mesmo dia. Atendimento honesto.",
  ],
  [
    "Camila Torres",
    5,
    "Diagnóstico eletrônico encontrou um problema que outra oficina não viu.",
  ],
  [
    "Eduardo Lima",
    5,
    "Fiz a revisão completa antes de uma viagem longa, correu tudo tranquilo.",
  ],
];

const GALLERY = [
  ["building", "Oficina"],
  ["lift", "Elevador"],
  ["user", "Mecânicos"],
  ["engine", "Motores"],
  ["oil", "Troca de óleo"],
  ["suspension", "Suspensão"],
];

const FAQ = [
  [
    "Quanto custa um diagnóstico?",
    "O diagnóstico eletrônico inicial é usado para montar o orçamento e é informado antes de qualquer cobrança — sem surpresas.",
  ],
  [
    "Vocês trabalham com câmbio automático?",
    "Sim, atendemos automático, CVT, automatizado e manual, com equipamento próprio para cada tipo.",
  ],
  [
    "Fazem revisão?",
    "Fazemos revisão completa com checklist de mais de 40 itens, ideal antes de viagens.",
  ],
  [
    "Tem garantia?",
    "Toda peça e serviço executado sai com garantia por escrito, com prazo informado na nota.",
  ],
  [
    "Quanto tempo demora?",
    "Depende do serviço: itens simples saem no mesmo dia; o prazo exato vem junto com o orçamento.",
  ],
];

const SYMPTOMS = [
  "Volante pesado",
  "Freio fazendo barulho",
  "Luz da bateria acesa",
  "Luz da injeção acesa",
  "Motor falhando",
  "Superaquecimento",
  "Ar-condicionado não gela",
  "Barulho na suspensão",
  "Vazamento de óleo",
  "Carro não liga",
  "Bateria descarregando",
  "Vibração ao frear",
  "Outro",
];

/* ---------------------------------------------------------
   WhatsApp link helpers
   --------------------------------------------------------- */
function waLink(message) {
  return `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;
}

function applyBusinessInfo() {
  document
    .querySelectorAll(
      "#headerWhats, #headerWhatsMobile, #heroWhats, #floatWhats",
    )
    .forEach((el) => {
      el.href = waLink(BUSINESS.defaultWhatsMessage);
    });
  const footPhone = document.getElementById("footPhone");
  const footWhats = document.getElementById("footWhats");
  const footHours = document.getElementById("footHours");
  const footAddress = document.getElementById("footAddress");
  if (footPhone) footPhone.textContent = BUSINESS.phoneDisplay;
  if (footWhats) {
    footWhats.textContent = "WhatsApp: " + BUSINESS.phoneDisplay;
    footWhats.href = waLink(BUSINESS.defaultWhatsMessage);
  }
  if (footHours) footHours.textContent = BUSINESS.hours;
  if (footAddress) footAddress.textContent = BUSINESS.address;
}

/* ---------------------------------------------------------
   Boot sequence lines (hero)
   --------------------------------------------------------- */
function typeBootLines() {
  const el = document.getElementById("bootLines");
  if (!el) return;
  const lines = [
    "SISTEMA_DIAGNOSTICO: ONLINE",
    "SENSORES: OK · OFICINA: PRONTA",
  ];
  let li = 0,
    ci = 0;
  el.innerHTML = '<span class="txt"></span><span class="caret"></span>';
  const txt = el.querySelector(".txt");
  function step() {
    if (li >= lines.length) return;
    const current = lines[li];
    if (ci <= current.length) {
      txt.textContent = current.slice(0, ci);
      ci++;
      setTimeout(step, 26);
    } else {
      li++;
      ci = 0;
      if (li < lines.length) setTimeout(step, 500);
    }
  }
  step();
}

/* ---------------------------------------------------------
   Gauge ticks + live-ish readouts
   --------------------------------------------------------- */
function drawGaugeTicks() {
  const g = document.getElementById("gaugeTicks");
  if (!g) return;
  const cx = 210,
    cy = 210,
    rOuter = 170,
    rInnerMinor = 155,
    rInnerMajor = 146;
  const total = 48;
  let svg = "";
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const major = i % 4 === 0;
    const rInner = major ? rInnerMajor : rInnerMinor;
    const x1 = cx + rOuter * Math.cos(angle);
    const y1 = cy + rOuter * Math.sin(angle);
    const x2 = cx + rInner * Math.cos(angle);
    const y2 = cy + rInner * Math.sin(angle);
    svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" opacity="${major ? 0.9 : 0.4}"/>`;
  }
  g.innerHTML = svg;
}

function animateReadouts() {
  const rpm = document.getElementById("gRpm");
  const temp = document.getElementById("gTemp");
  const volt = document.getElementById("gVolt");
  if (!rpm) return;
  function tick() {
    rpm.textContent = 800 + Math.round(Math.random() * 400) + " rpm";
    temp.textContent = 88 + Math.round(Math.random() * 4) + "°C";
    volt.textContent = (12.4 + Math.random() * 0.5).toFixed(1) + "V";
  }
  tick();
  setInterval(tick, 1800);
}

/* ---------------------------------------------------------
   Render: services / differentials / reviews / gallery / faq
   --------------------------------------------------------- */
function renderServices() {
  const grid = document.getElementById("serviceGrid");
  if (!grid) return;
  grid.innerHTML = SERVICES.map(
    ([ic, title, desc]) => `
    <button type="button" class="service-card">
      <div class="toggle-row">
        <span class="icon">${icon(ic, 26)}</span>
        <span class="plus">+</span>
      </div>
      <h3>${title}</h3>
      <p class="desc">${desc}</p>
    </button>
  `,
  ).join("");
  grid.querySelectorAll(".service-card").forEach((card) => {
    card.addEventListener("click", () => card.classList.toggle("open"));
  });
}

function renderDifferentials() {
  const grid = document.getElementById("diffGrid");
  if (!grid) return;
  grid.innerHTML = DIFFERENTIALS.map(
    ([ic, title, desc]) => `
    <div class="diff-card reveal">
      <span class="icon">${icon(ic, 26)}</span>
      <h3>${title}</h3>
      <p>${desc}</p>
    </div>
  `,
  ).join("");
}

function renderReviews() {
  const strip = document.getElementById("reviewStrip");
  if (!strip) return;
  strip.innerHTML = REVIEWS.map(
    ([name, stars, text]) => `
    <div class="review-card">
      <div class="review-top">
        <div class="review-avatar">${name.charAt(0)}</div>
        <div>
          <div class="review-name">${name}</div>
          <div class="review-stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</div>
        </div>
      </div>
      <p class="review-text">"${text}"</p>
    </div>
  `,
  ).join("");
}

function renderGallery() {
  const grid = document.getElementById("galleryGrid");
  if (!grid) return;
  grid.innerHTML = GALLERY.map(
    ([ic, label]) => `
    <div class="gallery-item reveal">
      ${icon(ic, 40)}
      <span class="label">${label}</span>
    </div>
  `,
  ).join("");
}

function renderFaq() {
  const list = document.getElementById("faqList");
  if (!list) return;
  list.innerHTML = FAQ.map(
    ([q, a]) => `
    <div class="faq-item">
      <button type="button" class="faq-q"><span>${q}</span><span class="plus">+</span></button>
      <div class="faq-a"><p>${a}</p></div>
    </div>
  `,
  ).join("");
  list.querySelectorAll(".faq-item").forEach((item) => {
    item
      .querySelector(".faq-q")
      .addEventListener("click", () => item.classList.toggle("open"));
  });
}

/* ---------------------------------------------------------
   Diagnostic form (5 steps)
   --------------------------------------------------------- */
const formState = {
  step: 1,
  symptoms: [],
  outro: "",
  urgency: null,
  images: [],
  pendingSymptom: null,
  submitting: false,
};

function renderSymptoms() {
  const grid = document.getElementById("symptomGrid");
  grid.innerHTML = SYMPTOMS.map(
    (s, i) => `
    <label class="symptom" data-symptom="${s}">
      <input type="checkbox" value="${s}">
      <span>${s}</span>
    </label>
  `,
  ).join("");
  grid.querySelectorAll(".symptom").forEach((label) => {
    const input = label.querySelector("input");
    label.addEventListener("click", (e) => {
      if (e.target !== input) input.checked = !input.checked;
      label.classList.toggle("checked", input.checked);
      const outroField = document.getElementById("outroSymptomField");
      const outroChecked = grid.querySelector('input[value="Outro"]').checked;
      outroField.style.display = outroChecked ? "block" : "none";
    });
  });
  applyPendingSymptom();
}

/** Marca visualmente o sintoma vindo do AP-05 ou de ?sintoma= na URL. */
function applyPendingSymptom() {
  if (!formState.pendingSymptom) return;
  const grid = document.getElementById("symptomGrid");
  if (!grid) return;
  const input = Array.from(grid.querySelectorAll("input")).find(
    (i) => i.value === formState.pendingSymptom,
  );
  if (input && !input.checked) {
    input.checked = true;
    input.closest(".symptom").classList.add("checked");
  }
}

function goToStep(n) {
  formState.step = n;
  document
    .querySelectorAll(".form-step")
    .forEach((s) => s.classList.toggle("active", Number(s.dataset.step) === n));
  document.querySelectorAll(".step-dot").forEach((d) => {
    const ds = Number(d.dataset.step);
    d.classList.toggle("active", ds === n);
    d.classList.toggle("done", ds < n);
  });
  const names = [
    "Veículo",
    "Sintomas",
    "Descrição",
    "Urgência",
    "Fotos e envio",
  ];
  document.getElementById("stepLabel").textContent = `PASSO ${n} DE 5`;
  document.getElementById("stepName").textContent = names[n - 1];
  document.getElementById("btnPrev").disabled = n === 1;
  document.getElementById("btnNext").style.display =
    n === 5 ? "none" : "inline-flex";
  document.getElementById("btnSend").style.display =
    n === 5 ? "inline-flex" : "none";
  if (n === 5) updateSummary();
}

function clearError(field) {
  field.classList.remove("invalid");
}
function setError(field) {
  field.classList.add("invalid");
}

function validateStep(n) {
  let ok = true;
  if (n === 1) {
    [
      ["fNome", "text"],
      ["fTelefone", "text"],
      ["fMarca", "select"],
      ["fModelo", "text"],
    ].forEach(([id]) => {
      const input = document.getElementById(id);
      const field = input.closest(".field");
      if (!input.value.trim()) {
        setError(field);
        ok = false;
      } else clearError(field);
    });
  }
  return ok;
}

function collectImages(files) {
  const row = document.getElementById("thumbRow");
  Array.from(files).forEach((file) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      formState.images.push(file.name);
      const div = document.createElement("div");
      div.className = "thumb";
      div.innerHTML = `<img src="${e.target.result}" alt="${file.name}"><button type="button" aria-label="Remover">×</button>`;
      div.querySelector("button").addEventListener("click", () => {
        div.remove();
        formState.images = formState.images.filter((n) => n !== file.name);
        updateSummary();
      });
      row.appendChild(div);
      updateSummary();
    };
    reader.readAsDataURL(file);
  });
}

function collectFormData() {
  return {
    nome: document.getElementById("fNome").value.trim(),
    telefone: document.getElementById("fTelefone").value.trim(),
    email: document.getElementById("fEmail").value.trim(),
    marca: document.getElementById("fMarca").value,
    modelo: document.getElementById("fModelo").value.trim(),
    ano: document.getElementById("fAno").value.trim(),
    motor: document.getElementById("fMotor").value.trim(),
    cambio: document.getElementById("fCambio").value,
    quilometragem: document.getElementById("fKm").value.trim(),
    descricao: document.getElementById("fDescricao").value.trim(),
    urgencia: formState.urgency || "agendar",
    sintomas: (() => {
      const checked = Array.from(
        document.querySelectorAll("#symptomGrid input:checked"),
      ).map((i) => i.value);
      const outro = document.getElementById("fOutroSintoma").value.trim();
      return checked
        .filter((s) => s !== "Outro")
        .concat(checked.includes("Outro") && outro ? [outro] : []);
    })(),
  };
}

function escapeHtml(str) {
  return String(str || "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

function buildMessage(data) {
  const d = data || collectFormData();
  const symptomLines = d.sintomas.map((s) => `- ${s}`).join("\n");
  const urgencyLabel =
    {
      agendar: "Posso agendar.",
      hoje: "Preciso hoje.",
      emergencia: "Emergência.",
    }[d.urgencia] || "Não informado.";

  let msg = `Olá! Gostaria de solicitar um orçamento.\n\n`;
  msg += `👤 Nome: ${d.nome}\n📞 Telefone: ${d.telefone}\n\n`;
  msg += `🚗 Veículo:\nMarca: ${d.marca}\nModelo: ${d.modelo}\n`;
  if (d.ano) msg += `Ano: ${d.ano}\n`;
  if (d.motor) msg += `Motor: ${d.motor}\n`;
  if (d.cambio) msg += `Câmbio: ${d.cambio}\n`;
  if (d.quilometragem) msg += `Quilometragem: ${d.quilometragem}\n`;
  if (symptomLines) msg += `\n⚠️ Problemas informados:\n${symptomLines}\n`;
  if (d.descricao) msg += `\n📝 Descrição:\n${d.descricao}\n`;
  msg += `\n🚨 Urgência:\n${urgencyLabel}\n`;
  if (formState.images.length)
    msg += `\n📎 ${formState.images.length} foto(s) selecionada(s) — envio manual após abrir a conversa.\n`;
  msg += `\nObrigado!`;
  return msg;
}

function updateSummary() {
  const box = document.getElementById("reviewSummary");
  if (!box) return;
  box.textContent = buildMessage();
}

function initForm() {
  if (!document.getElementById("diagForm")) return;
  renderSymptoms();
  goToStep(1);

  document.getElementById("btnNext").addEventListener("click", () => {
    if (!validateStep(formState.step)) return;
    if (formState.step < 5) goToStep(formState.step + 1);
  });
  document.getElementById("btnPrev").addEventListener("click", () => {
    if (formState.step > 1) goToStep(formState.step - 1);
  });
  document
    .getElementById("btnSend")
    .addEventListener("click", handleSendTicket);

  document.querySelectorAll(".urgency-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".urgency-btn")
        .forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      formState.urgency = btn.dataset.level;
    });
  });

  document
    .getElementById("fImagens")
    .addEventListener("change", (e) => collectImages(e.target.files));

  // live-update the summary as the user types anywhere in the form
  document.getElementById("diagForm").addEventListener("input", () => {
    if (formState.step === 5) updateSummary();
  });
}

/**
 * Salva o ticket no Supabase e só abre o WhatsApp se o salvamento
 * confirmar sucesso — nunca perde a informação do cliente: se o
 * Supabase falhar, o WhatsApp não abre e o erro fica visível para
 * o cliente tentar de novo.
 */
async function handleSendTicket() {
  if (formState.submitting) return;
  const errorBox = document.getElementById("sendError");
  const sendBtn = document.getElementById("btnSend");
  errorBox.style.display = "none";

  const data = collectFormData();
  if (!data.nome || !data.telefone || !data.marca || !data.modelo) {
    errorBox.textContent =
      "Volte ao passo 1 e preencha nome, telefone, marca e modelo.";
    errorBox.style.display = "block";
    return;
  }

  formState.submitting = true;
  sendBtn.disabled = true;
  sendBtn.textContent = "Enviando...";

  try {
    if (window.AutoPrimeDB && window.AutoPrimeDB.isSupabaseConfigured) {
      const { error } = await window.AutoPrimeDB.TicketsAPI.create(data);
      if (error) {
        errorBox.textContent =
          "Não foi possível salvar sua solicitação agora (" +
          error.message +
          "). Tente novamente em instantes.";
        errorBox.style.display = "block";
        return;
      }
    }
    const message = buildMessage(data);
    window.open(waLink(message), "_blank");
    sendBtn.textContent = "Enviado ✓";
  } catch (err) {
    errorBox.textContent = "Erro inesperado ao enviar. Tente novamente.";
    errorBox.style.display = "block";
  } finally {
    formState.submitting = false;
    sendBtn.disabled = false;
    if (sendBtn.textContent === "Enviando...")
      sendBtn.textContent = "Enviar orçamento";
  }
}

/**
 * Ponte com js/diagnostico.js: permite que um card de sintoma do AP-05
 * abra o formulário já no passo 1, com o sintoma marcado no passo 2.
 * Só existe em páginas que realmente têm o formulário (index.html) —
 * em diagnostico.html isso fica undefined de propósito, para que
 * diagnostico.js caia no fallback de navegação entre páginas.
 */
if (document.getElementById("diagForm")) {
  window.AutoPrimeForm = {
    openWithSymptom(title) {
      formState.pendingSymptom = title;
      applyPendingSymptom();
      const panel = document.querySelector(".diagnostic-panel");
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
      if (formState.step !== 1) goToStep(1);
    },
  };
}

/* ---------------------------------------------------------
   Misc: nav, reveal-on-scroll, back-to-top
   --------------------------------------------------------- */
function initNav() {
  const toggle = document.getElementById("navToggle");
  const mobile = document.getElementById("navMobile");
  toggle.addEventListener("click", () => mobile.classList.toggle("open"));
  mobile
    .querySelectorAll("a")
    .forEach((a) =>
      a.addEventListener("click", () => mobile.classList.remove("open")),
    );
}

function initReveal() {
  const items = document.querySelectorAll(".reveal");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 },
  );
  items.forEach((item) => io.observe(item));
}

function initBackToTop() {
  const btn = document.getElementById("backToTop");
  window.addEventListener("scroll", () => {
    btn.classList.toggle("visible", window.scrollY > 600);
  });
  btn.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" }),
  );
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  applyBusinessInfo();
  typeBootLines();
  drawGaugeTicks();
  animateReadouts();
  renderServices();
  renderDifferentials();
  renderReviews();
  renderGallery();
  renderFaq();
  initForm();
  initNav();
  initReveal();
  initBackToTop();

  // Chegou de diagnostico.html com um sintoma pré-selecionado?
  const sintomaParam = new URLSearchParams(window.location.search).get(
    "sintoma",
  );
  if (sintomaParam && window.AutoPrimeForm) {
    setTimeout(() => window.AutoPrimeForm.openWithSymptom(sintomaParam), 300);
  }
});
