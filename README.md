# AutoPrime Mecânica + OficinaFlow

Duas áreas integradas:

1. **AutoPrime Site** — site público estático (HTML/CSS/JS puro, sem build),
   com diagnóstico inteligente e orçamento por WhatsApp.
2. **OficinaFlow** — painel do mecânico (Kanban) que recebe os tickets
   salvos pelo site, via Supabase.

Fluxo: **Cliente → Formulário → Supabase → Painel Kanban → Atendimento.**

## Arquivos

```
autoprime-site/
├── css/
│   ├── style.css          → estilos do site público
│   └── dashboard.css      → estilos do painel OficinaFlow
├── js/
│   ├── main.js            → site público: interações, formulário, WhatsApp
│   ├── supabase.js        → cliente único do Supabase + acesso a dados
│   ├── diagnostico.js     → biblioteca de sintomas (AP-05 e diagnostico.html)
│   ├── dashboard.js       → lógica do Kanban (fetch, drag&drop, realtime, filtros)
│   └── auth.js            → guarda de autenticação do painel
├── dashboard/
│   ├── index.html         → painel Kanban
│   └── ticket.html        → detalhe de um ticket
├── supabase/
│   └── schema.sql          → SQL pronto para rodar no Supabase
├── diagnostico.html        → página SEO "Meu carro está com..."
├── index.html
└── README.md
```

Não há dependência de build/Node no site nem no painel — é só publicar a
pasta inteira (Netlify, ou qualquer hospedagem estática).

## Como configurar o Supabase (obrigatório para o painel funcionar de verdade)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra o **SQL Editor** do projeto e rode o conteúdo de `supabase/schema.sql`
   inteiro — ele cria a tabela `tickets`, os índices, o trigger de
   `updated_at`, habilita o Realtime e configura as policies de RLS do MVP.
3. Em **Project Settings → API**, copie a **Project URL** e a **anon public
   key**.
4. Cole as duas no topo de `js/supabase.js`:
   ```js
   const SUPABASE_CONFIG = {
     url: "https://SEU-PROJETO.supabase.co",
     anonKey: "SUA_CHAVE_ANON_PUBLICA_AQUI"
   };
   ```
5. (Opcional, recomendado antes de usar em produção) Crie um usuário em
   **Authentication → Users** para o mecânico logar no painel
   (`dashboard/index.html` pede e-mail/senha via Supabase Auth).

### Modo demonstração

Enquanto `js/supabase.js` mantiver os valores de exemplo, o site e o painel
funcionam em **modo demo**:
- o formulário do site abre o WhatsApp direto (sem salvar no banco, e sem
  bloquear o envio);
- o painel (`dashboard/index.html`) libera o acesso sem pedir login e mostra
  7 tickets de exemplo, com Kanban, drag-and-drop e filtros funcionando
  normalmente (só não persiste nem sincroniza em tempo real, porque não há
  banco configurado).

Isso permite ver a interface inteira funcionando antes de configurar o
Supabase. Assim que as chaves reais forem preenchidas, os dois lados passam
a usar o banco automaticamente — nenhum outro código precisa mudar.

## Como reaproveitar para outro cliente

A maior parte do que muda de cliente para cliente está em **um único lugar**:
o objeto `BUSINESS` no topo de `js/main.js`.

```js
const BUSINESS = {
  name: "AutoPrime Mecânica",
  whatsapp: "5511999999999",        // DDI + DDD + número, só dígitos
  phoneDisplay: "(11) 3456-7890",
  address: "Av. Fictícia, 1234 — Bairro Central, São Paulo - SP",
  hours: "Seg a Sex: 08h–18h · Sáb: 08h–13h",
  defaultWhatsMessage: "Olá! Gostaria de falar sobre o meu carro."
};
```

Edite esses seis campos e o telefone/WhatsApp/endereço/horário já atualizam
sozinhos no cabeçalho, no rodapé e nos botões flutuantes das páginas do site.

### O que mais precisa ser trocado manualmente

1. **Nome da marca e logo**: busque por `AutoPrime` em `index.html` e
   `diagnostico.html` (aparece no `<title>`, no cabeçalho e no rodapé) e troque
   pelo nome do cliente. O "AP" dentro do círculo (`.brand-mark`) é texto —
   troque pelas iniciais do cliente ou substitua por um `<img>` com a logo real.
2. **Cores**: no topo de `css/style.css`, o bloco `:root` define a paleta.
   `--accent` é a cor de destaque (hoje azul-sinal); o briefing original também
   permite vermelho — troque só essa variável para `--urgent` ou outro tom.
3. **Mapa do rodapé**: o `<iframe>` do Google Maps está com uma busca genérica
   ("oficina mecanica"). Troque a URL pelo endereço real do cliente.
4. **Textos de serviços/diferenciais/avaliações/galeria/FAQ**: estão como
   arrays no topo de `js/main.js` (`SERVICES`, `DIFFERENTIALS`, `REVIEWS`,
   `GALLERY`, `FAQ`) — dá para editar a lista sem tocar no HTML. Os sintomas
   de diagnóstico (AP-05 e `diagnostico.html`) ficam à parte, em
   `js/diagnostico.js` (array `DIAGNOSTICS`).
5. **Redes sociais**: os links do Instagram/Facebook no rodapé estão como `#`
   — substitua pelas URLs reais.
6. **Cada oficina que comprar o OficinaFlow** precisa do próprio projeto
   Supabase (ou, quando a arquitetura multi-oficina for implementada, de um
   `oficina_id` próprio — ver nota de segurança em `supabase/schema.sql`).

## AP-05 — Diagnóstico Inteligente

A seção "O que o seu carro está sentindo?" mostra 10 sintomas comuns como
cards clicáveis (um aberto por vez). Cada card tem explicação, possíveis
causas, um alerta opcional e dois botões:

- **Solicitar orçamento** — rola até o formulário de 5 passos logo abaixo e
  já marca o sintoma escolhido no passo 2.
- **Falar sobre esse problema no WhatsApp** — abre o WhatsApp com uma
  mensagem pronta mencionando o sintoma.

A mesma central de sintomas aparece em `diagnostico.html` (página de SEO);
lá, como não há formulário na página, o botão "Solicitar orçamento" navega
para `index.html?sintoma=<nome>#orcamento`, que abre o formulário já com o
sintoma marcado.

Tudo isso vem de um único array (`DIAGNOSTICS` em `js/diagnostico.js`) —
adicionar um sintoma novo é só acrescentar um item nesse array; a interface
inteira (grade, card, botões) se atualiza sozinha. Essa mesma estrutura foi
pensada para, no futuro, ser alimentada por um serviço de IA em vez de uma
lista fixa, sem precisar reescrever a renderização.

## Integração com o Supabase (o que acontece ao enviar o orçamento)

1. O formulário valida os campos obrigatórios (nome, telefone, marca, modelo).
2. Salva o ticket no Supabase (`TicketsAPI.create`, em `js/supabase.js`).
3. **Só depois de confirmar sucesso** é que o WhatsApp abre.
4. Se o Supabase falhar, o WhatsApp **não abre**, e uma mensagem de erro
   aparece no formulário — os dados do cliente continuam preenchidos na tela
   para tentar de novo (nada se perde).
5. O botão de envio fica desabilitado durante o envio, para não duplicar
   tickets em cliques repetidos.

## Painel OficinaFlow (`dashboard/`)

- **`dashboard/index.html`** — Kanban com as 7 colunas de status. Cada card
  mostra nome, telefone, veículo, urgência (com cor), data relativa e um
  resumo da descrição. Arrastar um card para outra coluna atualiza o status
  no Supabase imediatamente (com rollback visual se a atualização falhar).
  No topo, estatísticas (tickets hoje, novos, em andamento, finalizados) e
  filtros por texto, status e ordenação por data.
- **`dashboard/ticket.html`** — abre ao clicar num card: todos os dados do
  cliente e do veículo, sintomas como chips, descrição completa, urgência
  em destaque, campo de histórico (placeholder para uma futura linha do
  tempo) e um seletor para mudar o status na hora.
- **Tempo real**: com o Supabase configurado, um ticket novo enviado pelo
  site aparece no Kanban de qualquer mecânico com o painel aberto, sem
  precisar atualizar a página (Supabase Realtime).
- **Autenticação**: `js/auth.js` usa Supabase Auth (e-mail/senha). Em modo
  demo (Supabase não configurado), o login é pulado automaticamente.

## Segurança e próximos passos (arquitetura já preparada, não implementados agora)

- As policies de RLS em `supabase/schema.sql` são deliberadamente abertas
  (qualquer chave anon lê/escreve) para o MVP funcionar com uma oficina só.
  Antes de vender para mais de uma oficina, adicione uma coluna
  `oficina_id`, autentique de verdade cada mecânico e restrinja as policies
  por oficina.
- Diagnóstico assistido por IA: hoje `DIAGNOSTICS` é uma lista fixa em
  `js/diagnostico.js`; a função `renderDiagnosticGrid` já está isolada da
  fonte de dados, então trocar por uma chamada de API não deve exigir
  mudanças na interface.
- Histórico do ticket: a tabela já tem `created_at`/`updated_at`; falta uma
  tabela `ticket_events` (ou similar) para registrar cada mudança de status
  e alimentar a linha do tempo que hoje é só um placeholder em
  `dashboard/ticket.html`.

## Sobre as fotos

O briefing original pedia fotos reais da oficina. Como não recebi fotos do
cliente, usei ilustrações em SVG (ícones de linha, no mesmo estilo em todo o
site) em vez de imagens de banco de imagens genéricas — isso evita o visual
"template pronto" e funciona como placeholder até haver fotos reais. Quando o
cliente enviar fotos, o mais simples é:

- Na seção **Galeria** (`#galeria` em `index.html`): trocar cada
  `.gallery-item` por uma tag `<img>` com a foto real, mantendo a classe
  `.gallery-item` para herdar o hover/zoom.
- No **Hero**: pode-se adicionar uma foto de fundo com baixa opacidade atrás
  do painel de diagnóstico, sem remover o painel (ele é o elemento de
  identidade visual do produto).

## Limitação conhecida (mencionada no próprio site)

O link `wa.me` do WhatsApp não permite anexar imagens automaticamente — por
isso, ao clicar em "Enviar orçamento", a conversa abre pronta com o texto
formatado e o cliente arrasta as fotos manualmente na conversa. Isso já está
explicado para o usuário final na etapa 5 do formulário.

