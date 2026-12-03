-- casadobud · Modelo de dados · gaps 03/12 (card Modelo de dados, RLS e seeds)
-- Pré-requisitos: schema base + checkin_ida_volta + revogar_vinculo + smhat2_coletiva
--
-- Fecha o que ainda faltava no lote 03/12 sem reescrever migrações anteriores:
--   · intervencao (absorve alerta_contato + passo3_registro)
--   · dashboard.filtro_grupos[]
--   · GraphSpec eixo_x/eixo_y.rotulo (helper)
--   · remove rastreio / evento_gatilho / v_rastreio_opcional
--   · v_checkin por item (+ composto/z no padrão)
--   · RLS: psicólogo cria grupo + membro_grupo
--   · registrar_intervencao RPC · retenção 5 anos (comentário)

-- ---------------------------------------------------------------------------
-- 1. Módulos: rastreiros saem do produto (#10)
-- ---------------------------------------------------------------------------

update casadobud.instituicao
set modulos = array_remove(modulos, 'rastreios')
where 'rastreios' = any (modulos);

alter table casadobud.instituicao
  drop constraint if exists modulos_por_trilha;

alter table casadobud.instituicao
  add constraint modulos_por_trilha check (
    (tipo = 'clube' and not ('pesquisa_saude' = any (modulos)))
    or (tipo <> 'clube' and not (modulos && '{smhat2,checkin}'))
  );

-- ---------------------------------------------------------------------------
-- 2. dashboard.filtro_grupos[] (filtro de categoria do layout)
-- ---------------------------------------------------------------------------

alter table casadobud.dashboard
  add column if not exists filtro_grupos uuid[] not null default '{}';

comment on column casadobud.dashboard.filtro_grupos is
  'Filtro de categoria do dashboard (grupo.id[]). Vazio = todas. Aplicado aos cards que aceitam filtro de grupo.';

-- ---------------------------------------------------------------------------
-- 3. GraphSpec · eixo_x.rotulo / eixo_y.rotulo obrigatórios em linha/barras/área
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_graph_spec_eixos_ok(p_spec jsonb)
returns boolean
language sql
immutable
as $$
  select
    case
      when coalesce(p_spec->>'tipo', '') not in ('linha', 'barras', 'area', 'line', 'bar', 'area_chart')
        then true
      else
        char_length(btrim(coalesce(p_spec->'eixo_x'->>'rotulo', ''))) between 1 and 40
        and char_length(btrim(coalesce(p_spec->'eixo_y'->>'rotulo', ''))) between 1 and 40
    end;
$$;

comment on function casadobud.fn_graph_spec_eixos_ok(jsonb) is
  'GraphSpec 03/12: gráficos personalizados de linha/barras/área exigem eixo_x.rotulo e eixo_y.rotulo (1–40).';

comment on column casadobud.dashboard_card.spec is
  'GraphSpec jsonb. Personalizados linha/barras/área: eixo_x.rotulo e eixo_y.rotulo obrigatórios (fn_graph_spec_eixos_ok).';

comment on column casadobud.grafico_rascunho.spec is
  'GraphSpec jsonb do rascunho. Mesma regra de eixos que dashboard_card.spec.';

-- ---------------------------------------------------------------------------
-- 4. intervencao · absorve alerta_contato + passo3_registro
-- ---------------------------------------------------------------------------

create table if not exists casadobud.intervencao (
  id uuid primary key default gen_random_uuid(),
  participante_id uuid not null references auth.users (id),
  membro_id uuid not null references casadobud.membro (id),
  alerta_id uuid references casadobud.alerta (id),                 -- nulo = fora de alerta
  tipo text not null check (tipo in ('presencial', 'telefone', 'mensagem', 'nao_conseguiu')),
  quando timestamptz not null,
  nota text not null default '' check (char_length(nota) <= 500),
  desfecho text not null check (
    desfecho in ('seguro_com_plano', 'encaminhado', 'acionado_emergencia', 'sem_risco_atual')
  ),
  -- Passo 3 opcional (antes passo3_registro)
  passo3_eixos jsonb,
  passo3_desfecho text check (
    passo3_desfecho is null
    or passo3_desfecho in ('tratar_aqui', 'rastrear_mais', 'encaminhar')
  ),
  janela_id uuid,                                                  -- SMHAT opcional
  criado_em timestamptz not null default now(),
  constraint intervencao_passo3_completo check (
    (passo3_eixos is null and passo3_desfecho is null)
    or (passo3_eixos is not null and passo3_desfecho is not null)
  )
);

create index if not exists intervencao_participante_quando
  on casadobud.intervencao (participante_id, quando desc);
create index if not exists intervencao_alerta
  on casadobud.intervencao (alerta_id)
  where alerta_id is not null;
create index if not exists intervencao_membro_quando
  on casadobud.intervencao (membro_id, quando desc);

comment on table casadobud.intervencao is
  'Registro clínico (03/12). Absorve alerta_contato (alerta_id opcional) e passo3_registro. Nota nunca sai da casadobud. Retenção 5 anos.';

-- Migrar alerta_contato → intervencao (idempotente por id)
insert into casadobud.intervencao (
  id, participante_id, membro_id, alerta_id, tipo, quando, nota, desfecho, criado_em
)
select
  ac.id,
  a.participante_id,
  ac.membro_id,
  ac.alerta_id,
  case
    when lower(coalesce(ac.canal, '')) in ('presencial', 'telefone', 'mensagem', 'nao_conseguiu')
      then lower(ac.canal)
    when lower(coalesce(ac.canal, '')) in ('ligacao', 'call', 'phone') then 'telefone'
    when lower(coalesce(ac.canal, '')) in ('msg', 'chat', 'whatsapp') then 'mensagem'
    else 'telefone'
  end,
  ac.criado_em,
  left(coalesce(ac.nota, ''), 500),
  case
    when ac.desfecho in (
      'seguro_com_plano', 'encaminhado', 'acionado_emergencia', 'sem_risco_atual'
    ) then ac.desfecho
    when lower(coalesce(ac.desfecho, '')) like '%encaminh%' then 'encaminhado'
    when lower(coalesce(ac.desfecho, '')) like '%emerg%' then 'acionado_emergencia'
    when lower(coalesce(ac.desfecho, '')) like '%sem risco%' then 'sem_risco_atual'
    else 'seguro_com_plano'
  end,
  ac.criado_em
from casadobud.alerta_contato ac
join casadobud.alerta a on a.id = ac.alerta_id
on conflict (id) do nothing;

-- Migrar passo3_registro sem alerta_contato correspondente → intervencao com passo3
insert into casadobud.intervencao (
  id, participante_id, membro_id, alerta_id, tipo, quando, nota, desfecho,
  passo3_eixos, passo3_desfecho, janela_id, criado_em
)
select
  p.id,
  p.participante_id,
  p.psicologo_id,
  p.alerta_id,
  'presencial',
  p.registrado_em,
  left(coalesce(p.nota_clinica, ''), 500),
  'seguro_com_plano',
  p.eixos,
  p.desfecho,
  p.janela_id,
  p.registrado_em
from casadobud.passo3_registro p
where not exists (
  select 1 from casadobud.intervencao i where i.id = p.id
)
on conflict (id) do nothing;

-- Compat: view alerta_contato sobre intervencao com alerta (leitura)
drop policy if exists alerta_contato_psicologo_le on casadobud.alerta_contato;
drop table if exists casadobud.alerta_contato cascade;

create or replace view casadobud.alerta_contato
with (security_invoker = true) as
  select
    i.id,
    i.alerta_id,
    i.membro_id,
    i.tipo as canal,
    i.desfecho,
    i.nota,
    i.criado_em
  from casadobud.intervencao i
  where i.alerta_id is not null
    and casadobud.psicologo_ve(i.participante_id);

drop table if exists casadobud.passo3_registro cascade;

alter table casadobud.intervencao enable row level security;

drop policy if exists intervencao_psicologo_le on casadobud.intervencao;
create policy intervencao_psicologo_le on casadobud.intervencao for select using (
  casadobud.psicologo_ve(participante_id)
);

-- Escrita só via RPC security definer (registrar_intervencao)
grant select on casadobud.intervencao, casadobud.alerta_contato to authenticated;

-- ---------------------------------------------------------------------------
-- 5. registrar_intervencao (fecha alerta opcional + outbox)
-- ---------------------------------------------------------------------------

create or replace function casadobud.registrar_intervencao(
  p_participante_id uuid,
  p_tipo text,
  p_quando timestamptz,
  p_nota text,
  p_desfecho text,
  p_alerta_id uuid default null,
  p_passo3_eixos jsonb default null,
  p_passo3_desfecho text default null
) returns casadobud.intervencao
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_membro record;
  v_row casadobud.intervencao;
  v_alerta casadobud.alerta%rowtype;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO';
  end if;

  if not casadobud.psicologo_ve(p_participante_id) then
    raise exception 'RBAC_NEGADO';
  end if;

  if p_tipo not in ('presencial', 'telefone', 'mensagem', 'nao_conseguiu') then
    raise exception 'TIPO_INVALIDO';
  end if;

  if p_desfecho not in (
    'seguro_com_plano', 'encaminhado', 'acionado_emergencia', 'sem_risco_atual'
  ) then
    raise exception 'DESFECHO_INVALIDO';
  end if;

  if char_length(coalesce(p_nota, '')) > 500 then
    raise exception 'NOTA_LONGA';
  end if;

  if p_quando > now() + interval '1 minute' then
    raise exception 'QUANDO_FUTURO';
  end if;

  if (p_passo3_eixos is null) <> (p_passo3_desfecho is null) then
    raise exception 'PASSO3_INCOMPLETO';
  end if;

  if p_alerta_id is not null then
    select * into v_alerta from casadobud.alerta where id = p_alerta_id;
    if not found or v_alerta.participante_id is distinct from p_participante_id then
      raise exception 'ALERTA_INVALIDO';
    end if;
    if not casadobud.psicologo_ve(v_alerta.participante_id) then
      raise exception 'RBAC_NEGADO';
    end if;
  end if;

  insert into casadobud.intervencao (
    participante_id, membro_id, alerta_id, tipo, quando, nota, desfecho,
    passo3_eixos, passo3_desfecho
  ) values (
    p_participante_id,
    v_membro.membro_id,
    p_alerta_id,
    p_tipo,
    p_quando,
    coalesce(p_nota, ''),
    p_desfecho,
    p_passo3_eixos,
    p_passo3_desfecho
  )
  returning * into v_row;

  if p_alerta_id is not null and v_alerta.estado not in ('encerrado', 'falso_positivo') then
    update casadobud.alerta
    set
      estado = 'encerrado',
      contato_registrado_em = coalesce(contato_registrado_em, now()),
      desfecho = p_desfecho,
      encerrado_em = now()
    where id = p_alerta_id;

    insert into casadobud.alerta_evento (alerta_id, tipo, ator_tipo, ator_id, payload)
    values (
      p_alerta_id,
      'contato_registrado',
      'membro',
      v_membro.membro_id,
      jsonb_build_object('intervencao_id', v_row.id, 'desfecho', p_desfecho)
    );

    insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
    values (
      'alerta.contato_registrado',
      'alerta.contato_registrado:' || p_alerta_id || ':' || v_row.id,
      jsonb_build_object(
        'alerta_id', p_alerta_id,
        'intervencao_id', v_row.id,
        'participante_id', p_participante_id,
        'desfecho', p_desfecho
      )
    )
    on conflict (chave_idempotencia) do nothing;
  end if;

  perform casadobud.fn_registrar_auditoria(
    'intervencao.registrada',
    'intervencao',
    v_row.id,
    jsonb_build_object(
      'participante_id', p_participante_id,
      'alerta_id', p_alerta_id,
      'tipo', p_tipo
    )
  );

  return v_row;
end;
$$;

revoke all on function casadobud.registrar_intervencao(
  uuid, text, timestamptz, text, text, uuid, jsonb, text
) from public;
grant execute on function casadobud.registrar_intervencao(
  uuid, text, timestamptz, text, text, uuid, jsonb, text
) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Remove rastreio / evento_gatilho / views (#10)
-- ---------------------------------------------------------------------------

drop view if exists casadobud.v_rastreio_opcional cascade;
drop view if exists casadobud.v_atividade_evento cascade;

drop table if exists casadobud.rastreio cascade;
drop table if exists casadobud.evento_gatilho cascade;

-- View vazia estável (contrato §4.6): eventos de atividade saíram com evento_gatilho
drop view if exists casadobud.v_atividade_evento;
create view casadobud.v_atividade_evento
with (security_invoker = true) as
  select
    null::uuid as id,
    null::uuid as participante_id,
    null::text as tipo,
    null::date as data_evento,
    null::timestamptz as criado_em
  where false;

grant select on casadobud.v_atividade_evento to authenticated;

-- ---------------------------------------------------------------------------
-- 7. v_checkin por item (item, valor, composto, z só no padrão)
-- ---------------------------------------------------------------------------

-- DROP first: CREATE OR REPLACE cannot drop/rename view columns (42P16).
drop view if exists casadobud.v_checkin;
create view casadobud.v_checkin
with (security_invoker = true) as
  select
    i.prescricao_id,
    i.modelo_id,
    i.participante_id,
    i.dia,
    i.item_id as item,
    i.valor,
    r.composto,
    case when i.modelo_id is null then r.z_composto else null end as z,
    i.respondido_em
  from casadobud.checkin_resposta_item i
  left join casadobud.checkin_resposta r
    on r.prescricao_id = i.prescricao_id
   and r.dia = i.dia
  where casadobud.psicologo_ve(i.participante_id);

grant select on casadobud.v_checkin to authenticated;

-- fn_checkin_serie lia o formato largo de v_checkin; aponta para as fontes corretas
create or replace function casadobud.fn_checkin_serie(
  p_modelo_id uuid,
  p_medida text,
  p_participante_ids uuid[],
  p_de date default null,
  p_ate date default null
) returns table (dia date, valor numeric, n bigint, z_medio numeric)
language sql
stable
as $$
  select h.dia, round(avg(h.composto)::numeric, 1), count(*), round(avg(h.z_composto), 2)
  from casadobud.checkin_resposta h
  where p_modelo_id is null and p_medida = 'composto'
    and h.participante_id = any (p_participante_ids)
    and casadobud.psicologo_ve(h.participante_id)
    and (p_de is null or h.dia >= p_de) and (p_ate is null or h.dia <= p_ate)
  group by h.dia
  union all
  select i.dia, round(avg(i.valor)::numeric, 1), count(*), null::numeric
  from casadobud.checkin_resposta_item i
  where i.modelo_id is not distinct from p_modelo_id
    and i.participante_id = any (p_participante_ids)
    and casadobud.psicologo_ve(i.participante_id)
    and (p_de is null or i.dia >= p_de) and (p_ate is null or i.dia <= p_ate)
    and (
      (p_medida = 'composto' and p_modelo_id is not null)
      or (p_medida <> 'composto' and i.item_id = p_medida)
    )
  group by i.dia
  order by 1;
$$;

-- ---------------------------------------------------------------------------
-- 8. RLS · psicólogo cria grupo e se associa (Elenco / filtro_grupos)
-- ---------------------------------------------------------------------------

drop policy if exists grupo_psicologo_insere on casadobud.grupo;
create policy grupo_psicologo_insere on casadobud.grupo for insert
with check (
  exists (
    select 1 from casadobud.membro m
    where m.instituicao_id = grupo.instituicao_id
      and m.user_id = auth.uid()
      and m.ativo
      and m.papel = 'psicologo'
  )
);

drop policy if exists membro_grupo_psicologo_insere on casadobud.membro_grupo;
create policy membro_grupo_psicologo_insere on casadobud.membro_grupo for insert
with check (
  exists (
    select 1 from casadobud.membro m
    where m.id = membro_grupo.membro_id
      and m.user_id = auth.uid()
      and m.ativo
      and m.papel = 'psicologo'
  )
  and exists (
    select 1
    from casadobud.grupo g
    join casadobud.membro m on m.instituicao_id = g.instituicao_id
    where g.id = membro_grupo.grupo_id
      and m.id = membro_grupo.membro_id
  )
);

grant select, insert on casadobud.grupo to authenticated;
grant select, insert on casadobud.membro_grupo to authenticated;
grant select, update on casadobud.dashboard to authenticated;

-- Reafirma política do dono (inclui update de filtro_grupos)
drop policy if exists dashboard_dono on casadobud.dashboard;
create policy dashboard_dono on casadobud.dashboard for all using (
  exists (
    select 1 from casadobud.membro m
    where m.id = dashboard.membro_id and m.user_id = auth.uid() and m.ativo
  )
) with check (
  exists (
    select 1 from casadobud.membro m
    where m.id = dashboard.membro_id and m.user_id = auth.uid() and m.ativo
  )
);
