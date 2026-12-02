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
