-- casadobud · Lote 2 (chat 2.2): resumo_participante + anexo_extracao (cache por conversa)
-- Persistência pedida no catálogo 2.2. RLS pelos donos da conversa; extracao some com a conversa.

create table if not exists casadobud.resumo_participante (
  id uuid primary key default gen_random_uuid(),
  instituicao_id uuid not null references casadobud.instituicao (id) on delete cascade,
  participante_id uuid not null,
  versao integer not null check (versao >= 1),
  gerado_em timestamptz not null default now(),
  gerado_por uuid not null,
  periodo jsonb,
  resumo_spec jsonb not null,
  dados jsonb not null,
  unique (participante_id, versao)
);

create index if not exists resumo_participante_participante_idx
  on casadobud.resumo_participante (participante_id, versao desc);

alter table casadobud.resumo_participante enable row level security;

create table if not exists casadobud.anexo_extracao (
  conversa_id uuid not null references casadobud.chat_conversa (id) on delete cascade,
  anexo_id uuid not null,
  membro_id uuid not null,
  tipo text not null check (tipo in ('imagem', 'pdf')),
  resumo text not null,
  periodo_coberto jsonb,
  series jsonb not null default '[]'::jsonb,
  nomes_nao_ligados jsonb not null default '[]'::jsonb,
  usos_sugeridos jsonb not null default '[]'::jsonb,
  avisos jsonb not null default '[]'::jsonb,
  objetivo_registrado text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (conversa_id, anexo_id)
);

create index if not exists anexo_extracao_membro_idx
  on casadobud.anexo_extracao (membro_id, conversa_id);

alter table casadobud.anexo_extracao enable row level security;

drop policy if exists anexo_extracao_dono on casadobud.anexo_extracao;
create policy anexo_extracao_dono on casadobud.anexo_extracao
  for all
  using (
    exists (
      select 1
      from casadobud.chat_conversa c
      join casadobud.membro m on m.id = c.membro_id
      where c.id = anexo_extracao.conversa_id
        and m.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from casadobud.chat_conversa c
      join casadobud.membro m on m.id = c.membro_id
      where c.id = anexo_extracao.conversa_id
        and m.user_id = auth.uid()
        and m.id = anexo_extracao.membro_id
    )
  );

comment on table casadobud.anexo_extracao is
  'Cache de ler_anexo por conversa; fora de backup analítico; apagar com a conversa.';

comment on table casadobud.resumo_participante is
  'Histórico de resumir_participante / botão Resumo do Bud; só insert + leitura do mais recente.';
