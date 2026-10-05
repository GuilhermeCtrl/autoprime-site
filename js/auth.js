/* =========================================================
   auth.js — guarda de autenticação do painel OficinaFlow
   MVP: um único login por oficina (Supabase Auth, email+senha).
   Quando o Supabase ainda não está configurado (veja js/supabase.js),
   o painel entra em "modo demo" e libera o acesso direto, para dar
   pra ver a interface funcionando antes de conectar o banco.
   ========================================================= */

const AuthGuard = {
  /**
   * Garante que há uma sessão válida antes de liberar o painel.
   * @param {(session: object|null) => void} onReady - chamado quando pode renderizar
   */
  async require(onReady) {
    if (!window.AutoPrimeDB || !window.AutoPrimeDB.isSupabaseConfigured) {
      onReady(null); // modo demo — sem Supabase configurado ainda
      return;
    }
    if (!window.supabase) {
      renderLoadError();
      return;
    }
    const client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    const { data: { session } } = await client.auth.getSession();
    if (session) {
      onReady(session);
      return;
    }
    renderLoginGate(client, onReady);
  },

  async signOut() {
    if (!window.AutoPrimeDB || !window.AutoPrimeDB.isSupabaseConfigured || !window.supabase) {
      window.location.href = "../index.html";
      return;
    }
    const client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    await client.auth.signOut();
    window.location.reload();
  }
};

/** Mostrado quando o SDK do Supabase (CDN) não carregou — evita tela em branco/erro no console. */
function renderLoadError() {
  const root = document.getElementById("dfRoot");
  if (!root) return;
  root.innerHTML = `
    <div class="df-login-wrap">
      <div class="df-login-box">
        <h1>Não foi possível carregar</h1>
        <p>A biblioteca do Supabase não carregou (conexão instável, bloqueador de anúncios, ou o CDN está fora do ar). Recarregue a página em alguns instantes.</p>
        <button class="df-btn df-btn-primary" style="width:100%;justify-content:center;" onclick="window.location.reload()">Tentar novamente</button>
      </div>
    </div>
  `;
}

function renderLoginGate(client, onReady) {
  const root = document.getElementById("dfRoot");
  if (!root) return;
  root.innerHTML = `
    <div class="df-login-wrap">
      <div class="df-login-box">
        <h1>OficinaFlow</h1>
        <p>Entre com a conta da oficina para ver o painel de atendimentos.</p>
        <form id="loginForm">
          <div class="df-field">
            <label for="loginEmail">E-mail</label>
            <input type="email" id="loginEmail" required autocomplete="username">
          </div>
          <div class="df-field">
            <label for="loginPass">Senha</label>
            <input type="password" id="loginPass" required autocomplete="current-password">
          </div>
          <div class="df-login-error" id="loginError"></div>
          <button type="submit" class="df-btn df-btn-primary" style="width:100%;justify-content:center;margin-top:6px;">Entrar</button>
        </form>
      </div>
    </div>
  `;
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPass").value;
    const errorBox = document.getElementById("loginError");
    errorBox.style.display = "none";
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      errorBox.textContent = "E-mail ou senha inválidos.";
      errorBox.style.display = "block";
      return;
    }
    onReady(data.session);
  });
}
