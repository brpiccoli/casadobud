-- casadobud · check-in prescrito ida e volta · lote 03/12 (Ajustes #14, #24, #26)
-- Pré-requisito: 20261130120000_casadobud_schema.sql
--
-- Fluxo 2 (ida):    prescrever_checkin → checkin_prescrito (+ checkin_modelo) → evento_outbox 'checkin.prescrito'
-- Fluxo 3 (volta):  app_pedidos_pendentes() → app_checkin_responder(respostas[]) → checkin_resposta_item
--                   → (modelo padrão) composto + z + azul → evento_outbox 'checkin.respondido' / 'alerta.criado'
--
-- As RPCs app_* ficam em public porque o Companion só enxerga esse schema; rodam com o JWT da pessoa
-- (participante = auth.uid()). São o contrato do app: o Companion consome, não reimplementa.
-- Pendente neste lote (fica no card Modelo de dados): índices de volume, política de retenção/LGPD
-- (apagar em 30 dias após revogação) e grants finos de PostgREST.

-- ---------------------------------------------------------------------------
-- Modelo de check-in (Ajustes #14). modelo_id nulo em checkin_prescrito = Hooper padrão.
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_checkin_itens_hooper()
returns jsonb
language sql
immutable
as $$
  select '[
    {"id":"sono","rotulo":"Sono","escala":7},
    {"id":"fadiga","rotulo":"Fadiga","escala":7},
    {"id":"dor","rotulo":"Dor","escala":7},
    {"id":"estresse","rotulo":"Estresse","escala":7},
    {"id":"humor","rotulo":"Humor","escala":7}
  ]'::jsonb;
$$;

-- itens[≤7] {id, rotulo, escala = 7}; ids únicos
create or replace function casadobud.fn_checkin_itens_validos(p_itens jsonb)
returns boolean
language sql
immutable
as $$
  select
    jsonb_typeof(p_itens) = 'array'
    and jsonb_array_length(p_itens) between 1 and 7
    and not exists (
      select 1 from jsonb_array_elements(p_itens) e
      where jsonb_typeof(e) <> 'object'
         or coalesce(btrim(e->>'id'), '') = ''
         or char_length(coalesce(btrim(e->>'rotulo'), '')) not between 1 and 50
         or (e->>'escala') is distinct from '7'
    )
    and (
      select count(distinct e->>'id') = jsonb_array_length(p_itens)
      from jsonb_array_elements(p_itens) e
    );
$$;

create table if not exists casadobud.checkin_modelo (
  id uuid primary key default gen_random_uuid(),
  instituicao_id uuid not null references casadobud.instituicao(id),
  nome text not null check (char_length(btrim(nome)) between 1 and 40),
  itens jsonb not null check (casadobud.fn_checkin_itens_validos(itens)),
  criado_por uuid references casadobud.membro(id),
  criado_em timestamptz not null default now()
);
create index if not exists checkin_modelo_instituicao on casadobud.checkin_modelo (instituicao_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- checkin_prescrito: modelo, lembrete (#24) e início com hora
-- ---------------------------------------------------------------------------

alter table casadobud.checkin_prescrito
  add column if not exists modelo_id uuid references casadobud.checkin_modelo(id),
  add column if not exists lembrete jsonb not null
    default '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}',
  add column if not exists inicio_hora time not null default '09:00';

-- `inicio` e `fim` seguem como date (fim = inicio + duração × 7). A hora do primeiro envio fica em inicio_hora.
alter table casadobud.checkin_prescrito
  drop constraint if exists checkin_prescrito_estado_valido,
  add constraint checkin_prescrito_estado_valido check (estado in ('ativa', 'encerrada', 'cancelada')),
  drop constraint if exists checkin_prescrito_lembrete_valido,
  add constraint checkin_prescrito_lembrete_valido check (
    coalesce(
      (lembrete->>'horario') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      and (lembrete->>'repetir_a_cada_h')::int in (2, 3, 4, 6)
      and (lembrete->>'max_por_dia')::int between 1 and 5,
      false
    )
  );

-- um check-in ativo por atleta: a nova prescrição substitui a anterior
create unique index if not exists checkin_prescrito_ativa_unica
  on casadobud.checkin_prescrito (participante_id) where estado = 'ativa';
create index if not exists checkin_prescrito_lote on casadobud.checkin_prescrito (lote_id);

-- ---------------------------------------------------------------------------
-- Respostas. checkin_resposta (uma por dia) segue só no modelo padrão: composto, z e azul.
-- checkin_resposta_item guarda TODA resposta por item, padrão ou criado pelo psicólogo (#26).
-- ---------------------------------------------------------------------------

alter table casadobud.checkin_resposta
  add column if not exists dias_consecutivos_abaixo smallint not null default 0,
  add column if not exists gera_azul boolean not null default false;

create table if not exists casadobud.checkin_resposta_item (
  prescricao_id uuid not null references casadobud.checkin_prescrito(id),
  modelo_id uuid references casadobud.checkin_modelo(id),          -- nulo = Hooper padrão
  participante_id uuid not null,
  dia date not null,
  item_id text not null,
  valor smallint not null check (valor between 1 and 7),
  respondido_em timestamptz not null default now(),
  primary key (prescricao_id, dia, item_id)
);
create index if not exists checkin_resposta_item_participante
  on casadobud.checkin_resposta_item (participante_id, dia);
create index if not exists checkin_resposta_item_modelo
  on casadobud.checkin_resposta_item (modelo_id, dia);
create index if not exists checkin_resposta_participante_dia
  on casadobud.checkin_resposta (participante_id, dia desc);

create or replace view casadobud.v_checkin_resposta_item with (security_invoker = true) as
  select i.*
  from casadobud.checkin_resposta_item i
  where casadobud.psicologo_ve(i.participante_id);

-- ---------------------------------------------------------------------------
-- RLS: psicólogo lê o que é do seu grupo; escrita só pelas RPCs security definer.
-- ---------------------------------------------------------------------------

alter table casadobud.checkin_modelo enable row level security;
alter table casadobud.checkin_prescrito enable row level security;
alter table casadobud.checkin_resposta enable row level security;
alter table casadobud.checkin_resposta_item enable row level security;

drop policy if exists checkin_modelo_instituicao_le on casadobud.checkin_modelo;
create policy checkin_modelo_instituicao_le on casadobud.checkin_modelo for select using (
  instituicao_id = (select m.instituicao_id from casadobud.fn_membro_atual() m)
);

drop policy if exists checkin_prescrito_psicologo_le on casadobud.checkin_prescrito;
create policy checkin_prescrito_psicologo_le on casadobud.checkin_prescrito for select using (
  casadobud.psicologo_ve(participante_id)
);

drop policy if exists checkin_resposta_psicologo_le on casadobud.checkin_resposta;
create policy checkin_resposta_psicologo_le on casadobud.checkin_resposta for select using (
  casadobud.psicologo_ve(participante_id)
);

drop policy if exists checkin_resposta_item_psicologo_le on casadobud.checkin_resposta_item;
create policy checkin_resposta_item_psicologo_le on casadobud.checkin_resposta_item for select using (
  casadobud.psicologo_ve(participante_id)
);

-- leitura via views/funções security invoker: o RLS acima é quem filtra
grant select on
  casadobud.checkin_modelo, casadobud.checkin_prescrito,
  casadobud.checkin_resposta, casadobud.checkin_resposta_item,
  casadobud.v_checkin, casadobud.v_checkin_resposta_item
to authenticated;

-- ---------------------------------------------------------------------------
-- Ida: prescrever_checkin (chamada pelo psicólogo na casadobud)
-- ---------------------------------------------------------------------------

create or replace function casadobud.prescrever_checkin(
  p_participante_ids uuid[],
  p_modelo_id uuid default null,                 -- nulo + p_novo_modelo nulo = Hooper padrão
  p_novo_modelo jsonb default null,              -- {"nome": "...", "itens": ["rótulo", ...]}
  p_inicio timestamptz default now(),
  p_cadencia text default 'diario',
  p_duracao_semanas smallint default 4,
  p_contexto text default 'outro',
  p_contexto_outro text default null,
  p_lembrete jsonb default '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}',
  p_fuso text default 'America/Sao_Paulo'
) returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_membro record;
  v_lote uuid := gen_random_uuid();
  v_modelo_id uuid := p_modelo_id;
  v_modelo_nome text;
  v_modelo_itens jsonb;
  v_modelo_tipo text;
  v_dias smallint[];
  v_inicio_data date := (p_inicio at time zone p_fuso)::date;
  v_inicio_hora time := date_trunc('minute', p_inicio at time zone p_fuso)::time;
  v_participante uuid;
  v_substituidos uuid[];
  v_prescricoes jsonb;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO';
  end if;
  if v_membro.trilha <> 'clube' then
    raise exception 'TRILHA_INDISPONIVEL';
  end if;

  if p_participante_ids is null or coalesce(array_length(p_participante_ids, 1), 0) = 0 then
    raise exception 'SEM_DESTINATARIOS';
  end if;
  foreach v_participante in array p_participante_ids loop
    if not casadobud.psicologo_ve(v_participante) then
      raise exception 'RBAC_NEGADO';
    end if;
  end loop;

  if p_cadencia not in ('diario', '3x_semana', 'semanal')
     or p_duracao_semanas not in (2, 4, 8)
     or p_contexto not in ('pos_lesao', 'viagem', 'pre_competicao', 'outro')
     or (p_contexto = 'outro' and char_length(coalesce(btrim(p_contexto_outro), '')) not between 1 and 60)
     or v_inicio_data < (now() at time zone p_fuso)::date then
    raise exception 'PARAMETRO_INVALIDO';
  end if;
  if not coalesce(
    (p_lembrete->>'horario') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    and (p_lembrete->>'repetir_a_cada_h')::int in (2, 3, 4, 6)
    and (p_lembrete->>'max_por_dia')::int between 1 and 5,
    false
  ) then
    raise exception 'LEMBRETE_INVALIDO';
  end if;

  v_dias := case p_cadencia
    when 'diario' then array[1, 2, 3, 4, 5, 6, 7]::smallint[]
    when '3x_semana' then array[1, 3, 5]::smallint[]
    else array[1]::smallint[]
  end;

  if p_novo_modelo is not null then
    select jsonb_agg(
             jsonb_build_object('id', 'item-' || t.n, 'rotulo', t.rotulo, 'escala', 7)
             order by t.n
           )
      into v_modelo_itens
      from (
        select row_number() over (order by w.ord) as n, w.rotulo
        from (
          select btrim(regexp_replace(l.rotulo, '\s+', ' ', 'g')) as rotulo, l.ord
          from jsonb_array_elements_text(coalesce(p_novo_modelo->'itens', '[]'::jsonb))
               with ordinality as l(rotulo, ord)
        ) w
        where w.rotulo <> ''
      ) t;
    if v_modelo_itens is null or not casadobud.fn_checkin_itens_validos(v_modelo_itens) then
      raise exception 'ITENS_INVALIDOS';
    end if;
    insert into casadobud.checkin_modelo (instituicao_id, nome, itens, criado_por)
    values (v_membro.instituicao_id, btrim(coalesce(p_novo_modelo->>'nome', '')), v_modelo_itens, v_membro.membro_id)
    returning id, nome into v_modelo_id, v_modelo_nome;
    v_modelo_tipo := 'personalizado';
  elsif p_modelo_id is not null then
    select nome, itens into v_modelo_nome, v_modelo_itens
      from casadobud.checkin_modelo
      where id = p_modelo_id and instituicao_id = v_membro.instituicao_id;
    if v_modelo_itens is null then
      raise exception 'MODELO_INVALIDO';
    end if;
    v_modelo_tipo := 'personalizado';
  else
    v_modelo_id := null;
    v_modelo_nome := 'Check-in de bem-estar';
    v_modelo_itens := casadobud.fn_checkin_itens_hooper();
    v_modelo_tipo := 'padrao';
  end if;

  with cancelada as (
    update casadobud.checkin_prescrito
       set estado = 'cancelada'
     where participante_id = any(p_participante_ids) and estado = 'ativa'
    returning participante_id
  )
  select coalesce(array_agg(participante_id), '{}') into v_substituidos from cancelada;

  with nova as (
    insert into casadobud.checkin_prescrito (
      lote_id, participante_id, psicologo_id, cadencia, dias_semana, duracao_semanas,
      contexto, contexto_outro, lembrete, modelo_id, inicio, inicio_hora, horario_lembrete
    )
    select v_lote, p, v_membro.membro_id, p_cadencia, v_dias, p_duracao_semanas,
           p_contexto, case when p_contexto = 'outro' then btrim(p_contexto_outro) end,
           p_lembrete, v_modelo_id, v_inicio_data, v_inicio_hora, (p_lembrete->>'horario')::time
    from unnest(p_participante_ids) as p
    returning *
  )
  select jsonb_agg(
           jsonb_build_object(
             'id', id,
             'participante_id', participante_id,
             'cadencia', cadencia,
             'dias_semana', dias_semana,
             'duracao_semanas', duracao_semanas,
             'contexto', contexto,
             'contexto_outro', contexto_outro,
             'lembrete', lembrete,
             'inicio', inicio,
             'inicio_hora', inicio_hora,
             'fim', fim
           )
           order by participante_id
         )
    into v_prescricoes
    from nova;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'checkin.prescrito',
    'checkin.prescrito:' || v_lote,
    jsonb_build_object(
      'lote_id', v_lote,
      'modelo', jsonb_build_object(
        'id', v_modelo_id, 'tipo', v_modelo_tipo, 'nome', v_modelo_nome, 'itens', v_modelo_itens
      ),
      'prescricoes', v_prescricoes
    )
  );

  perform casadobud.fn_registrar_auditoria(
    'checkin.prescrever', 'lote', v_lote,
    jsonb_build_object('participantes', cardinality(p_participante_ids), 'modelo_id', v_modelo_id)
  );

  return jsonb_build_object(
    'lote_id', v_lote,
    'modelo_id', v_modelo_id,
    'prescricoes', v_prescricoes,
    'substituidos', to_jsonb(v_substituidos)
  );
end;
$$;

revoke all on function casadobud.prescrever_checkin(uuid[], uuid, jsonb, timestamptz, text, smallint, text, text, jsonb, text) from public;
grant execute on function casadobud.prescrever_checkin(uuid[], uuid, jsonb, timestamptz, text, smallint, text, text, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Ida, lado do app: app_pedidos_pendentes
-- Devolve o que o app deve mostrar hoje. Hoje só check-in; rastreio e SMHAT2 entram pelos cards deles.
-- ---------------------------------------------------------------------------

create or replace function public.app_pedidos_pendentes(
  p_dia date default null,
  p_fuso text default 'America/Sao_Paulo'
) returns table (pedido_tipo text, pedido_id uuid, pedido_payload jsonb)
language plpgsql
stable
security definer
set search_path = casadobud, public
as $$
declare
  v_dia date := coalesce(p_dia, (now() at time zone p_fuso)::date);
begin
  return query
  select
    'checkin'::text,
    c.id,
    jsonb_build_object(
      'prescricao_id', c.id,
      'dia', v_dia,
      'fim', c.fim,
      'modelo', jsonb_build_object(
        'id', c.modelo_id,
        'nome', coalesce(m.nome, 'Check-in de bem-estar'),
        'itens', coalesce(m.itens, casadobud.fn_checkin_itens_hooper())
      ),
      'lembrete', c.lembrete
    )
  from casadobud.checkin_prescrito c
  left join casadobud.checkin_modelo m on m.id = c.modelo_id
  join casadobud.vinculo_instituicao v on v.participante_id = c.participante_id and v.fim is null
  join casadobud.instituicao i on i.id = v.instituicao_id and i.trilha = 'clube'
  where c.participante_id = auth.uid()
    and c.estado = 'ativa'
    and v_dia >= c.inicio and v_dia < c.fim
    and extract(isodow from v_dia)::smallint = any(c.dias_semana)
    and not exists (
      select 1 from casadobud.checkin_resposta_item r
      where r.prescricao_id = c.id and r.dia = v_dia
    );
end;
$$;

revoke all on function public.app_pedidos_pendentes(date, text) from public;
grant execute on function public.app_pedidos_pendentes(date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Volta: app_checkin_responder(prescricao_id, respostas[]) — uma por dia no fuso da pessoa
-- p_respostas = [{"item_id": "sono", "valor": 4}, ...] com exatamente os itens do modelo.
-- Modelo padrão: composto 5–35, linha de base 21 dias (mínimo 10), z; azul com z ≤ −1,5 em 5 respostas seguidas.
-- Modelo próprio: só grava por item (média bruta na casadobud).
-- ---------------------------------------------------------------------------

create or replace function public.app_checkin_responder(
  p_prescricao_id uuid,
  p_respostas jsonb,
  p_dia date default null,
  p_fuso text default 'America/Sao_Paulo'
) returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  c_z_azul constant numeric := -1.5;
  c_seguidas constant int := 5;
  c_base_dias constant int := 21;
  c_base_min constant int := 10;
  c_sla_dias constant int := 7;

  v_hoje date := (now() at time zone p_fuso)::date;
  v_dia date := coalesce(p_dia, (now() at time zone p_fuso)::date);
  v_presc casadobud.checkin_prescrito%rowtype;
  v_itens jsonb;
  v_esperados text[];
  v_enviados text[];
  v_instituicao uuid;
  v_grupo uuid;
  v_sono smallint; v_fadiga smallint; v_dor smallint; v_estresse smallint; v_humor smallint;
  v_composto int;
  v_n int; v_media numeric; v_dp numeric;
  v_z numeric;
  v_previas int := 0;
  v_seguidas int := 0;
  v_azul boolean := false;
  v_alerta uuid;
begin
  select * into v_presc
    from casadobud.checkin_prescrito
    where id = p_prescricao_id and participante_id = auth.uid() and estado = 'ativa';
  if not found then
    raise exception 'NAO_ENCONTRADO';
  end if;

  select v.instituicao_id, v.grupo_id into v_instituicao, v_grupo
    from casadobud.vinculo_instituicao v
    join casadobud.instituicao i on i.id = v.instituicao_id and i.trilha = 'clube'
    where v.participante_id = v_presc.participante_id and v.fim is null;
  if v_instituicao is null then
    raise exception 'TRILHA_INDISPONIVEL';
  end if;

  if v_dia > v_hoje then
    raise exception 'DIA_INVALIDO';
  end if;
  if v_dia < v_presc.inicio or v_dia >= v_presc.fim
     or not (extract(isodow from v_dia)::smallint = any(v_presc.dias_semana)) then
    raise exception 'FORA_DA_CADENCIA';
  end if;

  select coalesce(m.itens, casadobud.fn_checkin_itens_hooper()) into v_itens
    from (select 1) x
    left join casadobud.checkin_modelo m on m.id = v_presc.modelo_id;

  if jsonb_typeof(p_respostas) is distinct from 'array'
     or exists (
       select 1 from jsonb_array_elements(p_respostas) e
       where jsonb_typeof(e) <> 'object'
          or case
               when jsonb_typeof(e->'valor') = 'number'
                 then not ((e->>'valor')::numeric between 1 and 7
                           and (e->>'valor')::numeric = trunc((e->>'valor')::numeric))
               else true
             end
     ) then
    raise exception 'RESPOSTA_INVALIDA';
  end if;

  select array_agg(e->>'item_id' order by e->>'item_id') into v_enviados
    from jsonb_array_elements(p_respostas) e;
  select array_agg(x->>'id' order by x->>'id') into v_esperados
    from jsonb_array_elements(v_itens) x;
  if v_enviados is distinct from v_esperados then
    raise exception 'RESPOSTA_INVALIDA';
  end if;

  if exists (
    select 1 from casadobud.checkin_resposta_item r
    where r.prescricao_id = v_presc.id and r.dia = v_dia
  ) then
    raise exception 'CHECKIN_JA_RESPONDIDO';
  end if;

  insert into casadobud.checkin_resposta_item (prescricao_id, modelo_id, participante_id, dia, item_id, valor)
  select v_presc.id, v_presc.modelo_id, v_presc.participante_id, v_dia,
         e->>'item_id', (e->>'valor')::smallint
  from jsonb_array_elements(p_respostas) e;

  if v_presc.modelo_id is null then
    select (e->>'valor')::smallint into v_sono from jsonb_array_elements(p_respostas) e where e->>'item_id' = 'sono';
    select (e->>'valor')::smallint into v_fadiga from jsonb_array_elements(p_respostas) e where e->>'item_id' = 'fadiga';
    select (e->>'valor')::smallint into v_dor from jsonb_array_elements(p_respostas) e where e->>'item_id' = 'dor';
    select (e->>'valor')::smallint into v_estresse from jsonb_array_elements(p_respostas) e where e->>'item_id' = 'estresse';
    select (e->>'valor')::smallint into v_humor from jsonb_array_elements(p_respostas) e where e->>'item_id' = 'humor';
    v_composto := v_sono + v_fadiga + v_dor + v_estresse + v_humor;

    select count(*), avg(r.composto), stddev_samp(r.composto)
      into v_n, v_media, v_dp
      from casadobud.checkin_resposta r
      where r.participante_id = v_presc.participante_id
        and r.dia >= v_dia - c_base_dias and r.dia < v_dia
        and r.composto is not null;
    if v_n >= c_base_min and coalesce(v_dp, 0) > 0 then
      v_z := round((v_composto - v_media) / v_dp, 2);
    end if;

    if v_z is not null and v_z <= c_z_azul then
      select count(*) into v_previas from (
        select sum(case when r.z_composto is null or r.z_composto > c_z_azul then 1 else 0 end)
                 over (order by r.dia desc rows between unbounded preceding and current row) as quebras
        from casadobud.checkin_resposta r
        where r.participante_id = v_presc.participante_id and r.dia < v_dia
      ) t where t.quebras = 0;
      v_seguidas := v_previas + 1;
    end if;
    v_azul := v_seguidas >= c_seguidas;

    insert into casadobud.checkin_resposta (
      prescricao_id, participante_id, dia, sono, fadiga, dor, estresse, humor,
      z_composto, dias_consecutivos_abaixo, gera_azul
    ) values (
      v_presc.id, v_presc.participante_id, v_dia, v_sono, v_fadiga, v_dor, v_estresse, v_humor,
      v_z, v_seguidas, v_azul
    );

    if v_azul then
      insert into casadobud.alerta (
        instituicao_id, grupo_id, participante_id, nivel, origem, categoria,
        detectado_em, sla_contato_ate, dedupe_chave
      ) values (
        v_instituicao, v_grupo, v_presc.participante_id, 'azul', 'checkin', 'bem_estar',
        now(), now() + make_interval(days => c_sla_dias), 'azul_checkin:' || v_presc.participante_id
      )
      on conflict (dedupe_chave) where estado not in ('encerrado', 'falso_positivo')
      do update set deteccoes = alerta.deteccoes + 1
      returning id into v_alerta;

      insert into casadobud.alerta_evento (alerta_id, tipo, ator_tipo, payload)
      values (v_alerta, 'checkin_abaixo_da_base', 'sistema',
              jsonb_build_object('dia', v_dia, 'z_composto', v_z, 'dias_consecutivos_abaixo', v_seguidas));

      insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
      values (
        'alerta.criado',
        'alerta.criado:azul_checkin:' || v_presc.participante_id || ':' || v_dia,
        jsonb_build_object('alerta_id', v_alerta, 'participante_id', v_presc.participante_id, 'nivel', 'azul', 'origem', 'checkin')
      );
    end if;
  end if;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'checkin.respondido',
    'checkin.respondido:' || v_presc.id || ':' || v_dia,
    jsonb_build_object(
      'prescricao_id', v_presc.id,
      'participante_id', v_presc.participante_id,
      'modelo_id', v_presc.modelo_id,
      'dia', v_dia,
      'z_composto', v_z,
      'dias_consecutivos_abaixo', v_seguidas,
      'gera_azul', v_azul
    )
  );

  return jsonb_build_object('ok', true, 'dia', v_dia);
end;
$$;

revoke all on function public.app_checkin_responder(uuid, jsonb, date, text) from public;
grant execute on function public.app_checkin_responder(uuid, jsonb, date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Fonte "Check-in prescrito" (#26): catálogo e série para o Novo gráfico e a tool obter_serie.
-- security invoker: as views já filtram por psicologo_ve.
-- p_medida = 'composto' ou o id de um item. Modelo padrão no composto devolve a soma 5–35 e o z médio;
-- modelo próprio devolve só a média bruta (z_medio nulo).
-- ---------------------------------------------------------------------------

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
  from casadobud.v_checkin h
  where p_modelo_id is null and p_medida = 'composto'
    and h.participante_id = any(p_participante_ids)
    and (p_de is null or h.dia >= p_de) and (p_ate is null or h.dia <= p_ate)
  group by h.dia
  union all
  select i.dia, round(avg(i.valor)::numeric, 1), count(*), null::numeric
  from casadobud.v_checkin_resposta_item i
  where i.modelo_id is not distinct from p_modelo_id
    and i.participante_id = any(p_participante_ids)
    and (p_de is null or i.dia >= p_de) and (p_ate is null or i.dia <= p_ate)
    and (
      (p_medida = 'composto' and p_modelo_id is not null)
      or (p_medida <> 'composto' and i.item_id = p_medida)
    )
  group by i.dia
  order by 1;
$$;

create or replace function casadobud.fn_checkin_fontes()
returns table (modelo_id uuid, nome text, tipo text, itens jsonb, respostas bigint, tem_z_azul boolean)
language sql
stable
as $$
  select null::uuid, 'Check-in de bem-estar', 'padrao', casadobud.fn_checkin_itens_hooper(),
         (select count(distinct (r.prescricao_id, r.dia)) from casadobud.v_checkin_resposta_item r where r.modelo_id is null),
         true
  union all
  select m.id, m.nome, 'personalizado', m.itens,
         (select count(distinct (r.prescricao_id, r.dia)) from casadobud.v_checkin_resposta_item r where r.modelo_id = m.id),
         false
  from casadobud.checkin_modelo m
  where exists (select 1 from casadobud.checkin_prescrito p where p.modelo_id = m.id and casadobud.psicologo_ve(p.participante_id));
$$;

revoke all on function casadobud.fn_checkin_serie(uuid, text, uuid[], date, date) from public;
revoke all on function casadobud.fn_checkin_fontes() from public;
grant execute on function casadobud.fn_checkin_serie(uuid, text, uuid[], date, date) to authenticated;
grant execute on function casadobud.fn_checkin_fontes() to authenticated;
