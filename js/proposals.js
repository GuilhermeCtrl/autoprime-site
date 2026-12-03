/* =========================================================
   proposals.js — módulo "Proposta de Manutenção" do OficinaFlow
   Carregado em dashboard/ticket.html DEPOIS de supabase.js e auth.js.

   - Não altera supabase.js: reaproveita getSupabaseClient() e registra
     window.AutoPrimeDB.ProposalAPI.
   - Não altera a renderização do ticket: injeta o painel sozinho assim
     que a página do ticket aparece (MutationObserver em #dfRoot).
   - Dinheiro SEMPRE em centavos (inteiros). Quantidade em centésimos.
   - Os totais oficiais são calculados pelo banco (triggers); a tela
     só os espelha para conferência.
   ========================================================= */
(function () {
  "use strict";

  /* Identidade exibida no WhatsApp/PDF. Por oficina, trocar aqui
     (futuro: ler da tabela workshops). */
  const PROPOSAL_BRAND = { name: "AutoPrime", prefix: "AP" };
  const STATUS_BEFORE_PROPOSAL = ["Novo", "Contato Feito", "Aguardando Veículo", "Em Diagnóstico"];

  /* ---------------- helpers: dinheiro / quantidade ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /** "1.250,50" | "350" | "R$ 12,5" -> centavos (inteiro) ou null se inválido. */
  function parseCents(str) {
    let s = String(str == null ? "" : str).replace(/R\$|\s/g, "");
    if (s === "") return null;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    const cents = Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0") || 0);
    return Number.isSafeInteger(cents) ? cents : null;
  }
  /** Quantidade com até 2 casas -> centésimos (inteiro) ou null. */
  const parseQty = parseCents;

  function centsToInput(c) {
    c = Number(c) || 0;
    return Math.floor(c / 100) + "," + String(c % 100).padStart(2, "0");
  }
  function qtyToInput(q) {
    const h = Math.round(Number(q) * 100);
    return h % 100 === 0 ? String(h / 100) : (h / 100).toString().replace(".", ",");
  }
  function fmtBRL(cents) {
    return (Number(cents) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");
  }
  /** total da linha em centavos = round(qtd * unitário) — igual ao banco. */
  function lineCents(qtyHundredths, unitCents) {
    return Math.round((qtyHundredths * unitCents) / 100);
  }
  /* Nome e logo da oficina logada (vêm de js/branding.js, editáveis em Configurações). */
  function brandInfo() {
    const w = window.Branding && window.Branding.current;
    return { name: (w && w.name) || PROPOSAL_BRAND.name, logo: (w && w.logo_url) || "" };
  }
  function proposalNumber(p) {
    return PROPOSAL_BRAND.prefix + "-" + p.year + "-" + String(p.seq).padStart(4, "0");
  }

  /* ---------------- ProposalAPI ---------------- */
  const ProposalAPI = {
    async get(ticketId) {
      const client = getSupabaseClient();
      if (!client) return { data: null, error: { message: "Supabase não configurado." } };
      const { data, error } = await client
        .from("proposals")
        .select("*, proposal_items(*)")
        .eq("ticket_id", ticketId)
        .maybeSingle();
      if (data && data.proposal_items) data.proposal_items.sort((a, b) => a.position - b.position);
      return { data, error };
    },
    /** Salva proposta + itens numa única transação (RPC save_proposal). */
    async save(ticketId, discountCents, notes, items) {
      const client = getSupabaseClient();
      if (!client) return { data: null, error: { message: "Supabase não configurado." } };
      return client.rpc("save_proposal", {
        p_ticket_id: ticketId,
        p_discount_cents: discountCents,
        p_notes: notes || null,
        p_items: items,
      });
    },
    /** Registra "proposta enviada" no histórico existente (CommunicationsAPI), sem duplicar em 2 min. */
    async logSent(ticket, proposal) {
      const C = window.AutoPrimeDB && window.AutoPrimeDB.CommunicationsAPI;
      if (!C) return { error: { message: "CommunicationsAPI indisponível." } };
      const { data } = await C.list(ticket.id);
      const since = Date.now() - 2 * 60 * 1000;
      if ((data || []).some((c) => c.type === "proposta_enviada" && new Date(c.created_at).getTime() >= since)) return { error: null };
      return C.logEvent(ticket.id, ticket.workshop_id, "proposta_enviada", "Proposta enviada ao cliente (" + proposalNumber(proposal) + ")");
    },
  };
  if (window.AutoPrimeDB) window.AutoPrimeDB.ProposalAPI = ProposalAPI;

  /* ---------------- estado ---------------- */
  const state = {
    ticket: null,
    proposal: null, // linha do banco (com year/seq) ou null
    items: [], // {k,type,description,qty,unit}
    discount: "",
    notes: "",
    editing: false,
    dirty: false,
    busy: false,
  };
  let keySeq = 0;
  const newItem = (type, d = {}) => ({
    k: ++keySeq, type, description: d.description || "",
    qty: d.qty != null ? d.qty : "1", unit: d.unit || "",
  });

  function calc() {
    let parts = 0, labor = 0;
    const lines = {};
    state.items.forEach((it) => {
      const u = parseCents(it.unit);
      const q = it.type === "labor" ? 100 : parseQty(it.qty);
      const line = u == null || q == null || q <= 0 ? 0 : lineCents(q, u);
      lines[it.k] = line;
      if (it.type === "part") parts += line; else labor += line;
    });
    const disc = parseCents(state.discount) || 0;
    return { parts, labor, disc, total: parts + labor - disc, lines };
  }

  /* ---------------- estilos ---------------- */
  function injectStyles() {
    if (document.getElementById("dfProposalStyles")) return;
    const st = document.createElement("style");
    st.id = "dfProposalStyles";
    st.textContent = `
    #dfProposalPanel h3{font-family:var(--font-mono);font-size:12.5px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--text-dim);margin:22px 0 10px}
    #dfProposalPanel .pp-num{font-size:12px;color:var(--accent);margin-left:10px;letter-spacing:.04em}
    #dfProposalPanel .pp-head,#dfProposalPanel .pp-row{display:grid;gap:8px;align-items:center}
    #dfProposalPanel .pp-part{grid-template-columns:1fr 70px 120px 110px 32px}
    #dfProposalPanel .pp-labor{grid-template-columns:1fr 140px 32px}
    #dfProposalPanel .pp-head{font-size:11px;color:var(--text-faint);text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px}
    #dfProposalPanel .pp-row{margin-bottom:8px}
    #dfProposalPanel input,#dfProposalPanel textarea{width:100%;background:var(--bg);border:1px solid var(--border);color:var(--text);padding:9px 10px;border-radius:var(--radius);font-size:14px;font-family:inherit}
    #dfProposalPanel textarea{min-height:84px;resize:vertical}
    #dfProposalPanel input:focus,#dfProposalPanel textarea:focus{outline:none;border-color:var(--accent)}
    #dfProposalPanel .pp-invalid{border-color:var(--urgent)!important}
    #dfProposalPanel .pp-line{text-align:right;font-family:var(--font-mono);font-size:13px;color:var(--text-dim)}
    #dfProposalPanel .pp-x{background:none;border:1px solid var(--border);color:var(--text-dim);border-radius:var(--radius);height:36px;cursor:pointer}
    #dfProposalPanel .pp-x:hover{border-color:var(--urgent);color:var(--urgent)}
    #dfProposalPanel .pp-add{background:none;border:1px dashed var(--border);color:var(--accent);padding:8px 14px;border-radius:var(--radius);font-size:13px;margin-top:2px}
    #dfProposalPanel .pp-add:hover{border-color:var(--accent)}
    #dfProposalPanel .pp-sum{max-width:380px;margin-left:auto;margin-top:22px}
    #dfProposalPanel .pp-sum div{display:flex;justify-content:space-between;align-items:center;padding:6px 0;font-size:14px;color:var(--text-dim)}
    #dfProposalPanel .pp-sum .pp-disc input{width:130px;text-align:right}
    #dfProposalPanel .pp-sum .pp-total{border-top:1px solid var(--border);margin-top:6px;padding-top:12px;font-size:18px;color:var(--text);font-family:var(--font-display)}
    #dfProposalPanel .pp-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:24px}
    #dfProposalPanel .pp-actions .df-btn[disabled]{opacity:.5;pointer-events:none}
    #dfProposalPanel .pp-msg{margin-top:14px;font-size:13px;min-height:18px}
    #dfProposalPanel .pp-msg.ok{color:var(--ok)}#dfProposalPanel .pp-msg.err{color:var(--urgent)}
    #dfProposalPanel .pp-dirty{font-size:12px;color:var(--warn);margin-left:10px}
    #dfProposalPanel .pp-empty{border:1px dashed var(--border);border-radius:8px;padding:22px;text-align:center;color:var(--text-faint);font-size:13.5px}
    #dfProposalPanel .pp-empty .df-btn{margin-top:14px}
    @media (max-width:700px){
      #dfProposalPanel .pp-head{display:none}
      #dfProposalPanel .pp-part{grid-template-columns:1fr 1fr 32px;margin-bottom:14px}
      #dfProposalPanel .pp-part .pp-d,#dfProposalPanel .pp-part .pp-line{grid-column:1/-1}
      #dfProposalPanel .pp-labor{grid-template-columns:1fr 32px;margin-bottom:14px}
      #dfProposalPanel .pp-labor .pp-d{grid-column:1/-1}
    }`;
    document.head.appendChild(st);
  }

  /* ---------------- render ---------------- */
  function panel() { return document.getElementById("dfProposalPanel"); }

  function rowHtml(it) {
    if (it.type === "part") {
      return `<div class="pp-row pp-part" data-k="${it.k}">
        <input class="pp-d" data-f="description" placeholder="Ex: Pastilha de freio dianteira" value="${esc(it.description)}" maxlength="200">
        <input data-f="qty" inputmode="decimal" placeholder="1" value="${esc(it.qty)}" aria-label="Quantidade">
        <input data-f="unit" inputmode="decimal" placeholder="0,00" value="${esc(it.unit)}" aria-label="Valor unitário">
        <div class="pp-line" data-line="${it.k}">R$ 0,00</div>
        <button type="button" class="pp-x" data-act="remove" aria-label="Remover">×</button>
      </div>`;
    }
    return `<div class="pp-row pp-labor" data-k="${it.k}">
      <input class="pp-d" data-f="description" placeholder="Ex: Substituição das pastilhas" value="${esc(it.description)}" maxlength="200">
      <input data-f="unit" inputmode="decimal" placeholder="0,00" value="${esc(it.unit)}" aria-label="Valor">
      <button type="button" class="pp-x" data-act="remove" aria-label="Remover">×</button>
    </div>`;
  }

  function render() {
    const root = panel();
    if (!root) return;
    const hasProposal = !!state.proposal;
    const numberHtml = hasProposal ? `<span class="pp-num">${esc(proposalNumber(state.proposal))}</span>` : "";

    if (!hasProposal && !state.editing) {
      root.innerHTML = `<h2>Proposta de Manutenção</h2>
        <div class="pp-empty">Nenhuma proposta criada.<br>
        <button type="button" class="df-btn df-btn-primary" data-act="create">Criar proposta</button></div>`;
      return;
    }

    const parts = state.items.filter((i) => i.type === "part");
    const labor = state.items.filter((i) => i.type === "labor");
    root.innerHTML = `
      <h2>Proposta de Manutenção${numberHtml}<span class="pp-dirty" id="ppDirty" style="display:none">alterações não salvas</span></h2>

      <h3>Peças</h3>
      <div class="pp-head pp-part"><span>Descrição</span><span>Qtd.</span><span>Valor un.</span><span style="text-align:right">Total</span><span></span></div>
      <div id="ppParts">${parts.map(rowHtml).join("")}</div>
      <button type="button" class="pp-add" data-act="add-part">+ Adicionar peça</button>

      <h3>Mão de obra</h3>
      <div class="pp-head pp-labor"><span>Serviço</span><span>Valor</span><span></span></div>
      <div id="ppLabor">${labor.map(rowHtml).join("")}</div>
      <button type="button" class="pp-add" data-act="add-labor">+ Adicionar serviço</button>

      <div class="pp-sum">
        <div><span>Subtotal peças</span><span id="ppSubParts">R$ 0,00</span></div>
        <div><span>Subtotal mão de obra</span><span id="ppSubLabor">R$ 0,00</span></div>
        <div class="pp-disc"><span>Desconto</span><input id="ppDiscount" inputmode="decimal" placeholder="0,00" value="${esc(state.discount)}" aria-label="Desconto"></div>
        <div class="pp-total"><span>TOTAL</span><span id="ppTotal">R$ 0,00</span></div>
      </div>

      <h3>Observações</h3>
      <textarea id="ppNotes" placeholder="Ex: Serviços adicionais eventualmente identificados durante a execução serão comunicados previamente ao cliente.">${esc(state.notes)}</textarea>

      <div class="pp-actions">
        <button type="button" class="df-btn df-btn-primary" data-act="save">Salvar proposta</button>
        <button type="button" class="df-btn" data-act="whatsapp">Enviar pelo WhatsApp</button>
        <button type="button" class="df-btn" data-act="pdf" ${state.proposal ? "" : 'disabled title="Salve a proposta para gerar o PDF"'}>Gerar PDF / Imprimir</button>
      </div>
      <div class="pp-msg" id="ppMsg" role="status"></div>`;
    updateTotals();
    updateDirty();
  }

  function updateTotals() {
    const c = calc();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("ppSubParts", fmtBRL(c.parts));
    set("ppSubLabor", fmtBRL(c.labor));
    set("ppTotal", fmtBRL(c.total));
    const tot = document.getElementById("ppTotal");
    if (tot) tot.style.color = c.total < 0 ? "var(--urgent)" : "";
    document.querySelectorAll("#dfProposalPanel [data-line]").forEach((el) => {
      el.textContent = fmtBRL(c.lines[el.dataset.line] || 0);
    });
  }
  function updateDirty() {
    const el = document.getElementById("ppDirty");
    if (el) el.style.display = state.dirty ? "inline" : "none";
  }
  function setMsg(text, kind) {
    const el = document.getElementById("ppMsg");
    if (!el) return;
    el.textContent = text || "";
    el.className = "pp-msg" + (kind ? " " + kind : "");
  }
  function setBusy(b) {
    state.busy = b;
    document.querySelectorAll("#dfProposalPanel .pp-actions .df-btn").forEach((btn) =>
      (btn.disabled = b || (btn.dataset.act === "pdf" && !state.proposal)));
  }

  /* ---------------- validação / salvar ---------------- */
  function validate() {
    const errors = [];
    document.querySelectorAll("#dfProposalPanel .pp-invalid").forEach((e) => e.classList.remove("pp-invalid"));
    const mark = (k, f) => {
      const el = document.querySelector(`#dfProposalPanel [data-k="${k}"] [data-f="${f}"]`);
      if (el) el.classList.add("pp-invalid");
    };
    if (!state.items.length) errors.push("Adicione ao menos uma peça ou serviço.");
    state.items.forEach((it) => {
      const nome = it.type === "part" ? "Peça" : "Serviço";
      if (!it.description.trim()) { errors.push(`${nome}: informe a descrição.`); mark(it.k, "description"); }
      if (parseCents(it.unit) == null) { errors.push(`${nome} "${it.description.trim() || "sem descrição"}": valor inválido.`); mark(it.k, "unit"); }
      if (it.type === "part") {
        const q = parseQty(it.qty);
        if (q == null || q <= 0) { errors.push(`Peça "${it.description.trim() || "sem descrição"}": quantidade deve ser maior que zero.`); mark(it.k, "qty"); }
      }
    });
    const discEl = document.getElementById("ppDiscount");
    if (state.discount.trim() !== "" && parseCents(state.discount) == null) {
      errors.push("Desconto inválido."); if (discEl) discEl.classList.add("pp-invalid");
    } else if (calc().total < 0) {
      errors.push("O desconto não pode ser maior que o subtotal da proposta."); if (discEl) discEl.classList.add("pp-invalid");
    }
    return errors;
  }

  function loadFromRow(row) {
    state.proposal = row;
    state.items = (row.proposal_items || []).map((i) =>
      newItem(i.type, { description: i.description, qty: qtyToInput(i.quantity), unit: centsToInput(i.unit_price_cents) }));
    state.discount = row.discount_cents ? centsToInput(row.discount_cents) : "";
    state.notes = row.notes || "";
    state.dirty = false;
  }

  /** Valida e grava. Retorna true se a proposta persistida está em dia com a tela. */
  async function ensureSaved() {
    if (state.proposal && !state.dirty) return true;
    const errors = validate();
    if (errors.length) { setMsg(errors[0] + (errors.length > 1 ? ` (+${errors.length - 1})` : ""), "err"); return false; }
    const items = state.items.map((it) => ({
      type: it.type,
      description: it.description.trim(),
      quantity: it.type === "labor" ? 1 : parseQty(it.qty) / 100,
      unit_price_cents: parseCents(it.unit),
    }));
    const { error } = await ProposalAPI.save(state.ticket.id, parseCents(state.discount) || 0, state.notes, items);
    if (error) { setMsg("Não foi possível salvar: " + error.message, "err"); return false; }
    const { data, error: e2 } = await ProposalAPI.get(state.ticket.id);
    if (e2 || !data) { setMsg("Salvo, mas não foi possível recarregar: " + (e2 ? e2.message : "sem dados"), "err"); return false; }
    loadFromRow(data);
    render();
    return true;
  }

  /* ---------------- WhatsApp ---------------- */
  function phoneForWhatsApp(raw) {
    let d = String(raw || "").replace(/\D/g, "").replace(/^0+/, "");
    if (d.length === 10 || d.length === 11) d = "55" + d;
    return /^55\d{10,11}$/.test(d) ? d : null;
  }
  function qtyLabel(it) {
    const h = parseQty(it.qty);
    return h % 100 === 0 ? String(h / 100) : (h / 100).toString().replace(".", ",");
  }
  function buildMessage() {
    const t = state.ticket;
    const c = calc();
    const first = String(t.nome || "").trim().split(/\s+/)[0] || "cliente";
    const parts = state.items.filter((i) => i.type === "part");
    const labor = state.items.filter((i) => i.type === "labor");
    let m = `Olá, ${first}! Tudo bem?\n\n`;
    m += `Após a avaliação do seu ${[t.marca, t.modelo].filter(Boolean).join(" ")}, identificamos a necessidade dos seguintes serviços:\n`;
    if (parts.length) {
      m += `\nPEÇAS\n\n`;
      parts.forEach((it) => {
        const u = parseCents(it.unit), q = parseQty(it.qty);
        m += q === 100
          ? `• 1x ${it.description.trim()} — ${fmtBRL(u)}\n`
          : `• ${qtyLabel(it)}x ${it.description.trim()} — ${fmtBRL(u)} cada (${fmtBRL(lineCents(q, u))})\n`;
      });
    }
    if (labor.length) {
      m += `\nMÃO DE OBRA\n\n`;
      labor.forEach((it) => { m += `• ${it.description.trim()} — ${fmtBRL(parseCents(it.unit))}\n`; });
    }
    if (c.disc > 0) m += `\nDesconto: ${fmtBRL(c.disc)}\n`;
    m += `\nTOTAL DA PROPOSTA: ${fmtBRL(c.total)}\n`;
    if (state.notes.trim()) m += `\nObservações: ${state.notes.trim()}\n`;
    m += `\nProposta nº ${proposalNumber(state.proposal)}\nCaso tenha alguma dúvida, estamos à disposição.`;
    return m;
  }

  async function sendWhatsApp() {
    const phone = phoneForWhatsApp(state.ticket.telefone);
    if (!phone) { setMsg("Telefone do cliente inválido para o WhatsApp: " + (state.ticket.telefone || "vazio"), "err"); return; }
    const win = window.open("", "_blank"); // abre já no clique (evita bloqueio de pop-up)
    setBusy(true);
    try {
      if (!(await ensureSaved())) { if (win) win.close(); return; }
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(buildMessage())}`;
      if (win) { win.opener = null; win.location.href = url; } else window.open(url, "_blank");
      setMsg("WhatsApp aberto com a mensagem pronta. Nada foi enviado automaticamente — confirme o envio lá.", "ok");

      const log = await ProposalAPI.logSent(state.ticket, state.proposal);
      if (log && log.error) setMsg("WhatsApp aberto, mas o histórico não foi registrado: " + log.error.message, "err");

      // status atual vem do banco (o mecânico pode ter mudado manualmente na página)
      const fresh = await window.AutoPrimeDB.TicketsAPI.getById(state.ticket.id);
      if (fresh.data) state.ticket = fresh.data;
      if (STATUS_BEFORE_PROPOSAL.includes(state.ticket.status)) {
        const { error } = await window.AutoPrimeDB.TicketsAPI.updateStatus(state.ticket.id, "Proposta Enviada");
        if (!error) {
          state.ticket.status = "Proposta Enviada";
          const sel = document.getElementById("statusSelect");
          if (sel) sel.value = "Proposta Enviada";
        }
      }
      if (typeof window.refreshHistory === "function") window.refreshHistory(state.ticket.id); // histórico do ticket.html
      document.dispatchEvent(new CustomEvent("oficinaflow:proposal-sent", { detail: { ticketId: state.ticket.id } }));
    } finally {
      setBusy(false);
    }
  }

  /* ---------------- PDF / impressão ---------------- */
  /** Documento A4 montado SOMENTE com a proposta salva (state.proposal = linha do banco
      com seus itens). Subtotais e total vêm do banco — o PDF não recalcula nada. */
  function buildPrintHtml() {
    const t = state.ticket, p = state.proposal;
    const items = (p.proposal_items || []).slice().sort((x, y) => x.position - y.position);
    const parts = items.filter((i) => i.type === "part");
    const labor = items.filter((i) => i.type === "labor");
    const date = new Date(p.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const number = proposalNumber(p);
    const B = brandInfo();
    const kv = (k, v) => (v ? `<div class="kv"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>` : "");
    const symptoms = (t.sintomas || []).filter(Boolean).join(", ");
    const desc = (t.descricao || "").trim();
    const partRows = parts.map((i) =>
      `<tr><td>${esc(i.description)}</td><td class="n">${esc(qtyToInput(i.quantity))}</td><td class="n">${fmtBRL(i.unit_price_cents)}</td><td class="n">${fmtBRL(i.line_total_cents)}</td></tr>`).join("");
    const laborRows = labor.map((i) =>
      `<tr><td>${esc(i.description)}</td><td class="n">${fmtBRL(i.line_total_cents)}</td></tr>`).join("");
    const fileName = `Proposta ${number} - ${String(t.nome || "").trim()}`;
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<title>${esc(fileName)}</title>
<style>
@page{size:A4;margin:12mm 14mm}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:economy}
body{margin:0;background:#e9ebee;font-family:Arial,Helvetica,sans-serif;font-size:10pt;line-height:1.4;color:#000}
.bar{position:sticky;top:0;background:#fff;border-bottom:1px solid #c9ced4;padding:10px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between;font-size:13px;color:#444}
.bar button{background:#1d4ed8;color:#fff;border:0;border-radius:4px;padding:9px 16px;font-size:13px;cursor:pointer}
.doc{width:210mm;max-width:100%;margin:14px auto;background:#fff;padding:12mm 14mm;box-shadow:0 1px 6px rgba(0,0,0,.18)}
.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:12px}
.brand{font-size:19pt;font-weight:700;letter-spacing:.08em;line-height:1.1}
.brand img{display:block;max-height:18mm;max-width:62mm;object-fit:contain}
.title{font-size:11pt;font-weight:700;letter-spacing:.1em;margin-top:4px}
.meta{text-align:right;font-size:10pt;line-height:1.55}
.meta b{font-weight:700}
h2{font-size:8.5pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;border-bottom:1px solid #000;padding-bottom:2px;margin:13px 0 6px;break-after:avoid;page-break-after:avoid}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 22px}
.cols h2{margin-top:0}
.kv{display:flex;gap:6px;padding:1px 0}
.kv .k{min-width:31mm;color:#333}
.kv .v{font-weight:600;overflow-wrap:anywhere}
.report{overflow-wrap:anywhere;white-space:pre-wrap}
table{width:100%;border-collapse:collapse}
thead{display:table-header-group}
th{font-size:8.5pt;text-transform:uppercase;letter-spacing:.05em;text-align:left;border-bottom:1px solid #000;padding:3px 6px}
td{padding:4px 6px;border-bottom:1px solid #bbb;vertical-align:top;overflow-wrap:anywhere}
tr{break-inside:avoid;page-break-inside:avoid}
.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
th.n{text-align:right}
td.sub-l{text-align:right;font-weight:700;border-bottom:0;padding-top:6px}
td.sub-v{font-weight:700;border-bottom:0;padding-top:6px}
.sum{width:78mm;margin:12px 0 0 auto;border:1px solid #000;padding:6px 10px;break-inside:avoid;page-break-inside:avoid}
.sum div{display:flex;justify-content:space-between;padding:2px 0;font-variant-numeric:tabular-nums}
.sum .total{border-top:2px solid #000;margin-top:5px;padding-top:6px;font-size:12pt;font-weight:700}
.notes{white-space:pre-wrap;overflow-wrap:anywhere;break-inside:avoid;page-break-inside:avoid}
.foot{margin-top:16px;padding-top:6px;border-top:1px solid #000;text-align:center;font-size:8.5pt;letter-spacing:.12em}
@media print{
  body{background:#fff}
  .bar{display:none}
  .doc{width:auto;margin:0;padding:0;box-shadow:none}
}
</style></head><body>
<div class="bar"><span>Escolha “Salvar como PDF” ou uma impressora na janela de impressão.</span><button type="button" onclick="window.print()">Imprimir / Salvar PDF</button></div>
<div class="doc">
  <div class="top">
    <div><div class="brand">${B.logo ? `<img src="${esc(B.logo)}" alt="${esc(B.name)}" onerror="this.replaceWith(document.createTextNode(this.alt.toUpperCase()))">` : esc(B.name.toUpperCase())}</div><div class="title">PROPOSTA DE MANUTENÇÃO</div></div>
    <div class="meta"><div><b>Proposta nº:</b> ${esc(number)}</div><div><b>Data:</b> ${esc(date)}</div></div>
  </div>
  <div class="cols">
    <div><h2>Cliente</h2>${kv("Nome", t.nome)}${kv("Telefone", t.telefone)}${kv("E-mail", t.email)}</div>
    <div><h2>Veículo</h2>${kv("Marca", t.marca)}${kv("Modelo", t.modelo)}${kv("Ano", t.ano)}${kv("Motor", t.motor)}${kv("Câmbio", t.cambio)}${kv("Quilometragem", t.quilometragem)}</div>
  </div>
  ${symptoms || desc ? `<h2>Problema relatado</h2><div class="report">${symptoms ? `<b>Sintomas:</b> ${esc(symptoms)}` : ""}${symptoms && desc ? "\n" : ""}${esc(desc)}</div>` : ""}
  ${parts.length ? `<h2>Peças</h2><table><thead><tr><th>Descrição</th><th class="n">Qtd.</th><th class="n">Valor un.</th><th class="n">Total</th></tr></thead><tbody>${partRows}<tr><td colspan="3" class="sub-l">Subtotal de peças</td><td class="n sub-v">${fmtBRL(p.parts_subtotal_cents)}</td></tr></tbody></table>` : ""}
  ${labor.length ? `<h2>Mão de obra</h2><table><thead><tr><th>Serviço</th><th class="n">Valor</th></tr></thead><tbody>${laborRows}<tr><td class="sub-l">Subtotal de mão de obra</td><td class="n sub-v">${fmtBRL(p.labor_subtotal_cents)}</td></tr></tbody></table>` : ""}
  <div class="sum">
    <div><span>Subtotal de peças</span><span>${fmtBRL(p.parts_subtotal_cents)}</span></div>
    <div><span>Mão de obra</span><span>${fmtBRL(p.labor_subtotal_cents)}</span></div>
    <div><span>Desconto</span><span>${p.discount_cents > 0 ? "− " : ""}${fmtBRL(p.discount_cents)}</span></div>
    <div class="total"><span>TOTAL DA PROPOSTA</span><span>${fmtBRL(p.total_cents)}</span></div>
  </div>
  ${(p.notes || "").trim() ? `<h2>Observações</h2><div class="notes">${esc(p.notes.trim())}</div>` : ""}
  <div class="foot">${esc(B.name.toUpperCase())}</div>
</div>
<script>window.addEventListener("load",function(){setTimeout(function(){try{window.print()}catch(e){}},400)});<\/script>
</body></html>`;
  }

  async function openPrint() {
    const win = window.open("", "_blank");
    setBusy(true);
    try {
      if (!(await ensureSaved())) { if (win) win.close(); return; }
      if (window.Branding && !window.Branding.current) { try { await window.Branding.load(); } catch (e) {} }
      if (!win) { setMsg("O navegador bloqueou a nova aba. Permita pop-ups para este site.", "err"); return; }
      win.document.open();
      win.document.write(buildPrintHtml());
      win.document.close();
      setMsg("Documento aberto em nova aba.", "ok");
    } finally {
      setBusy(false);
    }
  }

  /* ---------------- eventos ---------------- */
  function onInput(e) {
    const el = e.target;
    if (el.id === "ppDiscount") state.discount = el.value;
    else if (el.id === "ppNotes") state.notes = el.value;
    else if (el.dataset && el.dataset.f) {
      const row = el.closest("[data-k]");
      const it = state.items.find((i) => String(i.k) === row.dataset.k);
      if (it) it[el.dataset.f] = el.value;
    } else return;
    el.classList.remove("pp-invalid");
    state.dirty = true;
    updateDirty();
    updateTotals();
  }

  function onClick(e) {
    const btn = e.target.closest("[data-act]");
    if (!btn || state.busy) return;
    const act = btn.dataset.act;
    if (act === "create") {
      state.editing = true;
      state.items = [newItem("part"), newItem("labor")];
      state.dirty = true;
      render();
    } else if (act === "add-part" || act === "add-labor") {
      state.items.push(newItem(act === "add-part" ? "part" : "labor"));
      state.dirty = true;
      render();
      const list = document.querySelectorAll(act === "add-part" ? "#ppParts .pp-d" : "#ppLabor .pp-d");
      if (list.length) list[list.length - 1].focus();
    } else if (act === "remove") {
      const k = btn.closest("[data-k]").dataset.k;
      state.items = state.items.filter((i) => String(i.k) !== k);
      state.dirty = true;
      render();
    } else if (act === "save") {
      setBusy(true);
      state.dirty = true; // força gravar o que está na tela
      ensureSaved().then((ok) => { setBusy(false); if (ok) setMsg("Proposta salva ✓", "ok"); else { state.dirty = true; updateDirty(); } });
    } else if (act === "whatsapp") sendWhatsApp();
    else if (act === "pdf" && state.proposal) openPrint();
  }

  /* ---------------- montagem ---------------- */
  let mounting = false;
  async function mount() {
    if (mounting || panel()) return;
    const grid = document.querySelector("#dfRoot .df-ticket-grid");
    if (!grid || !grid.parentElement) return;
    if (!window.AutoPrimeDB || !window.AutoPrimeDB.isSupabaseConfigured) return; // modo demo: sem banco
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    mounting = true;
    try {
      injectStyles();
      const sec = document.createElement("div");
      sec.className = "df-panel";
      sec.id = "dfProposalPanel";
      sec.style.marginTop = "20px";
      sec.innerHTML = `<h2>Proposta de Manutenção</h2><div class="df-loading" style="padding:20px">Carregando proposta...</div>`;
      grid.parentElement.appendChild(sec);
      sec.addEventListener("input", onInput);
      sec.addEventListener("click", onClick);

      // ticket.html recria #dfRoot (ex.: ao salvar data): preserva o que já está na tela
      if (state.ticket && state.ticket.id === id && (state.proposal || state.editing)) { render(); return; }

      const tk = await window.AutoPrimeDB.TicketsAPI.getById(id);
      if (tk.error || !tk.data) { sec.innerHTML = `<h2>Proposta de Manutenção</h2><div class="df-error">Não foi possível carregar o ticket.</div>`; return; }
      state.ticket = tk.data;
      const pr = await ProposalAPI.get(id);
      if (pr.error) { sec.innerHTML = `<h2>Proposta de Manutenção</h2><div class="df-error">Erro ao carregar proposta: ${esc(pr.error.message)}</div>`; return; }
      state.proposal = null; state.items = []; state.editing = false; state.dirty = false;
      if (pr.data) loadFromRow(pr.data);
      render();
    } finally {
      mounting = false;
      if (!panel() && document.querySelector("#dfRoot .df-ticket-grid")) setTimeout(mount, 0); // página re-renderizou durante o carregamento
    }
  }

  // O botão "Enviar proposta" que já existe passa a usar a proposta salva (mesma mensagem, um único
  // registro no histórico). Sem proposta criada, o comportamento anterior do botão não muda.
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#btnWhatsProposta");
    if (!b || !panel() || !state.proposal || state.busy) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    sendWhatsApp();
  }, true);

  window.addEventListener("beforeunload", (e) => {
    if (state.dirty && panel()) { e.preventDefault(); e.returnValue = ""; }
  });

  function boot() {
    const root = document.getElementById("dfRoot") || document.body;
    new MutationObserver(() => { if (!panel()) mount(); }).observe(root, { childList: true, subtree: true });
    mount();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
