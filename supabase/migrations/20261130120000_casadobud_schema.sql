-- casadobud schema · Onda 0
-- Fonte: Contrato §2 + Spec §7.1 (nomenclatura harmonizada 09/11/2026)
-- TODO(Bruno): aplicar no projeto Supabase "Bud - MVP" (cwruzarryygypeoncbre);
--              confirmar pasta de seeds e analytics; gerar types com `supabase gen types`.

create schema if not exists casadobud;

-- Schema não exposto ao papel authenticated do app via PostgREST (service role / RPCs).
revoke all on schema casadobud from public;
grant usage on schema casadobud to postgres, service_role;
-- authenticated acessa só via views/RPCs liberadas abaixo
grant usage on schema casadobud to authenticated;


do $$ begin
  create type casadobud.tipo_instituicao as enum ('clube','escola','empresa','clinica','outro');
exception when duplicate_object then null;
end $$;

create table casadobud.instituicao (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo casadobud.tipo_instituicao not null,
  trilha text generated always as (case when tipo = 'clube' then 'clube' else 'instituicao' end) stored,
  cnpj text,
  contrato_inicio date, contrato_fim date,
  modulos text[] not null default '{uso,risco,mensagem}',
  termo_versao text not null,
  clausula_pesquisa_ok boolean not null default false,
  estado text not null default 'implantacao' check (estado in ('implantacao','ativa','encerrada')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint modulos_por_trilha check (
    (tipo = 'clube' and not ('pesquisa_saude' = any(modulos)))
    or (tipo <> 'clube' and not (modulos && '{smhat2,checkin,rastreios}'))
  )
);

create table casadobud.grupo (
  id uuid primary key default gen_random_uuid(),
  instituicao_id uuid not null references casadobud.instituicao(id),
  nome text not null,
  criado_em timestamptz not null default now(),
  arquivado_em timestamptz
);
create unique index on casadobud.grupo (instituicao_id, lower(nome));

create table casadobud.membro (                -- psicólogo, gestão, admin da instituição
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  instituicao_id uuid not null references casadobud.instituicao(id),
  papel text not null check (papel in ('psicologo','gestao','admin_instituicao')),
  nome text not null, email text not null, crp text, telefone text,
  ativo boolean not null default true, responsavel boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table casadobud.membro add constraint membro_unico unique (user_id, instituicao_id),
  add constraint crp_do_psicologo check (papel <> 'psicologo' or crp is not null);
create unique index membro_um_responsavel on casadobud.membro (instituicao_id) where responsavel;

create table casadobud.membro_grupo (
  membro_id uuid references casadobud.membro(id),
  grupo_id uuid references casadobud.grupo(id),
  primary key (membro_id, grupo_id)
);

create table casadobud.plano_emergencia (
  instituicao_id uuid primary key references casadobud.instituicao(id),
  contato_primario_id uuid not null references casadobud.membro(id),
  canais_primario text[] not null default '{push_web,email}',
  contato_secundario_nome text not null,
  contato_secundario_papel text,
  contato_secundario_telefone text not null,
  contato_secundario_email text not null,
  sla_reconhecimento_min int not null default 60 check (sla_reconhecimento_min between 15 and 120),
  orientacao_texto text,
  versao int not null default 1,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid
);

-- link do psicólogo (09/11/2026): substitui casadobud.convite; criado junto com a conta do psicólogo
create table casadobud.link_convite (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references casadobud.membro(id),
  instituicao_id uuid not null references casadobud.instituicao(id),
  grupo_id uuid not null references casadobud.grupo(id),
  slug text not null unique,                 -- falecombud.com.br/c/{slug}
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create index on casadobud.link_convite (membro_id) where ativo;

create table casadobud.consentimento (
  id uuid primary key default gen_random_uuid(),
  participante_id uuid not null references auth.users(id),
  link_convite_id uuid references casadobud.link_convite(id),
  instituicao_id uuid not null references casadobud.instituicao(id),
  tipo text not null check (tipo in ('termo_vinculo','resumo_conversa','pesquisa_lab')),
  versao text not null,
  aceito_em timestamptz not null default now(),
  origem text not null default 'app' check (origem in ('app')),
  revogado_em timestamptz,
  ip_hash text, user_agent text
);
create index on casadobud.consentimento (participante_id, tipo) where revogado_em is null;

create table casadobud.vinculo_instituicao (
  id uuid primary key default gen_random_uuid(),
  participante_id uuid not null references auth.users(id),
  instituicao_id uuid not null references casadobud.instituicao(id),
  grupo_id uuid not null references casadobud.grupo(id),
  link_convite_id uuid not null references casadobud.link_convite(id),
  consentimento_id uuid not null references casadobud.consentimento(id),
  origem text not null default 'link' check (origem in ('link')),
  nome_exibicao text,
  inicio timestamptz not null default now(),
  fim timestamptz,
  motivo_fim text check (motivo_fim in ('revogado_pelo_participante','desvinculado_pela_instituicao','contrato_encerrado','conta_excluida'))
);
create unique index vinculo_um_ativo on casadobud.vinculo_instituicao (participante_id) where fim is null;
create index on casadobud.vinculo_instituicao (grupo_id) where fim is null;

-- Bud Premium institucional: vínculo ativo = Premium no app (nome final no app [DECISÃO DO BRUNO])

-- participante como a casadobud enxerga (Spec §7.1 usa esta view; não existe tabela participante)

-- [INSTITUIÇÃO]
create table casadobud.pesquisa_saude (
  id uuid primary key, -- = id da pesquisa no app [DECISÃO DO BRUNO]
  participante_id uuid not null references auth.users(id),
  instituicao_id uuid not null, grupo_id uuid not null,
  ciclo int not null, concluida_em timestamptz not null, instrumento_versao text not null,
  phq2 smallint check (phq2 between 0 and 6), gad2 smallint check (gad2 between 0 and 6),
  phq2_positivo boolean generated always as (phq2 >= 3) stored,
  gad2_positivo boolean generated always as (gad2 >= 3) stored,
  qv_mobilidade smallint, qv_cuidados smallint, qv_atividades smallint, qv_dor smallint, qv_ansiedade_depressao smallint,
  qv_regua smallint check (qv_regua between 0 and 100),
  servicos jsonb not null default '{}',
  trab_horas_perdidas_saude numeric, trab_horas_trabalhadas numeric,
  trab_prejuizo_produtividade smallint, trab_prejuizo_atividades smallint, trab_pct_perda_total numeric,
  calculado_em timestamptz not null default now(), calculo_versao text not null
);
create index on casadobud.pesquisa_saude (grupo_id, concluida_em desc);
create index on casadobud.pesquisa_saude (participante_id, concluida_em desc);

create table casadobud.pesquisa_saude_resposta (
  pesquisa_id uuid references casadobud.pesquisa_saude(id) on delete cascade,
  item_codigo text, valor jsonb not null,
  primary key (pesquisa_id, item_codigo)
);

-- [COMUM]
create table casadobud.uso_diario (
  participante_id uuid not null references auth.users(id),
  dia date not null,
  instituicao_id uuid not null, grupo_id uuid not null,
  conversas_texto int not null default 0, mensagens_pessoa int not null default 0,
  sessoes_voz int not null default 0, minutos_voz numeric(6,1) not null default 0,
  atividades_concluidas int not null default 0, atividades_por_tipo jsonb not null default '{}',
  carta_aberta boolean not null default false, abriu_app boolean not null default false,
  gerado_em timestamptz not null default now(),
  primary key (participante_id, dia)
);
create index on casadobud.uso_diario (grupo_id, dia);

create table casadobud.alerta (
  id uuid primary key default gen_random_uuid(),
  instituicao_id uuid not null, grupo_id uuid not null,
  participante_id uuid not null references auth.users(id),
  nivel text not null check (nivel in ('vermelho','ambar','azul','cinza')),
  origem text not null,
  categoria text,
  urgente boolean not null default false,
  estado text not null default 'aberto' check (estado in ('aberto','notificado','reconhecido','escalado','contato_registrado','encerrado','falso_positivo')),
  detectado_em timestamptz not null, criado_em timestamptz not null default now(),
  sla_reconhecimento_ate timestamptz, sla_contato_ate timestamptz,
  reconhecido_em timestamptz, reconhecido_por uuid,
  escalado_em timestamptz,
  contato_registrado_em timestamptz, desfecho text,
  encerrado_em timestamptz,
  dedupe_chave text not null,
  deteccoes int not null default 1
);
create unique index alerta_aberto_unico on casadobud.alerta (dedupe_chave) where estado not in ('encerrado','falso_positivo');
create index on casadobud.alerta (instituicao_id, estado, nivel, criado_em desc);

create table casadobud.alerta_evento (
  id bigint generated always as identity primary key,
  alerta_id uuid not null references casadobud.alerta(id),
  tipo text not null, ator_tipo text not null, ator_id uuid,
  payload jsonb not null default '{}', criado_em timestamptz not null default now()
);

create table casadobud.alerta_contato (            -- registro de contato (tela 147:650)
  id uuid primary key default gen_random_uuid(),
  alerta_id uuid not null references casadobud.alerta(id),
  membro_id uuid not null references casadobud.membro(id),
  com_quem text not null, canal text, desfecho text not null, nota text,
  criado_em timestamptz not null default now()
);

create table casadobud.notificacao_psicologo (
  id uuid primary key default gen_random_uuid(),
  alerta_id uuid references casadobud.alerta(id), mensagem_id uuid,
  destinatario_tipo text not null, psicologo_id uuid, destino text not null,
  canal text not null check (canal in ('push_web','email','sms')),
  modelo text not null, status text not null default 'pendente',
  tentativa int not null default 0, idempotencia text not null unique,
  enviado_em timestamptz, entregue_em timestamptz, erro text
);

create table casadobud.evento_outbox (
  id bigint generated always as identity primary key,
  nome text not null, versao int not null default 1,
  chave_idempotencia text not null unique,
  payload jsonb not null, criado_em timestamptz not null default now(),
  processado_em timestamptz, tentativas int not null default 0,
  proxima_tentativa_em timestamptz not null default now(), erro text
);

create table casadobud.auditoria_acesso (
  id bigint generated always as identity primary key,
  ator_id uuid, ator_papel text not null, acao text not null,
  alvo_tipo text, alvo_id uuid, payload jsonb not null default '{}',
  criado_em timestamptz not null default now()
);

-- append-only
create function casadobud.bloqueia_mudanca() returns trigger language plpgsql as $$
begin raise exception 'tabela append-only'; end $$;
create trigger alerta_evento_ro before update or delete on casadobud.alerta_evento for each row execute function casadobud.bloqueia_mudanca();
create trigger auditoria_ro before update or delete on casadobud.auditoria_acesso for each row execute function casadobud.bloqueia_mudanca();

-- lado app
create table public.risco_deteccao (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  mensagem_id uuid, sessao_voz_id text, turno int,
  origem text not null check (origem in ('chat_texto','chat_voz')),
  nivel text not null check (nivel in ('atencao','alto','iminente')),
  categoria text, regra_disparada text[], modelo text, modelo_confianca numeric,
  classificador_versao text not null, acolhimento_exibido boolean not null default false,
  alerta_id uuid, criado_em timestamptz not null default now()
);
alter table public.risco_deteccao enable row level security; -- sem policy: só service_role

-- RLS do psicólogo
create function casadobud.psicologo_ve(p uuid) returns boolean
language sql stable security definer set search_path = casadobud as $$
  select exists (
    select 1 from vinculo_instituicao v
    join membro_grupo mg on mg.grupo_id = v.grupo_id
    join membro m on m.id = mg.membro_id and m.ativo and m.papel = 'psicologo'
    where v.participante_id = p and m.user_id = auth.uid()
      and (v.fim is null or v.motivo_fim <> 'revogado_pelo_participante')
  ) $$;

create view casadobud.v_direito_premium as
  select v.participante_id, 'premium_institucional'::text as direito,
         'instituicao'::text as assinatura_origem, v.instituicao_id, v.inicio
  from casadobud.vinculo_instituicao v
  where v.fim is null;
create view casadobud.v_participante with (security_invoker = true) as
  select v.participante_id, v.instituicao_id, v.grupo_id, v.nome_exibicao,
         case when v.fim is null then 'ativo' else 'revogado' end as status,
         c.aceito_em as termo_aceito_em, v.inicio as vinculado_em, v.fim as revogado_em
  from casadobud.vinculo_instituicao v
  join casadobud.consentimento c on c.id = v.consentimento_id
  where casadobud.psicologo_ve(v.participante_id);


alter table casadobud.alerta enable row level security;
create policy alerta_psicologo_le on casadobud.alerta for select using (casadobud.psicologo_ve(participante_id));
alter table casadobud.uso_diario enable row level security;
create policy uso_psicologo_le on casadobud.uso_diario for select using (casadobud.psicologo_ve(participante_id));
alter table casadobud.pesquisa_saude enable row level security;
create policy ps_psicologo_le on casadobud.pesquisa_saude for select using (casadobud.psicologo_ve(participante_id));
-- demais tabelas: enable rls sem policy (acesso só via RPC security definer)

-- Realtime da fila de alertas
alter publication supabase_realtime add table casadobud.alerta;

-- [CLUBE] (resumo; colunas completas nos toggles acima)
create table casadobud.smhat_janela (id uuid primary key default gen_random_uuid(), participante_id uuid not null, grupo_id uuid not null, tipo text not null, evento_gatilho_id uuid, abre_em timestamptz not null, fecha_em timestamptz not null, estado text not null default 'agendada', passo_final smallint, escores jsonb, flags jsonb, item9 smallint, concluida_em timestamptz, calculo_versao text);
create table casadobud.smhat_resposta (janela_id uuid references casadobud.smhat_janela(id), instrumento text, item smallint, opcao_id text not null, valor smallint not null, respondido_em timestamptz not null default now(), primary key (janela_id, instrumento, item));
create table casadobud.checkin_prescrito (id uuid primary key default gen_random_uuid(), lote_id uuid not null, participante_id uuid not null, psicologo_id uuid not null, cadencia text not null check (cadencia in ('diario','3x_semana','semanal')), dias_semana smallint[], duracao_semanas smallint not null check (duracao_semanas in (2,4,8)), contexto text not null check (contexto in ('pos_lesao','viagem','pre_competicao','outro')), contexto_outro text, horario_lembrete time not null default '09:00', inicio date not null, fim date generated always as (inicio + duracao_semanas * 7) stored, estado text not null default 'ativa', criado_em timestamptz not null default now());
create table casadobud.checkin_resposta (prescricao_id uuid references casadobud.checkin_prescrito(id), participante_id uuid not null, dia date not null, sono smallint check (sono between 1 and 7), fadiga smallint check (fadiga between 1 and 7), dor smallint check (dor between 1 and 7), estresse smallint check (estresse between 1 and 7), humor smallint check (humor between 1 and 7), composto smallint generated always as (sono+fadiga+dor+estresse+humor) stored, z_composto numeric, z_itens jsonb, respondido_em timestamptz not null default now(), primary key (prescricao_id, dia));
create table casadobud.rastreio (id uuid primary key default gen_random_uuid(), participante_id uuid not null, psicologo_id uuid not null, instrumento text not null check (instrumento in ('asrs6','mdq','pgsi','pg13r','ocir','pq16')), origem text not null check (origem in ('visao_atleta','fila_alertas','chat_casadobud')), alerta_id uuid, motivo text, enviado_em timestamptz not null default now(), expira_em timestamptz not null, estado text not null default 'pendente', respostas jsonb, escore smallint, positivo boolean, motivo_recusa text, concluido_em timestamptz);
create table casadobud.evento_gatilho (id uuid primary key default gen_random_uuid(), participante_id uuid not null, tipo text not null check (tipo in ('lesao','cirurgia','deselecao','grande_competicao','queda_performance','suspeita_assedio_abuso','transicao_carreira','outro')), data_evento date not null, registrado_por uuid not null, nota text, janela_id uuid, criado_em timestamptz not null default now());
create table casadobud.passo3_registro (id uuid primary key default gen_random_uuid(), participante_id uuid not null, janela_id uuid, alerta_id uuid, psicologo_id uuid not null, eixos jsonb not null, desfecho text not null check (desfecho in ('tratar_aqui','rastrear_mais','encaminhar')), nota_clinica text, registrado_em timestamptz not null default now());
-- [COMUM] comunicação
create table casadobud.mensagem_psicologo (id uuid primary key default gen_random_uuid(), participante_id uuid not null, psicologo_id uuid not null, texto text not null check (char_length(texto) <= 500), tipo text not null, enviada_em timestamptz not null default now(), entregue_em timestamptz, lida_em timestamptz, expira_em timestamptz not null);
create table casadobud.resumo_conversa (id uuid primary key default gen_random_uuid(), participante_id uuid not null, consentimento_id uuid not null references casadobud.consentimento(id), periodo_de date not null, periodo_ate date not null, temas text[], resumo text check (char_length(resumo) <= 1200), aprovado_pela_pessoa_em timestamptz, gerado_em timestamptz not null default now());

-- Vocabulário (card Vocabulário por tipo de instituição)
create table if not exists casadobud.vocabulario (
  tipo_instituicao casadobud.tipo_instituicao not null,
  chave text not null,
  singular text not null,
  plural text not null,
  genero text check (genero in ('m','f','n')),
  primary key (tipo_instituicao, chave)
);

create table if not exists casadobud.vocabulario_override (
  instituicao_id uuid not null references casadobud.instituicao(id) on delete cascade,
  chave text not null,
  singular text not null,
  plural text not null,
  primary key (instituicao_id, chave)
);

-- Preferências do membro (tema / notificações)
create table if not exists casadobud.membro_preferencia (
  membro_id uuid primary key references casadobud.membro(id) on delete cascade,
  tema text not null default 'escuro' check (tema in ('escuro','claro')),
  notificacoes jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

-- Dashboard / gráficos / chat (casadobud UI)
create table if not exists casadobud.dashboard (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null unique references casadobud.membro(id) on delete cascade,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists casadobud.dashboard_card (
  id uuid primary key default gen_random_uuid(),
  dashboard_id uuid not null references casadobud.dashboard(id) on delete cascade,
  titulo_token text not null,
  spec jsonb not null default '{}'::jsonb,
  origem text not null default 'padrao' check (origem in ('padrao','chat','builder')),
  ordem int not null default 0,
  excluido_em timestamptz,
  criado_em timestamptz not null default now()
);

create table if not exists casadobud.dashboard_card_versao (
  id bigint generated always as identity primary key,
  card_id uuid not null references casadobud.dashboard_card(id) on delete cascade,
  spec jsonb not null,
  criado_em timestamptz not null default now()
);

create table if not exists casadobud.grafico_rascunho (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references casadobud.membro(id) on delete cascade,
  spec jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  excluido_em timestamptz
);

create table if not exists casadobud.grafico_rascunho_versao (
  id bigint generated always as identity primary key,
  rascunho_id uuid not null references casadobud.grafico_rascunho(id) on delete cascade,
  spec jsonb not null,
  criado_em timestamptz not null default now()
);

create table if not exists casadobud.chat_conversa (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references casadobud.membro(id) on delete cascade,
  titulo text,
  atualizada_em timestamptz not null default now(),
  criada_em timestamptz not null default now(),
  excluida_em timestamptz
);

create table if not exists casadobud.chat_turno (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references casadobud.chat_conversa(id) on delete cascade,
  cliente_turno_id text not null,
  estado text not null default 'em_andamento',
  criado_em timestamptz not null default now(),
  unique (conversa_id, cliente_turno_id)
);

create table if not exists casadobud.chat_mensagem (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references casadobud.chat_conversa(id) on delete cascade,
  turno_id uuid references casadobud.chat_turno(id),
  papel text not null check (papel in ('user','assistant','system','tool')),
  conteudo text not null default '',
  criado_em timestamptz not null default now()
);

create table if not exists casadobud.acao_pendente (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references casadobud.membro(id) on delete cascade,
  tipo text not null,
  payload jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default (now() + interval '15 minutes'),
  confirmada_em timestamptz
);

create table if not exists casadobud.tool_call_auditoria (
  id bigint generated always as identity primary key,
  membro_id uuid,
  tool text not null,
  args jsonb not null default '{}'::jsonb,
  resultado jsonb,
  criado_em timestamptz not null default now()
);

create table if not exists casadobud.sinal_risco_seed (
  id uuid primary key default gen_random_uuid(),
  participante_id uuid not null,
  instituicao_id uuid not null,
  grupo_id uuid not null,
  nivel text not null,
  categoria text,
  detectado_em timestamptz not null default now()
);

create table if not exists casadobud.calendario (
  id uuid primary key default gen_random_uuid(),
  instituicao_id uuid not null references casadobud.instituicao(id),
  grupo_id uuid references casadobud.grupo(id),
  titulo text not null,
  inicia_em timestamptz not null,
  termina_em timestamptz,
  tipo text
);

-- link_convite: um ativo por membro+grupo; só psicólogo
create unique index if not exists link_convite_ativo_unico
  on casadobud.link_convite (membro_id, grupo_id) where ativo;

create or replace function casadobud.fn_trilha(p_instituicao_id uuid)
returns text
language sql
stable
security definer
set search_path = casadobud
as $$
  select trilha from instituicao where id = p_instituicao_id;
$$;

create or replace function casadobud.fn_membro_atual()
returns table (
  membro_id uuid,
  papel text,
  instituicao_id uuid,
  tipo casadobud.tipo_instituicao,
  trilha text,
  grupos uuid[]
)
language sql
stable
security definer
set search_path = casadobud
as $$
  select m.id, m.papel, m.instituicao_id, i.tipo, i.trilha,
         coalesce(array_agg(mg.grupo_id) filter (where mg.grupo_id is not null), '{}')
  from membro m
  join instituicao i on i.id = m.instituicao_id
  left join membro_grupo mg on mg.membro_id = m.id
  where m.user_id = auth.uid() and m.ativo
  group by m.id, m.papel, m.instituicao_id, i.tipo, i.trilha
  limit 1;
$$;

-- k ≥ 5 helper for aggregated RPCs
create or replace function casadobud.fn_aplicar_k_anonimato(p_k bigint, p_valor numeric)
returns jsonb
language sql
immutable
as $$
  select case
    when p_k is null or p_k < 5 then jsonb_build_object('valor', null, 'supressao', 'K_ANONIMATO', 'k', p_k)
    else jsonb_build_object('valor', p_valor, 'supressao', null, 'k', p_k)
  end;
$$;

create or replace function casadobud.fn_registrar_auditoria(
  p_acao text,
  p_alvo_tipo text default null,
  p_alvo_id uuid default null,
  p_payload jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_papel text;
begin
  select papel into v_papel from membro where user_id = auth.uid() and ativo limit 1;
  insert into auditoria_acesso (ator_id, ator_papel, acao, alvo_tipo, alvo_id, payload)
  values (auth.uid(), coalesce(v_papel, 'anon'), p_acao, p_alvo_tipo, p_alvo_id, coalesce(p_payload, '{}'::jsonb));
end;
$$;

-- Views seed-first (Onda 5 troca origem sem mudar colunas)
create or replace view casadobud.v_uso_diario with (security_invoker = true) as
  select * from casadobud.uso_diario u
  where casadobud.psicologo_ve(u.participante_id);

create or replace view casadobud.v_pesquisa_saude with (security_invoker = true) as
  select * from casadobud.pesquisa_saude p
  where casadobud.fn_trilha(p.instituicao_id) = 'instituicao'
    and casadobud.psicologo_ve(p.participante_id);

create or replace view casadobud.v_smhat2_resposta with (security_invoker = true) as
  select j.* from casadobud.smhat_janela j
  join casadobud.grupo g on g.id = j.grupo_id
  where casadobud.fn_trilha(g.instituicao_id) = 'clube'
    and casadobud.psicologo_ve(j.participante_id);

create or replace view casadobud.v_checkin with (security_invoker = true) as
  select r.*, c.participante_id as prescrito_participante_id
  from casadobud.checkin_resposta r
  join casadobud.checkin_prescrito c on c.id = r.prescricao_id
  where casadobud.psicologo_ve(c.participante_id);

create or replace view casadobud.v_rastreio_opcional with (security_invoker = true) as
  select * from casadobud.rastreio t
  where casadobud.psicologo_ve(t.participante_id);

create or replace view casadobud.v_sinal_risco with (security_invoker = true) as
  select * from casadobud.sinal_risco_seed s
  where casadobud.psicologo_ve(s.participante_id);

create or replace view casadobud.v_atividade_evento with (security_invoker = true) as
  select e.id, e.participante_id, e.tipo, e.data_evento, e.criado_em
  from casadobud.evento_gatilho e
  where casadobud.psicologo_ve(e.participante_id);

-- append-only also for tool_call_auditoria
create trigger tool_call_auditoria_ro
  before update or delete on casadobud.tool_call_auditoria
  for each row execute function casadobud.bloqueia_mudanca();

-- RLS adicional (membro / instituição / preferências / dashboard / chat)
alter table casadobud.instituicao enable row level security;
alter table casadobud.grupo enable row level security;
alter table casadobud.membro enable row level security;
alter table casadobud.membro_grupo enable row level security;
alter table casadobud.plano_emergencia enable row level security;
alter table casadobud.link_convite enable row level security;
alter table casadobud.vinculo_instituicao enable row level security;
alter table casadobud.membro_preferencia enable row level security;
alter table casadobud.dashboard enable row level security;
alter table casadobud.dashboard_card enable row level security;
alter table casadobud.chat_conversa enable row level security;
alter table casadobud.chat_mensagem enable row level security;
alter table casadobud.chat_turno enable row level security;
alter table casadobud.acao_pendente enable row level security;
alter table casadobud.grafico_rascunho enable row level security;
alter table casadobud.vocabulario enable row level security;
alter table casadobud.vocabulario_override enable row level security;
alter table casadobud.tool_call_auditoria enable row level security;
alter table casadobud.auditoria_acesso enable row level security;
alter table casadobud.alerta_evento enable row level security;
alter table casadobud.alerta_contato enable row level security;

drop policy if exists instituicao_membro_le on casadobud.instituicao;
create policy instituicao_membro_le on casadobud.instituicao for select using (
  exists (select 1 from casadobud.membro m where m.instituicao_id = id and m.user_id = auth.uid() and m.ativo)
);

drop policy if exists grupo_membro_le on casadobud.grupo;
create policy grupo_membro_le on casadobud.grupo for select using (
  exists (select 1 from casadobud.membro m where m.instituicao_id = grupo.instituicao_id and m.user_id = auth.uid() and m.ativo)
);

drop policy if exists membro_colegas_le on casadobud.membro;
create policy membro_colegas_le on casadobud.membro for select using (
  exists (select 1 from casadobud.membro eu where eu.instituicao_id = membro.instituicao_id and eu.user_id = auth.uid() and eu.ativo)
);

drop policy if exists plano_so_psicologo on casadobud.plano_emergencia;
create policy plano_so_psicologo on casadobud.plano_emergencia for all using (
  exists (
    select 1 from casadobud.membro m
    where m.instituicao_id = plano_emergencia.instituicao_id
      and m.user_id = auth.uid() and m.ativo and m.papel = 'psicologo'
  )
) with check (
  exists (
    select 1 from casadobud.membro m
    where m.instituicao_id = plano_emergencia.instituicao_id
      and m.user_id = auth.uid() and m.ativo and m.papel = 'psicologo'
  )
);

drop policy if exists link_proprio_le on casadobud.link_convite;
create policy link_proprio_le on casadobud.link_convite for select using (
  exists (select 1 from casadobud.membro m where m.id = link_convite.membro_id and m.user_id = auth.uid())
);

drop policy if exists vinculo_psicologo_le on casadobud.vinculo_instituicao;
create policy vinculo_psicologo_le on casadobud.vinculo_instituicao for select using (
  casadobud.psicologo_ve(participante_id)
);

drop policy if exists preferencia_dono on casadobud.membro_preferencia;
create policy preferencia_dono on casadobud.membro_preferencia for all using (
  exists (select 1 from casadobud.membro m where m.id = membro_preferencia.membro_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from casadobud.membro m where m.id = membro_preferencia.membro_id and m.user_id = auth.uid())
);

drop policy if exists dashboard_dono on casadobud.dashboard;
create policy dashboard_dono on casadobud.dashboard for all using (
  exists (select 1 from casadobud.membro m where m.id = dashboard.membro_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from casadobud.membro m where m.id = dashboard.membro_id and m.user_id = auth.uid())
);

drop policy if exists chat_dono on casadobud.chat_conversa;
create policy chat_dono on casadobud.chat_conversa for all using (
  exists (select 1 from casadobud.membro m where m.id = chat_conversa.membro_id and m.user_id = auth.uid())
) with check (
  exists (select 1 from casadobud.membro m where m.id = chat_conversa.membro_id and m.user_id = auth.uid())
);

drop policy if exists vocabulario_le on casadobud.vocabulario;
create policy vocabulario_le on casadobud.vocabulario for select using (auth.role() = 'authenticated');

drop policy if exists alerta_evento_psicologo_le on casadobud.alerta_evento;
create policy alerta_evento_psicologo_le on casadobud.alerta_evento for select using (
  exists (
    select 1 from casadobud.alerta a
    where a.id = alerta_evento.alerta_id and casadobud.psicologo_ve(a.participante_id)
  )
);

-- TODO(Bruno): políticas restantes (dashboard_card, rascunhos, auditoria DPO, outbox) e RPCs agregadas.
-- TODO(Bruno): check trigger de trilha em tabelas [CLUBE]/[INSTITUIÇÃO]; grant fino PostgREST.
