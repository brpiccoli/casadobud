-- Scores e alertas · regras canônicas (smhat2/checkin/saude-2026.12)
-- Card: https://app.notion.com/p/42c46692a34d8108be49d05793a03951
-- Fonte: casadobud · Scores e alertas · regras de cálculo (canônica) §6–§8

-- ---------------------------------------------------------------------------
-- 1. Instrumento SMHAT2 (7 universais)
-- ---------------------------------------------------------------------------

do $$ begin
  create type casadobud.instrumento_smhat as enum (
    'gad7', 'phq9', 'assq', 'edeqs', 'audit', 'pcptsd5', 'cageaid'
  );
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 2. smhat_janela: campos de lote / envio; item9 deixa de ser coluna de leitura
-- ---------------------------------------------------------------------------

alter table casadobud.smhat_janela
  add column if not exists enviada_em timestamptz,
  add column if not exists prazo_dias smallint not null default 7,
  add column if not exists precisa_avaliacao boolean not null default false;

update casadobud.smhat_janela
   set enviada_em = coalesce(enviada_em, abre_em, now())
 where enviada_em is null;

alter table casadobud.smhat_janela
  alter column enviada_em set default now(),
  alter column enviada_em set not null;

-- fecha_em: se ainda não for generated, garantir coluna preenchível
do $$ begin
  alter table casadobud.smhat_janela
    add column if not exists fecha_em timestamptz;
exception when duplicate_column then null;
end $$;

update casadobud.smhat_janela
   set fecha_em = coalesce(
     fecha_em,
     enviada_em + make_interval(days => prazo_dias)
   )
 where fecha_em is null;

comment on column casadobud.smhat_janela.item9 is
  'DEPRECATED · 04/12: item 9 não é número fora de smhat_resposta; use alerta smhat_item9 / alerta_seguranca.';

-- ---------------------------------------------------------------------------
-- 3. smhat_escore (uma linha por janela × instrumento)
-- ---------------------------------------------------------------------------

create table if not exists casadobud.smhat_escore (
  janela_id uuid not null references casadobud.smhat_janela (id) on delete cascade,
  instrumento casadobud.instrumento_smhat not null,
  escore smallint,
  banda text,
  flag_positivo boolean,
  corte smallint not null,
  calculo_versao text not null,
  calculado_em timestamptz not null default now(),
  primary key (janela_id, instrumento)
);

create index if not exists smhat_escore_instrumento_flag
  on casadobud.smhat_escore (instrumento, flag_positivo)
  where flag_positivo is true;

comment on table casadobud.smhat_escore is
  'Escore/banda/flag por instrumento (smhat2-2026.12). Sem item 9.';

-- CREATE OR REPLACE não permite remover colunas da view existente (42P16)
drop view if exists casadobud.v_smhat2_resposta;
create view casadobud.v_smhat2_resposta as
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
       and a.origem = 'smhat_item9'
       and a.estado not in ('encerrado', 'falso_positivo')
  ) as alerta_seguranca
from casadobud.smhat_escore e
join casadobud.smhat_janela j on j.id = e.janela_id;

-- ---------------------------------------------------------------------------
-- 4. Check-in: versão + respostas consecutivas (não dias)
-- ---------------------------------------------------------------------------

alter table casadobud.checkin_resposta
  add column if not exists calculo_versao text,
  add column if not exists respostas_consecutivas_abaixo smallint;

update casadobud.checkin_resposta
   set calculo_versao = coalesce(calculo_versao, 'checkin-2026.12')
 where calculo_versao is null;

-- ---------------------------------------------------------------------------
-- 5. Pesquisa de saúde: versão canônica
-- ---------------------------------------------------------------------------

alter table casadobud.pesquisa_saude
  alter column calculo_versao set default 'saude-2026.12';

update casadobud.pesquisa_saude
   set calculo_versao = 'saude-2026.12'
 where calculo_versao is null or calculo_versao = '';

-- ---------------------------------------------------------------------------
-- 6. Alerta: motivo, reabertura, carência, última detecção
-- ---------------------------------------------------------------------------

alter table casadobud.alerta
  add column if not exists ultima_deteccao_em timestamptz,
  add column if not exists motivo jsonb not null default '{}'::jsonb,
  add column if not exists reaberto_de uuid references casadobud.alerta (id),
  add column if not exists reabertura_n smallint not null default 0,
  add column if not exists carencia_ate timestamptz,
  add column if not exists origem_tipo text;

update casadobud.alerta
   set ultima_deteccao_em = coalesce(ultima_deteccao_em, detectado_em, criado_em),
       origem_tipo = coalesce(origem_tipo, origem)
 where true;

alter table casadobud.alerta
  alter column ultima_deteccao_em set default now();

alter table casadobud.alerta
  alter column ultima_deteccao_em set not null;

-- Evento de origem idempotente
alter table casadobud.alerta_evento
  add column if not exists origem_tipo text,
  add column if not exists origem_id uuid;

create unique index if not exists alerta_evento_origem_unica
  on casadobud.alerta_evento (origem_tipo, origem_id)
  where origem_tipo is not null and origem_id is not null;

-- Intervenção que fechou o alerta
alter table casadobud.intervencao
  add column if not exists fechou_alerta_id uuid references casadobud.alerta (id);

update casadobud.intervencao i
   set fechou_alerta_id = coalesce(fechou_alerta_id, alerta_id)
 where alerta_id is not null
   and exists (
     select 1 from casadobud.alerta a
      where a.id = i.alerta_id and a.estado in ('encerrado', 'falso_positivo')
   );

-- ---------------------------------------------------------------------------
-- 7. fn_alerta_detectar · §6.3
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_alerta_detectar(
  p_participante_id uuid,
  p_nivel text,
  p_origem_tipo text,
  p_origem_id uuid,
  p_motivo jsonb default '{}'::jsonb,
  p_instituicao_id uuid default null,
  p_grupo_id uuid default null,
  p_categoria text default null,
  p_urgente boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_chave text;
  v_aberto casadobud.alerta%rowtype;
  v_fechado casadobud.alerta%rowtype;
  v_evento_id bigint;
  v_alerta_id uuid;
  v_instituicao uuid;
  v_grupo uuid;
  v_reabertura smallint := 0;
begin
  if p_nivel not in ('vermelho', 'ambar', 'azul', 'cinza') then
    raise exception 'NIVEL_INVALIDO';
  end if;

  -- Idempotência da detecção
  if p_origem_id is not null then
    select id into v_evento_id
      from casadobud.alerta_evento
     where origem_tipo = p_origem_tipo
       and origem_id = p_origem_id
     limit 1;
    if found then
      select alerta_id into v_alerta_id
        from casadobud.alerta_evento
       where id = v_evento_id;
      return v_alerta_id;
    end if;
  end if;

  v_chave := p_participante_id::text || ':' || p_nivel || ':' || p_origem_tipo;

  select * into v_aberto
    from casadobud.alerta
   where dedupe_chave = v_chave
     and estado in ('aberto', 'notificado', 'reconhecido', 'escalado', 'contato_registrado')
   order by criado_em desc
   limit 1;

  if found then
    update casadobud.alerta
       set deteccoes = deteccoes + 1,
           ultima_deteccao_em = now(),
           motivo = coalesce(p_motivo, '{}'::jsonb),
           detectado_em = case when p_nivel = 'vermelho' then now() else detectado_em end
     where id = v_aberto.id
     returning id into v_alerta_id;

    insert into casadobud.alerta_evento (
      alerta_id, tipo, ator_tipo, payload, origem_tipo, origem_id
    ) values (
      v_alerta_id, 'deteccao', 'sistema',
      jsonb_build_object('motivo', coalesce(p_motivo, '{}'::jsonb)),
      p_origem_tipo, p_origem_id
    );

    if p_nivel = 'vermelho' then
      insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
      values (
        'alerta.redetectado',
        'alerta.redetectado:' || v_alerta_id::text || ':' || coalesce(p_origem_id::text, gen_random_uuid()::text),
        jsonb_build_object('alerta_id', v_alerta_id, 'nivel', p_nivel, 'origem_tipo', p_origem_tipo)
      )
      on conflict (chave_idempotencia) do nothing;
    end if;

    return v_alerta_id;
  end if;

  -- Sem alerta aberto: carência do azul após falso_positivo
  select * into v_fechado
    from casadobud.alerta
   where dedupe_chave = v_chave
     and estado in ('encerrado', 'falso_positivo')
   order by coalesce(encerrado_em, criado_em) desc
   limit 1;

  if found then
    if p_nivel = 'azul'
       and v_fechado.estado = 'falso_positivo'
       and v_fechado.carencia_ate is not null
       and now() < v_fechado.carencia_ate then
      return null;
    end if;
    v_reabertura := coalesce(v_fechado.reabertura_n, 0) + 1;
  end if;

  select
    coalesce(p_instituicao_id, v.instituicao_id),
    coalesce(p_grupo_id, v.grupo_id)
    into v_instituicao, v_grupo
  from casadobud.vinculo_instituicao v
  where v.participante_id = p_participante_id and v.fim is null
  limit 1;

  if v_instituicao is null then
    raise exception 'VINCULO_AUSENTE';
  end if;

  insert into casadobud.alerta (
    instituicao_id, grupo_id, participante_id, nivel, origem, origem_tipo,
    categoria, urgente, detectado_em, ultima_deteccao_em, dedupe_chave,
    motivo, reaberto_de, reabertura_n, deteccoes
  ) values (
    v_instituicao, v_grupo, p_participante_id, p_nivel, p_origem_tipo, p_origem_tipo,
    p_categoria, coalesce(p_urgente, false), now(), now(), v_chave,
    coalesce(p_motivo, '{}'::jsonb),
    case when found then v_fechado.id else null end,
    v_reabertura,
    1
  )
  returning id into v_alerta_id;

  insert into casadobud.alerta_evento (
    alerta_id, tipo, ator_tipo, payload, origem_tipo, origem_id
  ) values (
    v_alerta_id,
    case when v_reabertura > 0 then 'reaberto' else 'criado' end,
    'sistema',
    jsonb_build_object(
      'motivo', coalesce(p_motivo, '{}'::jsonb),
      'reabertura_n', v_reabertura,
      'reaberto_de', case when v_reabertura > 0 then v_fechado.id else null end
    ),
    p_origem_tipo, p_origem_id
  );

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'alerta.criado',
    'alerta.criado:' || v_alerta_id::text,
    jsonb_build_object('alerta_id', v_alerta_id, 'nivel', p_nivel, 'origem_tipo', p_origem_tipo)
  )
  on conflict (chave_idempotencia) do nothing;

  if v_reabertura > 0 then
    insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
    values (
      'alerta.reaberto',
      'alerta.reaberto:' || v_alerta_id::text,
      jsonb_build_object(
        'alerta_id', v_alerta_id,
        'reaberto_de', v_fechado.id,
        'nivel', p_nivel,
        'reabertura_n', v_reabertura
      )
    )
    on conflict (chave_idempotencia) do nothing;
  end if;

  return v_alerta_id;
end;
$$;

revoke all on function casadobud.fn_alerta_detectar(uuid, text, text, uuid, jsonb, uuid, uuid, text, boolean) from public;
grant execute on function casadobud.fn_alerta_detectar(uuid, text, text, uuid, jsonb, uuid, uuid, text, boolean) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 8. Encerrar alerta com carência azul / contador
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_alerta_encerrar(
  p_alerta_id uuid,
  p_estado text,
  p_intervencao_id uuid default null,
  p_nota text default null
)
returns void
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_alerta casadobud.alerta%rowtype;
begin
  if p_estado not in ('encerrado', 'falso_positivo') then
    raise exception 'ESTADO_INVALIDO';
  end if;

  select * into v_alerta from casadobud.alerta where id = p_alerta_id for update;
  if not found then
    raise exception 'ALERTA_NAO_ENCONTRADO';
  end if;

  update casadobud.alerta
     set estado = p_estado,
         encerrado_em = now(),
         desfecho = coalesce(desfecho, p_estado),
         carencia_ate = case
           when p_estado = 'falso_positivo' and nivel = 'azul'
             then now() + interval '14 days'
           else carencia_ate
         end
   where id = p_alerta_id;

  if p_intervencao_id is not null then
    update casadobud.intervencao
       set fechou_alerta_id = p_alerta_id,
           alerta_id = coalesce(alerta_id, p_alerta_id)
     where id = p_intervencao_id;
  end if;

  -- Azul: zera sequência de respostas abaixo
  if v_alerta.nivel = 'azul' then
    update casadobud.checkin_resposta
       set respostas_consecutivas_abaixo = 0
     where participante_id = v_alerta.participante_id
       and respondido_em = (
         select max(respondido_em)
           from casadobud.checkin_resposta
          where participante_id = v_alerta.participante_id
       );
  end if;

  insert into casadobud.alerta_evento (alerta_id, tipo, ator_tipo, payload)
  values (
    p_alerta_id, p_estado, 'membro',
    jsonb_build_object('intervencao_id', p_intervencao_id, 'nota', left(coalesce(p_nota, ''), 200))
  );
end;
$$;

revoke all on function casadobud.fn_alerta_encerrar(uuid, text, uuid, text) from public;
grant execute on function casadobud.fn_alerta_encerrar(uuid, text, uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 9. Rewire item 9 → fn_alerta_detectar (sem gravar valor em smhat_janela.item9)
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
    -- Nunca grava o valor do item 9 em smhat_janela; só flag booleana se necessário
    update casadobud.smhat_janela
       set flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('alerta_seguranca', true),
           item9 = null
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

-- ---------------------------------------------------------------------------
-- 10. Cortes/bandas oficiais ao concluir SMHAT2
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_smhat_banda(p_instrumento text, p_escore int)
returns text
language sql
immutable
as $$
  select case lower(p_instrumento)
    when 'gad7' then case
      when p_escore between 0 and 4 then 'minima'
      when p_escore between 5 and 9 then 'leve'
      when p_escore between 10 and 14 then 'moderada'
      else 'severa' end
    when 'phq9' then case
      when p_escore between 0 and 4 then 'minima'
      when p_escore between 5 and 9 then 'leve'
      when p_escore between 10 and 14 then 'moderada'
      when p_escore between 15 and 19 then 'moderadamente_severa'
      else 'severa' end
    when 'assq' then case
      when p_escore between 0 and 4 then 'nenhum'
      when p_escore between 5 and 7 then 'leve'
      when p_escore between 8 and 10 then 'moderado'
      else 'severo' end
    when 'edeqs' then case when p_escore >= 15 then 'acima_do_corte' else 'abaixo_do_corte' end
    when 'audit' then case
      when p_escore between 0 and 7 then 'baixo_risco'
      when p_escore between 8 and 14 then 'uso_de_risco'
      else 'provavel_dependencia' end
    when 'pcptsd5' then case when p_escore >= 3 then 'acima_do_corte' else 'abaixo_do_corte' end
    when 'cageaid' then case when p_escore >= 2 then 'acima_do_corte' else 'abaixo_do_corte' end
    else null
  end;
$$;

create or replace function casadobud.fn_smhat_corte(p_instrumento text)
returns smallint
language sql
immutable
as $$
  select case lower(p_instrumento)
    when 'gad7' then 10
    when 'phq9' then 10
    when 'assq' then 8
    when 'edeqs' then 15
    when 'audit' then 8
    when 'pcptsd5' then 3
    when 'cageaid' then 2
    else null
  end::smallint;
$$;

create or replace function public.app_smhat_concluir(p_janela_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_janela casadobud.smhat_janela%rowtype;
  r record;
  v_escore int;
  v_corte smallint;
  v_flag boolean;
  v_banda text;
  v_enum casadobud.instrumento_smhat;
  v_precisa boolean := false;
  v_motivos jsonb := '[]'::jsonb;
  v_alerta uuid;
  v_completos int := 0;
begin
  select * into v_janela
    from casadobud.smhat_janela
   where id = p_janela_id and participante_id = auth.uid()
     and estado in ('aberta', 'enviada', 'em_andamento');
  if not found then
    raise exception 'NAO_ENCONTRADO';
  end if;

  for r in
    select unnest(array['gad7','phq9','assq','edeqs','audit','pcptsd5','cageaid']) as inst
  loop
    begin
      v_enum := r.inst::casadobud.instrumento_smhat;
    exception when others then
      continue;
    end;

    select sum(valor)::int into v_escore
      from casadobud.smhat_resposta
     where janela_id = p_janela_id
       and lower(replace(instrumento, '-', '')) in (r.inst, replace(r.inst, 'edeqs', 'edeqs'));

    -- Conta itens respondidos (simplificado: escore presente = completo o bastante para gravar)
    if v_escore is null then
      insert into casadobud.smhat_escore (
        janela_id, instrumento, escore, banda, flag_positivo, corte, calculo_versao
      ) values (
        p_janela_id, v_enum, null, null, null,
        casadobud.fn_smhat_corte(r.inst), 'smhat2-2026.12'
      )
      on conflict (janela_id, instrumento) do update
        set escore = null, banda = null, flag_positivo = null,
            calculo_versao = 'smhat2-2026.12', calculado_em = now();
      continue;
    end if;

    v_completos := v_completos + 1;
    v_corte := casadobud.fn_smhat_corte(r.inst);
    v_flag := v_escore >= v_corte;
    v_banda := casadobud.fn_smhat_banda(r.inst, v_escore);
    if v_flag then
      v_precisa := true;
      v_motivos := v_motivos || jsonb_build_array(
        jsonb_build_object(
          'instrumento', r.inst,
          'escore', v_escore,
          'banda', v_banda,
          'corte', v_corte,
          'janela_nome', v_janela.nome
        )
      );
    end if;

    insert into casadobud.smhat_escore (
      janela_id, instrumento, escore, banda, flag_positivo, corte, calculo_versao
    ) values (
      p_janela_id, v_enum, v_escore, v_banda, v_flag, v_corte, 'smhat2-2026.12'
    )
    on conflict (janela_id, instrumento) do update
      set escore = excluded.escore,
          banda = excluded.banda,
          flag_positivo = excluded.flag_positivo,
          corte = excluded.corte,
          calculo_versao = excluded.calculo_versao,
          calculado_em = now();
  end loop;

  update casadobud.smhat_janela
     set estado = case when v_completos >= 7 then 'concluida' else 'concluida' end,
         concluida_em = now(),
         precisa_avaliacao = v_precisa,
         calculo_versao = 'smhat2-2026.12',
         escores = null,
         flags = coalesce(flags, '{}'::jsonb) - 'item9_positivo'
   where id = p_janela_id;

  if v_precisa then
    v_alerta := casadobud.fn_alerta_detectar(
      auth.uid(),
      'ambar',
      'smhat_corte',
      p_janela_id,
      jsonb_build_object('instrumentos', v_motivos),
      null,
      v_janela.grupo_id,
      'smhat2',
      false
    );
  end if;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'smhat.concluida',
    'smhat.concluida:' || p_janela_id::text,
    jsonb_build_object(
      'janela_id', p_janela_id,
      'participante_id', auth.uid(),
      'precisa_avaliacao', v_precisa,
      'alerta_seguranca', coalesce((v_janela.flags ->> 'alerta_seguranca')::boolean, false)
    )
  )
  on conflict (chave_idempotencia) do nothing;

  return jsonb_build_object(
    'ok', true,
    'janela_id', p_janela_id,
    'estado', 'concluida',
    'precisa_avaliacao', v_precisa,
    'alerta_id', v_alerta
  );
end;
$$;
