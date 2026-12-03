/* =========================================================
   supabase.js — cliente único do Supabase + camada de acesso a dados
   Carregado em: index.html, dashboard/index.html, dashboard/ticket.html
   Depende do CDN do @supabase/supabase-js (incluído antes deste arquivo).

   HISTÓRICO DESTE ARQUIVO (não reescrever do zero — ver nota no topo
   da resposta que acompanha esta entrega):
   - SUPABASE_CONFIG, getSupabaseClient(), TicketsAPI, TICKET_STATUSES
     e window.AutoPrimeDB são a API pública deste arquivo. Preservados.
   - AUTOPRIME_WORKSHOP_ID e o campo workshop_id no INSERT: preservados,
     sem alteração de valor.
   - TicketsAPI.create() continua SEM .select() após o insert (fix da
     RLS: INSERT+RETURNING exige policy de SELECT que o anon não tem —
     ver conversa anterior). Preservado.
   - Únicas mudanças desta rodada (Fase 1 — OficinaFlow):
     1) TICKET_STATUSES: "Orçamento Enviado" → "Proposta Enviada".
     2) TicketsAPI.create() não envia mais "urgencia" (a coluna some da
        experiência pública; o banco aplica o default 'agendar' sozinho
        — tickets antigos continuam válidos, nada foi removido do banco).
     3) Novo: TicketsAPI.updateDataPrevista(id, date) — só isso, função
        nova, não mexe nas existentes.
     4) Novo: CommunicationsAPI (objeto novo, isolado) — para o histórico
        do ticket (tabela ticket_communications, ver supabase/migration_002...sql).
   ========================================================= */

/**
 * CONFIGURAÇÃO
 * Preencha com os dados do seu projeto Supabase
 * (Project Settings → API no painel do Supabase).
 * A "anon key" (hoje "publishable key") é pública por design — pode
 * ficar no front-end.
 */
const SUPABASE_CONFIG = {
  url: "https://fzslmazozqqxyjmekekn.supabase.co",
  anonKey: "sb_publishable_SQJpmwPZlm8E4uaxTIBVZQ_kmxrlZsO"
};

/** UUID fixo da oficina AutoPrime — usado pelo formulário público. NÃO alterar. */
const AUTOPRIME_WORKSHOP_ID = "77259c9d-f7fc-4bf1-b13e-1f9353c4ff85";

const isSupabaseConfigured =
  !SUPABASE_CONFIG.url.includes("SEU-PROJETO") &&
  !SUPABASE_CONFIG.anonKey.includes("SUA_CHAVE_ANON");

let _client = null;
function getSupabaseClient() {
  if (!isSupabaseConfigured) return null;
  if (!_client && window.supabase) {
    _client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
  }
  return _client;
}

const TICKET_STATUSES = [
  "Novo",
  "Contato Feito",
  "Aguardando Veículo",
  "Em Diagnóstico",
  "Proposta Enviada",
  "Em Serviço",
  "Finalizado"
];

/**
 * Camada de acesso a dados — todo o resto do app fala com o Supabase
 * apenas através destas funções (nunca chama o client diretamente).
 * Todas retornam { data, error } para o chamador tratar sem exceções.
 */
const TicketsAPI = {
  /**
   * Cria um novo ticket a partir dos dados do formulário público.
   * @param {object} payload - campos do ticket (ver supabase/schema.sql)
   */
  async create(payload) {
    const client = getSupabaseClient();
    if (!client) {
      return { data: null, error: { message: "Supabase não configurado (veja js/supabase.js)." } };
    }
    const row = {
      workshop_id: AUTOPRIME_WORKSHOP_ID,
      nome: payload.nome,
      telefone: payload.telefone,
      email: payload.email || null,
      marca: payload.marca,
      modelo: payload.modelo,
      ano: payload.ano || null,
      motor: payload.motor || null,
      cambio: payload.cambio || null,
      quilometragem: payload.quilometragem || null,
      sintomas: payload.sintomas || [],
      descricao: payload.descricao || null,
      status: "Novo"
      // "urgencia" não é mais enviado pelo formulário público — o banco
      // aplica o default ('agendar') sozinho. Ver nota no topo do arquivo.
    };
    // SEM .select() de propósito: INSERT+RETURNING exigiria uma policy de
    // SELECT para "anon", que não existe (e não deve existir). Não reintroduzir.
    const { error } = await client.from("tickets").insert(row);
    return { data: null, error };
  },

  /** Lista tickets, do mais novo para o mais antigo (RLS restringe à oficina do usuário logado). */
  async list() {
    const client = getSupabaseClient();
    if (!client) return { data: [], error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false });
    return { data: data || [], error };
  },

  /** Busca um único ticket por id (usado na página de detalhes). */
  async getById(id) {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    const { data, error } = await client.from("tickets").select("*").eq("id", id).single();
    return { data, error };
  },

  /** Atualiza o status de um ticket (usado pelo drag and drop do Kanban). */
  async updateStatus(id, status) {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    // Aqui o .select() é seguro: quem chama isso é sempre "authenticated"
    // (mecânico logado), que já tem policy de SELECT via is_workshop_member.
    const { data, error } = await client
      .from("tickets")
      .update({ status })
      .eq("id", id)
      .select()
      .single();
    return { data, error };
  },

  /**
   * Define, altera ou remove a data prevista do serviço.
   * @param {string} id - id do ticket
   * @param {string|null} date - "YYYY-MM-DD" ou null para remover
   */
  async updateDataPrevista(id, date) {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("tickets")
      .update({ data_prevista: date })
      .eq("id", id)
      .select()
      .single();
    return { data, error };
  },

  /**
   * Assina mudanças em tempo real na tabela tickets.
   * @param {(payload: object) => void} onChange - chamado a cada INSERT/UPDATE
   * @returns {() => void} função para cancelar a assinatura
   */
  subscribe(onChange) {
    const client = getSupabaseClient();
    if (!client) return () => {};
    const channel = client
      .channel("tickets-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, (payload) => {
        onChange(payload);
      })
      .subscribe();
    return () => client.removeChannel(channel);
  }
};

/**
 * Histórico de comunicação/eventos do ticket (tabela ticket_communications).
 * Só authenticated (mecânico) lê e escreve — RLS via is_workshop_member.
 * O evento "Ticket criado" é gravado automaticamente por um trigger no
 * banco (ver supabase/migration_002_oficinaflow_fase1.sql), não por aqui.
 */
const CommunicationsAPI = {
  /** Lista os eventos de um ticket, do mais antigo para o mais novo. */
  async list(ticketId) {
    const client = getSupabaseClient();
    if (!client) return { data: [], error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("ticket_communications")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });
    return { data: data || [], error };
  },

  /**
   * Registra um evento (ex.: "Solicitação de fotos/vídeos enviada").
   * Chamado quando o mecânico clica numa ação de WhatsApp — registra a
   * AÇÃO tomada no sistema, não confirma que o cliente recebeu a mensagem.
   */
  async logEvent(ticketId, workshopId, type, description) {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("ticket_communications")
      .insert({ ticket_id: ticketId, workshop_id: workshopId, type, description })
      .select()
      .single();
    return { data, error };
  }
};

// Exposto globalmente para os demais scripts (site público e painel).
const WorkshopAPI = {
  /** Oficina do usuário logado. Usa a função do banco (get_my_workshop);
      se ela ainda não existir, cai para a leitura direta da tabela. */
  async getCurrent() {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    const viaRpc = await client.rpc("get_my_workshop");
    if (!viaRpc.error && viaRpc.data) return { data: viaRpc.data, error: null };
    const { data, error } = await client
      .from("workshops")
      .select("id, name, logo_url")
      .limit(1)
      .maybeSingle();
    if (data) return { data, error: null };
    return { data: null, error: error || viaRpc.error || { message: "Oficina não encontrada para este usuário." } };
  },

  /** Salva nome e/ou logo. fields: { name, logo_url? } */
  async update(id, fields) {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    const args = { p_name: fields.name, p_logo_url: null, p_set_logo: false };
    if (Object.prototype.hasOwnProperty.call(fields, "logo_url")) {
      args.p_logo_url = fields.logo_url || null;
      args.p_set_logo = true;
    }
    const viaRpc = await client.rpc("update_my_workshop", args);
    if (!viaRpc.error) return { data: viaRpc.data, error: null };
    const missing = /could not find|does not exist|PGRST202|schema cache/i.test(
      (viaRpc.error.message || "") + " " + (viaRpc.error.code || ""));
    if (!missing) return { data: null, error: viaRpc.error };
    // Função ainda não criada no banco: tenta a tabela diretamente.
    const { data, error } = await client
      .from("workshops")
      .update(fields)
      .eq("id", id)
      .select("id, name, logo_url")
      .single();
    return { data, error };
  },

  /** Envia a logo (nome novo a cada envio: não precisa de upsert nem de remover a antiga). */
  async uploadLogo(workshopId, file) {
    const client = getSupabaseClient();
    if (!client) return { data: null, error: { message: "Supabase não configurado." } };
    const ext = { "image/png": "png", "image/webp": "webp" }[file.type] || "jpg";
    const bucket = client.storage.from("workshop-logos");
    const path = `${workshopId}/logo-${Date.now()}.${ext}`;
    const { error } = await bucket.upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) return { data: null, error };
    const { data } = bucket.getPublicUrl(path);
    return { data: { url: data.publicUrl }, error: null };
  },
};

window.AutoPrimeDB = { TicketsAPI, WorkshopAPI, CommunicationsAPI, TICKET_STATUSES, AUTOPRIME_WORKSHOP_ID, isSupabaseConfigured };
