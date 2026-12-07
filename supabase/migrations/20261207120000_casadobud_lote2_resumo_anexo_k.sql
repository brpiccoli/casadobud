-- Lote 2 (06/12) + gaps do card Modelo de dados / RLS / seeds
-- · #36 resumo_participante
-- · #35 anexo_extracao
-- · helpers k ≥ 5 / n ≥ 10 (complementar)
-- · views v_alerta_fila · v_retrato_grupo · v_compliance_lote
-- · fn_checkin_base (últimas 21, mín. 10, piso DP)
-- · remove smhat_janela.item9 (canônica §8)
-- Idempotente.

-- ---------------------------------------------------------------------------
-- 0. SMHAT2: item9 não é coluna (valor só em smhat_resposta / alerta)
-- ---------------------------------------------------------------------------

create or replace function public.app_smhat_responder(
  p_janela_id uuid,
  p_instrumento text,
  p_item smallint,
  p_opcao_id text
)
returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_janela casadobud.smhat_janela%rowtype;
  v_valor smallint;
  v_alerta uuid;
  v_inst text;
begin
  select * into v_janela
    from casadobud.smhat_janela
   where id = p_janela_id and participante_id = auth.uid()
     and estado in ('aberta', 'enviada', 'em_andamento');
  if not found then
    raise exception 'NAO_ENCONTRADO';
  end if;

  v_inst := lower(replace(p_instrumento, '-', ''));
  v_valor := greatest(0, least(3, coalesce(nullif(regexp_replace(p_opcao_id, '\D', '', 'g'), '')::int, 0)));

  insert into casadobud.smhat_resposta (janela_id, instrumento, item, opcao_id, valor)
  values (p_janela_id, p_instrumento, p_item, p_opcao_id, v_valor)
  on conflict (janela_id, instrumento, item) do update
    set opcao_id = excluded.opcao_id,
        valor = excluded.valor,
        respondido_em = now();

  update casadobud.smhat_janela
     set estado = case when estado in ('enviada', 'aberta') then 'em_andamento' else estado end
   where id = p_janela_id;

  if v_inst in ('phq9', 'phq_9') and p_item = 9 and v_valor >= 1 then
    update casadobud.smhat_janela
       set flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('alerta_seguranca', true)
     where id = p_janela_id;

    v_alerta := casadobud.fn_alerta_detectar(
      auth.uid(),
      'vermelho',
      'smhat_item9',
      p_janela_id,
      jsonb_build_object(
        'texto', 'Sinal de segurança na pesquisa ' || coalesce(v_janela.nome, ''),
        'janela_id', p_janela_id,
        'janela_nome', v_janela.nome
      ),
      null,
      v_janela.grupo_id,
      'seguranca',
      true
    );

    if v_alerta is not null then
      insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
      values (
        'smhat.item9_positivo',
        'smhat.item9:' || p_janela_id::text || ':' || v_alerta::text,
        jsonb_build_object(
          'janela_id', p_janela_id,
          'participante_id', auth.uid(),
          'flag_item9', true,
          'alerta_id', v_alerta
        )
      )
      on conflict (chave_idempotencia) do nothing;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'janela_id', p_janela_id, 'instrumento', p_instrumento, 'item', p_item);
end;
$$;

alter table casadobud.smhat_janela drop column if exists item9;

-- ---------------------------------------------------------------------------
-- 1. Helpers k / n
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_aplicar_k_anonimato(p_k bigint, p_valor numeric)
returns jsonb
language sql
immutable
as $$
  select case
    when p_k is null or p_k < 5 then
      jsonb_build_object('valor', null, 'supressao', 'K_ANONIMATO', 'k', p_k)
    else
      jsonb_build_object('valor', p_valor, 'supressao', null, 'k', p_k)
  end;
$$;

comment on function casadobud.fn_aplicar_k_anonimato(bigint, numeric) is
  'RPC agregada: k < 5 → valor null + K_ANONIMATO.';

-- Supressão complementar: célula com < 5 positivas ou < 5 negativas também some
-- (impede dedução por diferença quando o total é conhecido).
create or replace function casadobud.fn_aplicar_k_complementar(
  p_k bigint,
  p_positivos bigint,
  p_negativos bigint,
  p_valor numeric
) returns jsonb
language sql
immutable
as $$
  select case
    when p_k is null or p_k < 5 then
      jsonb_build_object('valor', null, 'supressao', 'K_ANONIMATO', 'k', p_k)
    when coalesce(p_positivos, 0) < 5 or coalesce(p_negativos, 0) < 5 then
      jsonb_build_object(
        'valor', null,
        'supressao', 'K_ANONIMATO',
        'k', p_k,
        'motivo', 'complementar'
      )
    else
      jsonb_build_object('valor', p_valor, 'supressao', null, 'k', p_k)
  end;
$$;

create or replace function casadobud.fn_aplicar_n_serie(p_n bigint, p_valor numeric)
returns jsonb
language sql
immutable
as $$
  select case
    when p_n is null or p_n < 10 then
      jsonb_build_object('valor', null, 'supressao', 'N_INSUFICIENTE', 'n', p_n)
    else
      jsonb_build_object('valor', p_valor, 'supressao', null, 'n', p_n)
  end;
$$;

-- Contagem de vínculos ativos no grupo (base das RPCs agregadas).
create or replace function casadobud.fn_contar_pessoas_grupo(p_grupo_id uuid)
returns bigint
language sql
stable
security invoker
set search_path = casadobud
as $$
  select count(*)::bigint
  from casadobud.vinculo_instituicao v
  where v.grupo_id = p_grupo_id
    and v.fim is null;
$$;

-- RPC agregada mínima (aceite §5: Jurídico k=3 → K_ANONIMATO).
-- Gestão e psicólogo podem chamar; nunca devolve linha individual.
create or replace function casadobud.fn_metrica_grupo_ativos(p_grupo_id uuid)
returns jsonb
language plpgsql
stable
security invoker
set search_path = casadobud
as $$
declare
  v_membro record;
  v_k bigint;
  v_inst uuid;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  select g.instituicao_id into v_inst
  from casadobud.grupo g
  where g.id = p_grupo_id;

  if v_inst is null or v_inst <> v_membro.instituicao_id then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  -- Gestão: só se o grupo é da instituição; psicólogo: qualquer grupo da instituição
  if v_membro.papel not in ('psicologo', 'gestao', 'admin_instituicao') then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  -- Contagem inlined: fn_contar_pessoas_grupo sem EXECUTE para authenticated.
  select count(*)::bigint into v_k
  from casadobud.vinculo_instituicao v
  where v.grupo_id = p_grupo_id
    and v.fim is null;

  return casadobud.fn_aplicar_k_anonimato(v_k, v_k::numeric);
end;
$$;

revoke all on function casadobud.fn_aplicar_k_anonimato(bigint, numeric) from public;
revoke all on function casadobud.fn_aplicar_k_complementar(bigint, bigint, bigint, numeric) from public;
revoke all on function casadobud.fn_aplicar_n_serie(bigint, numeric) from public;
revoke all on function casadobud.fn_contar_pessoas_grupo(uuid) from public;
revoke all on function casadobud.fn_contar_pessoas_grupo(uuid) from authenticated;
revoke all on function casadobud.fn_metrica_grupo_ativos(uuid) from public;

grant execute on function casadobud.fn_aplicar_k_anonimato(bigint, numeric) to authenticated;
grant execute on function casadobud.fn_aplicar_k_complementar(bigint, bigint, bigint, numeric) to authenticated;
grant execute on function casadobud.fn_aplicar_n_serie(bigint, numeric) to authenticated;
grant execute on function casadobud.fn_metrica_grupo_ativos(uuid) to authenticated;
-- fn_contar_pessoas_grupo: sem GRANT a authenticated (só uso interno / service_role).
grant execute on function casadobud.fn_contar_pessoas_grupo(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 2. fn_checkin_base · últimas 21 respostas válidas anteriores, mín. 10
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_checkin_base(
  p_participante_id uuid,
  p_antes_de date,
  p_prescricao_id uuid default null
) returns jsonb
language plpgsql
stable
security invoker
set search_path = casadobud
as $$
declare
  v_n int;
  v_media numeric;
  v_dp numeric;
begin
  if not casadobud.psicologo_ve(p_participante_id)
     and auth.uid() is distinct from p_participante_id then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  select count(*)::int,
         avg(r.composto)::numeric,
         stddev_samp(r.composto)::numeric
    into v_n, v_media, v_dp
  from (
    select composto
    from casadobud.checkin_resposta
    where participante_id = p_participante_id
      and dia < p_antes_de
      and composto is not null
      and (p_prescricao_id is null or prescricao_id = p_prescricao_id)
    order by dia desc
    limit 21
  ) r;

  if v_n < 10 then
    return jsonb_build_object(
      'suficiente', false,
      'n', v_n,
      'media', null,
      'dp', null,
      'calculo_versao', 'checkin-2026.12'
    );
  end if;

  return jsonb_build_object(
    'suficiente', true,
    'n', v_n,
    'media', round(v_media, 2),
    'dp', round(greatest(coalesce(v_dp, 0), 1.0), 2),
    'calculo_versao', 'checkin-2026.12'
  );
end;
$$;

revoke all on function casadobud.fn_checkin_base(uuid, date, uuid) from public;
grant execute on function casadobud.fn_checkin_base(uuid, date, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Views da fila / retrato / compliance (só tabelas canônicas)
-- ---------------------------------------------------------------------------

drop view if exists casadobud.v_alerta_fila;
create view casadobud.v_alerta_fila
with (security_invoker = true) as
select
  a.id,
  a.participante_id,
  a.instituicao_id,
  a.grupo_id,
  a.nivel,
  a.origem_tipo,
  a.estado,
  a.urgente,
  a.detectado_em,
  a.ultima_deteccao_em,
  a.deteccoes,
  a.motivo,
  a.reabertura_n,
  a.reaberto_de,
  a.sla_reconhecimento_ate,
  a.sla_contato_ate,
  (
    select v.nome_exibicao
    from casadobud.vinculo_instituicao v
    where v.participante_id = a.participante_id
      and v.instituicao_id = a.instituicao_id
    order by v.inicio desc
    limit 1
  ) as nome_exibicao
from casadobud.alerta a
where a.estado in ('aberto', 'notificado', 'reconhecido', 'escalado', 'contato_registrado')
  and casadobud.psicologo_ve(a.participante_id);

drop view if exists casadobud.v_retrato_grupo;
create view casadobud.v_retrato_grupo
with (security_invoker = true) as
select
  j.lote_id,
  j.nome as janela_nome,
  g.id as grupo_id,
  g.instituicao_id,
  e.instrumento,
  count(*) filter (where e.flag_positivo is true)::bigint as positivos,
  count(*) filter (where e.flag_positivo is false)::bigint as negativos,
  count(*)::bigint as n
from casadobud.smhat_escore e
join casadobud.smhat_janela j on j.id = e.janela_id
join casadobud.grupo g on g.id = j.grupo_id
where casadobud.fn_trilha(g.instituicao_id) = 'clube'
  and casadobud.psicologo_ve(j.participante_id)
group by j.lote_id, j.nome, g.id, g.instituicao_id, e.instrumento;

drop view if exists casadobud.v_compliance_lote;
create view casadobud.v_compliance_lote
with (security_invoker = true) as
select
  j.lote_id,
  j.nome,
  g.id as grupo_id,
  g.instituicao_id,
  count(*)::bigint as enviadas,
  count(*) filter (where j.estado = 'concluida')::bigint as concluidas,
  count(*) filter (where j.estado = 'vencida')::bigint as vencidas,
  count(*) filter (where j.estado in ('enviada', 'em_andamento'))::bigint as pendentes
from casadobud.smhat_janela j
join casadobud.grupo g on g.id = j.grupo_id
where casadobud.fn_trilha(g.instituicao_id) = 'clube'
  and casadobud.psicologo_ve(j.participante_id)
group by j.lote_id, j.nome, g.id, g.instituicao_id;

grant select on casadobud.v_alerta_fila to authenticated;
grant select on casadobud.v_retrato_grupo to authenticated;
grant select on casadobud.v_compliance_lote to authenticated;

-- v_smhat2_resposta: security_invoker + psicologo_ve (scores 04/12 tinha ficado sem)
drop view if exists casadobud.v_smhat2_resposta;
create view casadobud.v_smhat2_resposta
with (security_invoker = true) as
select
  j.participante_id,
  j.id as janela_id,
  j.lote_id,
  j.nome,
  e.instrumento,
  e.escore,
  e.banda,
  e.flag_positivo,
  e.corte,
  j.concluida_em,
  j.precisa_avaliacao,
  exists (
    select 1
      from casadobud.alerta a
     where a.participante_id = j.participante_id
       and a.origem_tipo = 'smhat_item9'
       and a.estado not in ('encerrado', 'falso_positivo')
  ) as alerta_seguranca
from casadobud.smhat_escore e
join casadobud.smhat_janela j on j.id = e.janela_id
join casadobud.grupo g on g.id = j.grupo_id
where casadobud.fn_trilha(g.instituicao_id) = 'clube'
  and casadobud.psicologo_ve(j.participante_id);

grant select on casadobud.v_smhat2_resposta to authenticated;

-- ---------------------------------------------------------------------------
-- 4. #36 resumo_participante
-- ---------------------------------------------------------------------------

create table if not exists casadobud.resumo_participante (
  id uuid primary key default gen_random_uuid(),
  participante_id uuid not null references auth.users (id),
  versao int not null,
  gerado_em timestamptz not null default now(),
  gerado_por uuid not null references casadobud.membro (id),
  periodo jsonb not null default '{}'::jsonb,
  fontes jsonb not null default '{}'::jsonb,
  resumo_spec jsonb not null default '{}'::jsonb,
  constraint resumo_participante_versao_positiva check (versao >= 1),
  constraint resumo_participante_unico unique (participante_id, versao)
);

create index if not exists resumo_participante_participante_versao
  on casadobud.resumo_participante (participante_id, versao desc);

comment on table casadobud.resumo_participante is
  'Versões append-only do Resumo do participante (#36). Cada geração registra auditoria_acesso.';

alter table casadobud.resumo_participante enable row level security;

drop policy if exists resumo_participante_psicologo_le on casadobud.resumo_participante;
create policy resumo_participante_psicologo_le on casadobud.resumo_participante
  for select using (casadobud.psicologo_ve(participante_id));

-- Escrita via RPC (abaixo); sem INSERT direto pelo papel authenticated.
grant select on casadobud.resumo_participante to authenticated;

create or replace function casadobud.registrar_resumo_participante(
  p_participante_id uuid,
  p_periodo jsonb,
  p_fontes jsonb,
  p_resumo_spec jsonb
) returns casadobud.resumo_participante
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_membro record;
  v_versao int;
  v_row casadobud.resumo_participante;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;
  if not casadobud.psicologo_ve(p_participante_id) then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  select coalesce(max(versao), 0) + 1 into v_versao
  from casadobud.resumo_participante
  where participante_id = p_participante_id;

  insert into casadobud.resumo_participante (
    participante_id, versao, gerado_por, periodo, fontes, resumo_spec
  ) values (
    p_participante_id,
    v_versao,
    v_membro.membro_id,
    coalesce(p_periodo, '{}'::jsonb),
    coalesce(p_fontes, '{}'::jsonb),
    coalesce(p_resumo_spec, '{}'::jsonb)
  )
  returning * into v_row;

  perform casadobud.fn_registrar_auditoria(
    'acesso_individual',
    'resumo_participante',
    v_row.id,
    jsonb_build_object(
      'participante_id', p_participante_id,
      'versao', v_versao
    )
  );

  return v_row;
end;
$$;

revoke all on function casadobud.registrar_resumo_participante(uuid, jsonb, jsonb, jsonb) from public;
grant execute on function casadobud.registrar_resumo_participante(uuid, jsonb, jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. #35 anexo_extracao (cache de ler_anexo; some com a conversa)
-- ---------------------------------------------------------------------------

create table if not exists casadobud.anexo_extracao (
  conversa_id uuid not null references casadobud.chat_conversa (id) on delete cascade,
  anexo_id text not null,
  extracao jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (conversa_id, anexo_id)
);

comment on table casadobud.anexo_extracao is
  'Cache da saída de ler_anexo (#35). Nunca entra em view de métricas nem dado de saúde.';

alter table casadobud.anexo_extracao enable row level security;

drop policy if exists anexo_extracao_dono on casadobud.anexo_extracao;
create policy anexo_extracao_dono on casadobud.anexo_extracao
  for all using (
    exists (
      select 1
      from casadobud.chat_conversa c
      join casadobud.membro m on m.id = c.membro_id
      where c.id = anexo_extracao.conversa_id
        and m.user_id = auth.uid()
        and m.ativo
    )
  )
  with check (
    exists (
      select 1
      from casadobud.chat_conversa c
      join casadobud.membro m on m.id = c.membro_id
      where c.id = anexo_extracao.conversa_id
        and m.user_id = auth.uid()
        and m.ativo
    )
  );

grant select, insert, update, delete on casadobud.anexo_extracao to authenticated;

create or replace function casadobud.fn_anexo_extracao_touch()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists anexo_extracao_touch on casadobud.anexo_extracao;
create trigger anexo_extracao_touch
  before update on casadobud.anexo_extracao
  for each row execute function casadobud.fn_anexo_extracao_touch();

-- ---------------------------------------------------------------------------
-- 6. RLS smhat_escore (app nunca lê; casadobud via psicologo_ve / views)
-- ---------------------------------------------------------------------------

alter table casadobud.smhat_escore enable row level security;

drop policy if exists smhat_escore_psicologo_le on casadobud.smhat_escore;
create policy smhat_escore_psicologo_le on casadobud.smhat_escore
  for select using (
    exists (
      select 1
      from casadobud.smhat_janela j
      where j.id = smhat_escore.janela_id
        and casadobud.psicologo_ve(j.participante_id)
    )
  );

grant select on casadobud.smhat_escore to authenticated;
