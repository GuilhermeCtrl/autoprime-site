/* =========================================================
   diagnostico.js — biblioteca de diagnósticos reutilizável
   Usado por: index.html (seção AP-05) e diagnostico.html (SEO)
   Arquitetura pensada para, no futuro, trocar DIAGNOSTICS por uma
   chamada a um serviço de IA sem precisar mexer na renderização.
   Depende de `icon()` e `ICONS`, definidos em js/main.js — inclua
   main.js ANTES deste arquivo no HTML.
   ========================================================= */

const DIAGNOSTICS = [
  {
    id: "volante-pesado",
    icon: "steering",
    title: "Volante pesado",
    explain: "Se o volante fica difícil de girar, principalmente em manobras e no estacionamento, geralmente é a direção hidráulica ou elétrica avisando que algo não está bem.",
    causes: ["Nível baixo do fluido de direção hidráulica", "Correia da bomba de direção solta ou gasta", "Falha na bomba elétrica de direção (EPS)", "Vazamento no sistema hidráulico"],
    alert: "Se o volante endurecer repentinamente durante a condução, evite continuar dirigindo e procure assistência o quanto antes."
  },
  {
    id: "luz-bateria",
    icon: "battery",
    title: "Luz da bateria acesa",
    explain: "O alerta de bateria no painel normalmente indica que o sistema de carga não está funcionando corretamente — não necessariamente que a bateria em si tem defeito.",
    causes: ["Alternador não está carregando", "Correia do alternador solta ou rompida", "Bateria no fim da vida útil", "Mau contato nos cabos e terminais"],
    alert: "Evite desligar o carro longe de casa: sem o alternador funcionando, a bateria pode descarregar e impedir uma nova partida."
  },
  {
    id: "luz-injecao",
    icon: "chip",
    title: "Luz da injeção acesa",
    explain: "A luz de injeção (check engine) acende quando o módulo de injeção eletrônica detecta uma leitura fora do padrão em algum sensor do motor.",
    causes: ["Sensor de oxigênio (sonda lambda) com defeito", "Tampa do tanque de combustível mal fechada", "Bobina ou vela de ignição falhando", "Sensor de fluxo de ar (MAF) sujo ou com defeito"],
    alert: "Se a luz ficar piscando (em vez de acesa fixa), reduza a velocidade e evite acelerar bruscamente — pode indicar risco de dano ao catalisador."
  },
  {
    id: "motor-falhando",
    icon: "wave",
    title: "Motor falhando",
    explain: "Falhas do motor — perda de força, engasgos, tranco — costumam vir de um problema na ignição, no combustível ou na injeção eletrônica.",
    causes: ["Velas ou bobinas de ignição desgastadas", "Bico injetor sujo ou com defeito", "Filtro de combustível entupido", "Sensor de oxigênio ou de fluxo de ar com leitura incorreta"],
    alert: "Se as falhas vierem com cheiro de combustível ou fumaça, pare em local seguro e desligue o motor."
  },
  {
    id: "freio-barulho",
    icon: "brake",
    title: "Freio fazendo barulho",
    explain: "Rangidos, chiados ou barulho metálico ao frear normalmente indicam desgaste nas pastilhas ou um problema mecânico no sistema de freio.",
    causes: ["Pastilhas de freio no limite de uso", "Disco de freio empenado ou desgastado", "Pino ou guia da pinça ressecado", "Detrito preso no conjunto de freio"],
    alert: "Barulho de metal com metal é sinal de que o freio pode estar comprometido — evite dirigir e procure a oficina o quanto antes."
  },
  {
    id: "superaquecimento",
    icon: "engine",
    title: "Superaquecimento",
    explain: "Quando o ponteiro de temperatura sobe do normal ou a luz de temperatura acende, o motor está perdendo a capacidade de se resfriar corretamente.",
    causes: ["Nível baixo de líquido de arrefecimento", "Vazamento no radiador ou nas mangueiras", "Válvula termostática travada", "Bomba d'água com defeito", "Ventoinha do radiador não está ligando"],
    alert: "Se o motor superaquecer, pare imediatamente e desligue o motor — continuar dirigindo pode empenar o cabeçote e encarecer muito o reparo."
  },
  {
    id: "ar-condicionado",
    icon: "snow",
    title: "Ar-condicionado não gela",
    explain: "Ar-condicionado que perdeu a capacidade de gelar geralmente está com pouco gás refrigerante ou com algum componente do sistema comprometido.",
    causes: ["Vazamento de gás no sistema", "Compressor do ar-condicionado com defeito", "Filtro de cabine entupido", "Condensador sujo ou danificado"],
    alert: null
  },
  {
    id: "suspensao-barulho",
    icon: "suspension",
    title: "Barulho na suspensão",
    explain: "Ruídos ao passar por buracos ou lombadas geralmente indicam desgaste em algum componente da suspensão.",
    causes: ["Amortecedores gastos ou vazando", "Buchas ou batentes ressecados", "Bandeja ou terminal de direção com folga", "Molas trincadas ou quebradas"],
    alert: "Barulhos fortes e constantes podem indicar perda de estabilidade em curvas — evite viagens longas até a revisão."
  },
  {
    id: "vazamento-oleo",
    icon: "oil",
    title: "Vazamento de óleo",
    explain: "Manchas de óleo embaixo do carro ou consumo de óleo acima do normal indicam algum ponto de vedação comprometido no motor.",
    causes: ["Junta do cárter ou da tampa de válvulas ressecada", "Retentor do virabrequim desgastado", "Filtro de óleo mal instalado ou danificado", "Bujão do cárter frouxo"],
    alert: "Rodar com o nível de óleo muito baixo pode fundir o motor — verifique o nível regularmente até o reparo."
  },
  {
    id: "carro-nao-liga",
    icon: "bolt",
    title: "Carro não liga",
    explain: "Quando o carro simplesmente não dá partida, o motivo mais comum está na bateria, no motor de arranque ou no sistema de ignição.",
    causes: ["Bateria descarregada ou no fim da vida útil", "Motor de arranque com defeito", "Terminal da bateria solto ou oxidado", "Falha no relé de partida ou na chave de ignição"],
    alert: "Se ao girar a chave você só ouve um clique, evite insistir várias vezes seguidas — isso pode forçar ainda mais o motor de arranque."
  }
];

function findDiagnosticByTitle(title) {
  return DIAGNOSTICS.find(d => d.title.toLowerCase() === String(title || "").toLowerCase());
}

function buildSymptomWhatsMessage(title) {
  return `Olá! Meu veículo está apresentando ${title.toLowerCase()}. Gostaria de uma avaliação e um orçamento.`;
}

/**
 * Renderiza a grade de diagnósticos dentro de #containerId.
 * Detecta automaticamente se existe um formulário de orçamento na
 * página atual (window.AutoPrimeForm) para decidir se o botão
 * "Solicitar orçamento" abre o formulário local ou navega até ele.
 */
function renderDiagnosticGrid(containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;

  grid.innerHTML = DIAGNOSTICS.map(d => `
    <div class="diag-card reveal" data-diag-id="${d.id}">
      <button type="button" class="diag-card-head">
        <div style="display:flex;align-items:center;gap:14px;">
          <span class="icon" style="color:var(--accent);">${icon(d.icon, 22)}</span>
          <h3>${d.title}</h3>
        </div>
        <span class="plus">+</span>
      </button>
      <div class="diag-card-body">
        <div class="diag-card-inner">
          <p>${d.explain}</p>
          <h4>Possíveis causas</h4>
          <ul>${d.causes.map(c => `<li>${c}</li>`).join("")}</ul>
          ${d.alert ? `
            <div class="diag-alert">
              <svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>${d.alert}</span>
            </div>` : ""}
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
            <button type="button" class="btn btn-primary diag-request" data-title="${d.title}">Solicitar atendimento</button>
            <button type="button" class="btn btn-whatsapp diag-whats" data-title="${d.title}">Falar sobre esse problema no WhatsApp</button>
          </div>
        </div>
      </div>
    </div>
  `).join("");

  // Abrir/fechar (apenas um card por vez)
  grid.querySelectorAll(".diag-card-head").forEach(head => {
    head.addEventListener("click", () => {
      const card = head.closest(".diag-card");
      const wasOpen = card.classList.contains("open");
      grid.querySelectorAll(".diag-card.open").forEach(c => c.classList.remove("open"));
      if (!wasOpen) card.classList.add("open");
    });
  });

  // Botão "Falar no WhatsApp"
  grid.querySelectorAll(".diag-whats").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const msg = buildSymptomWhatsMessage(btn.dataset.title);
      window.open(waLink(msg), "_blank");
    });
  });

  // Botão "Solicitar orçamento" — abre o form local se existir,
  // senão navega até a página que tem o formulário.
  grid.querySelectorAll(".diag-request").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const title = btn.dataset.title;
      if (window.AutoPrimeForm && typeof window.AutoPrimeForm.openWithSymptom === "function") {
        window.AutoPrimeForm.openWithSymptom(title);
      } else {
        window.location.href = `index.html?sintoma=${encodeURIComponent(title)}#orcamento`;
      }
    });
  });

  // Os cards acabaram de entrar no DOM depois que main.js já configurou
  // o observer de scroll-reveal — reconfigura para incluir eles também.
  if (typeof initReveal === "function") initReveal();
}

/** Abre (e rola até) o card de um sintoma específico, pelo título. */
function openDiagnosticByTitle(containerId, title) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  const target = findDiagnosticByTitle(title);
  if (!target) return;
  const card = grid.querySelector(`[data-diag-id="${target.id}"]`);
  if (!card) return;
  grid.querySelectorAll(".diag-card.open").forEach(c => c.classList.remove("open"));
  card.classList.add("open");
  card.scrollIntoView({ behavior: "smooth", block: "center" });
}

document.addEventListener("DOMContentLoaded", () => {
  renderDiagnosticGrid("diagCards");
});
