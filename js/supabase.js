/* =========================================================
   supabase.js — cliente único do Supabase + camada de acesso a dados
   Carregado em: index.html, dashboard/index.html, dashboard/ticket.html
   Depende do CDN do @supabase/supabase-js (incluído antes deste arquivo).
   ========================================================= */

/**
 * CONFIGURAÇÃO
 * Preencha com os dados do seu projeto Supabase
 * (Project Settings → API no painel do Supabase).
 * A "anon key" é pública por design — pode ficar no front-end.
 */
const SUPABASE_CONFIG = {
  url: "https://fzslmazozqqxyjmekekn.supabase.co",
  anonKey: "sb_publishable_SQJpmwPZlm8E4uaxTIBVZQ_kmxrlZsO",
};

const isSupabaseConfigured =
  !SUPABASE_CONFIG.url.includes("SEU-PROJETO") &&
  !SUPABASE_CONFIG.anonKey.includes("SUA_CHAVE_ANON");

const AUTOPRIME_WORKSHOP_ID = "77259c9d-f7fc-4bf1-b13e-1f9353c4ff85";

let _client = null;
function getSupabaseClient() {
  if (!isSupabaseConfigured) return null;
  if (!_client && window.supabase) {
    _client = window.supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.anonKey,
    );
  }
  return _client;
}

const TICKET_STATUSES = [
  "Novo",
  "Contato Feito",
  "Aguardando Veículo",
  "Em Diagnóstico",
  "Orçamento Enviado",
  "Em Serviço",
  "Finalizado",
];

/**
 * Camada de acesso a dados — todo o resto do app fala com o Supabase
 * apenas através destas funções (nunca chama o client diretamente).
 * Todas retornam { data, error } para o chamador tratar sem exceções.
 */
const TicketsAPI = {
  /**
   * Cria um novo ticket a partir dos dados do formulário de orçamento.
   * @param {object} payload - campos do ticket (ver supabase/schema.sql)
   */
  async create(payload) {
    const client = getSupabaseClient();
    if (!client) {
      return {
        data: null,
        error: { message: "Supabase não configurado (veja js/supabase.js)." },
      };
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
      urgencia: payload.urgencia || "agendar",
      status: "Novo",
    };
    const { data, error } = await client.from("tickets").insert(row);
    return { data: null, error };
  },

  /** Lista tickets, do mais novo para o mais antigo. */
  async list() {
    const client = getSupabaseClient();
    if (!client)
      return { data: [], error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false });
    return { data: data || [], error };
  },

  /** Busca um único ticket por id (usado na página de detalhes). */
  async getById(id) {
    const client = getSupabaseClient();
    if (!client)
      return { data: null, error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("tickets")
      .select("*")
      .eq("id", id)
      .single();
    return { data, error };
  },

  /** Atualiza o status de um ticket (usado pelo drag and drop do Kanban). */
  async updateStatus(id, status) {
    const client = getSupabaseClient();
    if (!client)
      return { data: null, error: { message: "Supabase não configurado." } };
    const { data, error } = await client
      .from("tickets")
      .update({ status })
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tickets" },
        (payload) => {
          onChange(payload);
        },
      )
      .subscribe();
    return () => client.removeChannel(channel);
  },
};

// Exposto globalmente para os demais scripts (site público e painel).
window.AutoPrimeDB = { TicketsAPI, TICKET_STATUSES, isSupabaseConfigured };
