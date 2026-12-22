-- Um carrossel: produto lido do link, texto do Sonnet (editável) e URL de cada imagem
create table if not exists carousels (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  product jsonb not null,
  spec jsonb not null,
  images jsonb not null default '{}',
  regens int not null default 0 -- trocas de imagem já feitas (limite no código)
);
alter table carousels add column if not exists regens int not null default 0;
alter table carousels add column if not exists style text not null default 'classico'; -- ver lib/styles.ts
alter table carousels add column if not exists layout text not null default 'mosaico'; -- ver lib/layouts.ts
-- a IA escreve em segundo plano: o carrossel aparece na lista como 'gerando' (spec ainda nulo), vira 'fotos' (texto pronto, fotos saindo) e depois 'pronto'; ou 'erro'
alter table carousels add column if not exists status text not null default 'pronto';
alter table carousels add column if not exists error text;
alter table carousels alter column spec drop not null;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now(),
  plan text not null default 'free',          -- free | iniciante | criador | escala (ver lib/plans.ts)
  plan_since timestamptz not null default now(),
  wants_plan text                              -- pediu para assinar (venda manual por Pix até ter checkout)
);
alter table carousels add column if not exists user_id uuid references users(id);
create index if not exists carousels_user on carousels (user_id, created_at desc);

-- código de 6 dígitos guardado só como hash
create table if not exists login_codes (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0
);

-- cookie guarda o token; o banco guarda só o hash
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);

-- conta do TikTok conectada (Login Kit); tokens criptografados com a chave do app (lib/tiktok.ts)
create table if not exists tiktok (
  user_id uuid primary key references users(id) on delete cascade,
  open_id text not null,
  name text not null default '',
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  refresh_expires_at timestamptz not null
);
