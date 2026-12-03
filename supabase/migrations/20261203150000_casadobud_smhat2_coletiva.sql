-- casadobud · SMHAT2 coletiva do Elenco · lote 03/12 (Ajustes #25, #13, #10)
-- Pré-requisito: 20261130120000_casadobud_schema.sql (+ check-in / revogar se presentes)
--
-- Fluxo 4 (ida):  enviar_smhat2(destinatarios, nome, prazo, lembrete)
--                 → uma smhat_janela por atleta (mesmo lote_id) → evento_outbox 'smhat.enviada'
-- Fluxo 5:        enviar_smhat_lembrete(janela_id, participante_id)
--                 → outbox 'smhat.lembrete' · chave smhat:{janela}:{participante}:{dia} · 1/dia
-- Volta (contrato do app — Companion consome; stubs aqui):
--                 app_pedidos_pendentes inclui envelope SMHAT2
--                 app_smhat_responder / app_smhat_concluir (item 9 → vermelho; escores no servidor)
--
-- #10: sem rastreio.* / evento-gatilho; janela não nasce por calendário nem gatilho.

-- ---------------------------------------------------------------------------
-- smhat_janela: lote, nome livre, lembrete; tipo deixa de ser o único rótulo
-- ---------------------------------------------------------------------------

alter table casadobud.smhat_janela
  add column if not exists lote_id uuid,
  add column if not exists nome text,
  add column if not exists lembrete jsonb not null
    default '{"modo":"diario","maximo":7}',
  add column if not exists psicologo_id uuid references casadobud.membro(id);

-- backfill nome a partir de tipo legado (pré/meio/fim) quando ainda vazio
update casadobud.smhat_janela
   set nome = case tipo
     when 'pre' then 'Pré-temporada'
     when 'meio' then 'Meio'
     when 'fim' then 'Fim'
     else coalesce(nome, 'Outra')
   end
 where nome is null or btrim(nome) = '';

alter table casadobud.smhat_janela
  alter column nome set not null;

-- lote obrigatório em janelas novas; backfill sintético para seed antigo
update casadobud.smhat_janela
   set lote_id = coalesce(lote_id, id)
 where lote_id is null;

alter table casadobud.smhat_janela
  alter column lote_id set not null;

create index if not exists smhat_janela_lote on casadobud.smhat_janela (lote_id);
create index if not exists smhat_janela_participante_estado
  on casadobud.smhat_janela (participante_id, estado);

alter table casadobud.smhat_janela
  drop constraint if exists smhat_janela_lembrete_valido,
  add constraint smhat_janela_lembrete_valido check (
    coalesce(
      (lembrete->>'modo') in ('diario', 'nenhum')
      and (lembrete->>'maximo')::int between 1 and 7,
      false
    )
  );

-- tipo: só rótulos de produto (sem gatilho/clinica); coluna permanece por compat
update casadobud.smhat_janela
   set tipo = 'outra'
 where tipo not in ('pre', 'meio', 'fim', 'outra');

alter table casadobud.smhat_janela
  drop constraint if exists smhat_janela_tipo_valido,
  add constraint smhat_janela_tipo_valido check (
    tipo in ('pre', 'meio', 'fim', 'outra')
  );

-- evento_gatilho_id: deixa de ser usado (coluna permanece; novos envios gravam null)
comment on column casadobud.smhat_janela.evento_gatilho_id is
  'Arquivado 03/12 (#10): pesquisa por gatilho saiu do produto. Sempre null em envios novos.';

-- view: item 9 só como flag_item9 (nunca o valor numérico)
-- DROP first: CREATE OR REPLACE cannot rename columns (42P16) if a prior view
-- already exposed `id` instead of `janela_id`.
drop view if exists casadobud.v_smhat2_resposta;
create view casadobud.v_smhat2_resposta with (security_invoker = true) as
  select
    j.id as janela_id,
    j.lote_id,
    j.participante_id,
    j.grupo_id,
    j.nome,
    j.abre_em,
    j.fecha_em,
    j.estado,
    j.passo_final,
    j.escores,
    j.flags,
    (coalesce(j.item9, 0) >= 1) as flag_item9,
    j.concluida_em,
    j.calculo_versao
  from casadobud.smhat_janela j
  join casadobud.grupo g on g.id = j.grupo_id
  where casadobud.fn_trilha(g.instituicao_id) = 'clube'
    and casadobud.psicologo_ve(j.participante_id);

grant select on casadobud.v_smhat2_resposta to authenticated;

-- ---------------------------------------------------------------------------
-- Ida: enviar_smhat2 — só coletiva do Elenco
-- ---------------------------------------------------------------------------

create or replace function casadobud.enviar_smhat2(
  p_participante_ids uuid[],
  p_nome text,
  p_prazo_dias int default 7,
  p_lembrete jsonb default '{"modo":"diario","maximo":7}',
  p_fuso text default 'America/Sao_Paulo'
) returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_membro record;
  v_lote uuid := gen_random_uuid();
  v_nome text := btrim(coalesce(p_nome, ''));
  v_abre timestamptz := now();
  v_fecha timestamptz;
  v_tipo text;
  v_janelas jsonb;
  v_participante uuid;
  v_grupo uuid;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO';
  end if;
  if v_membro.trilha <> 'clube' then
    raise exception 'TRILHA_INDISPONIVEL';
  end if;
  if cardinality(p_participante_ids) is null or cardinality(p_participante_ids) < 1 then
    raise exception 'DESTINATARIOS_VAZIOS';
  end if;
  if char_length(v_nome) < 1 or char_length(v_nome) > 40 then
    raise exception 'NOME_INVALIDO';
  end if;
  if p_prazo_dias not in (3, 5, 7, 10, 14) then
    raise exception 'PRAZO_INVALIDO';
  end if;
  if not coalesce(
    (p_lembrete->>'modo') in ('diario', 'nenhum')
    and (p_lembrete->>'maximo')::int between 1 and 7,
    false
  ) then
    raise exception 'LEMBRETE_INVALIDO';
  end if;

  v_fecha := v_abre + make_interval(days => p_prazo_dias);
  v_tipo := case lower(v_nome)
    when 'pré-temporada' then 'pre'
    when 'pre-temporada' then 'pre'
    when 'meio' then 'meio'
    when 'fim' then 'fim'
    else 'outra'
  end;

  foreach v_participante in array p_participante_ids loop
    select v.grupo_id into v_grupo
      from casadobud.vinculo_instituicao v
      join casadobud.instituicao i on i.id = v.instituicao_id and i.trilha = 'clube'
     where v.participante_id = v_participante
       and v.fim is null
       and v.grupo_id = any(v_membro.grupos);
    if v_grupo is null then
      raise exception 'PARTICIPANTE_FORA_DO_ELENCO';
    end if;
    if not casadobud.psicologo_ve(v_participante) then
      raise exception 'RBAC_NEGADO';
    end if;
  end loop;

  with nova as (
    insert into casadobud.smhat_janela (
      lote_id, participante_id, grupo_id, tipo, nome, evento_gatilho_id,
      abre_em, fecha_em, estado, lembrete, psicologo_id
    )
    select
      v_lote,
      p,
      (
        select v.grupo_id
          from casadobud.vinculo_instituicao v
         where v.participante_id = p and v.fim is null
         limit 1
      ),
      v_tipo,
      v_nome,
      null,
      v_abre,
      v_fecha,
      'aberta',
      p_lembrete,
      v_membro.membro_id
    from unnest(p_participante_ids) as p
    returning id, participante_id, abre_em, fecha_em
  )
  select jsonb_agg(
           jsonb_build_object(
             'janela_id', id,
             'participante_id', participante_id,
             'abre_em', abre_em,
             'fecha_em', fecha_em
           )
           order by participante_id
         )
    into v_janelas
    from nova;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'smhat.enviada',
    'smhat.enviada:' || v_lote,
    jsonb_build_object(
      'lote_id', v_lote,
      'nome', v_nome,
      'prazo_dias', p_prazo_dias,
      'lembrete', p_lembrete,
      'janelas', v_janelas
    )
  );

  perform casadobud.fn_registrar_auditoria(
    'smhat.enviar', 'lote', v_lote,
    jsonb_build_object('destinatarios', cardinality(p_participante_ids), 'nome', v_nome)
  );

  return jsonb_build_object(
    'lote_id', v_lote,
    'enviados', cardinality(p_participante_ids),
    'janelas', v_janelas
  );
end;
$$;

revoke all on function casadobud.enviar_smhat2(uuid[], text, int, jsonb, text) from public;
grant execute on function casadobud.enviar_smhat2(uuid[], text, int, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Fluxo 5: lembrete manual de pesquisa vencida (1 por atleta por dia)
-- ---------------------------------------------------------------------------

create or replace function casadobud.enviar_smhat_lembrete(
  p_janela_id uuid,
  p_participante_id uuid,
  p_fuso text default 'America/Sao_Paulo'
) returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_membro record;
  v_janela casadobud.smhat_janela%rowtype;
  v_dia date := (now() at time zone p_fuso)::date;
  v_chave text;
  v_inserted int := 0;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO';
  end if;
  if v_membro.trilha <> 'clube' then
    raise exception 'TRILHA_INDISPONIVEL';
  end if;

  select * into v_janela
    from casadobud.smhat_janela
   where id = p_janela_id
     and participante_id = p_participante_id
     and estado = 'aberta';
  if not found then
    raise exception 'JANELA_NAO_ENCONTRADA';
  end if;
  if not casadobud.psicologo_ve(p_participante_id) then
    raise exception 'RBAC_NEGADO';
  end if;

  v_chave := 'smhat:' || p_janela_id::text || ':' || p_participante_id::text || ':' || v_dia::text;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'smhat.lembrete',
    v_chave,
    jsonb_build_object(
      'participante_id', p_participante_id,
      'janela_id', p_janela_id,
      'chave_idempotencia', v_chave
    )
  )
  on conflict (chave_idempotencia) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return jsonb_build_object('ok', false, 'reason', 'already_today', 'chave_idempotencia', v_chave);
  end if;

  perform casadobud.fn_registrar_auditoria(
    'smhat.lembrete_enviado', 'janela', p_janela_id,
    jsonb_build_object('participante_id', p_participante_id, 'chave_idempotencia', v_chave)
  );

  return jsonb_build_object('ok', true, 'chave_idempotencia', v_chave);
end;
$$;

revoke all on function casadobud.enviar_smhat_lembrete(uuid, uuid, text) from public;
grant execute on function casadobud.enviar_smhat_lembrete(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- app_pedidos_pendentes: inclui envelope SMHAT2 (junto com check-in)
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
    )

  union all

  select
    'smhat2'::text,
    j.id,
    jsonb_build_object(
      'janela_id', j.id,
      'lote_id', j.lote_id,
      'nome', j.nome,
      'abre_em', j.abre_em,
      'fecha_em', j.fecha_em,
      'lembrete', j.lembrete
    )
  from casadobud.smhat_janela j
  join casadobud.vinculo_instituicao v on v.participante_id = j.participante_id and v.fim is null
  join casadobud.instituicao i on i.id = v.instituicao_id and i.trilha = 'clube'
  where j.participante_id = auth.uid()
    and j.estado = 'aberta'
    and (now() at time zone p_fuso) >= (j.abre_em at time zone p_fuso)
    and (now() at time zone p_fuso) < (j.fecha_em at time zone p_fuso);
end;
$$;

revoke all on function public.app_pedidos_pendentes(date, text) from public;
grant execute on function public.app_pedidos_pendentes(date, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Contratos app_* (stubs de contrato — Companion implementa UX; RPCs no mesmo Supabase)
-- app_smhat_responder / app_smhat_concluir: item 9 ≥ 1 → alerta vermelho imediato;
-- conclusão calcula escores/bandas e cortes âmbar. Detalhe clínico no card Companion.
-- ---------------------------------------------------------------------------

create or replace function public.app_smhat_responder(
  p_janela_id uuid,
  p_instrumento text,
  p_item smallint,
  p_opcao_id text
) returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_janela casadobud.smhat_janela%rowtype;
  v_valor smallint;
  v_alerta uuid;
begin
  select * into v_janela
    from casadobud.smhat_janela
   where id = p_janela_id and participante_id = auth.uid() and estado = 'aberta';
  if not found then
    raise exception 'NAO_ENCONTRADO';
  end if;

  -- valor numérico da opção (Companion envia opcao_id; mapeamento simplificado 0–3)
  v_valor := greatest(0, least(3, coalesce(nullif(regexp_replace(p_opcao_id, '\D', '', 'g'), '')::int, 0)));

  insert into casadobud.smhat_resposta (janela_id, instrumento, item, opcao_id, valor)
  values (p_janela_id, p_instrumento, p_item, p_opcao_id, v_valor)
  on conflict (janela_id, instrumento, item) do update
    set opcao_id = excluded.opcao_id,
        valor = excluded.valor,
        respondido_em = now();

  -- PHQ-9 item 9 ≥ 1 → vermelho imediato (sem expor o valor na view)
  if lower(p_instrumento) in ('phq9', 'phq-9') and p_item = 9 and v_valor >= 1 then
    update casadobud.smhat_janela
       set item9 = v_valor,
           flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('item9_positivo', true)
     where id = p_janela_id;

    insert into casadobud.alerta (
      instituicao_id, grupo_id, participante_id, nivel, origem, categoria,
      detectado_em, dedupe_chave
    )
    select
      v.instituicao_id, v.grupo_id, v.participante_id, 'vermelho', 'smhat_item9', 'seguranca',
      now(), 'smhat_item9:' || p_janela_id::text
    from casadobud.vinculo_instituicao v
    where v.participante_id = auth.uid() and v.fim is null
    on conflict (dedupe_chave) where estado not in ('encerrado', 'falso_positivo')
    do update set deteccoes = alerta.deteccoes + 1
    returning id into v_alerta;

    if v_alerta is not null then
      insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
      values (
        'smhat.item9_positivo',
        'smhat.item9:' || p_janela_id::text,
        jsonb_build_object(
          'janela_id', p_janela_id,
          'participante_id', auth.uid(),
          'flag_item9', true,
          'alerta_id', v_alerta
        )
      )
      on conflict (chave_idempotencia) do nothing;

      insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
      values (
        'alerta.criado',
        'alerta.criado:' || v_alerta::text,
        jsonb_build_object('alerta_id', v_alerta, 'nivel', 'vermelho', 'origem', 'smhat_item9')
      )
      on conflict (chave_idempotencia) do nothing;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'janela_id', p_janela_id, 'instrumento', p_instrumento, 'item', p_item);
end;
$$;

revoke all on function public.app_smhat_responder(uuid, text, smallint, text) from public;
grant execute on function public.app_smhat_responder(uuid, text, smallint, text) to authenticated;

create or replace function public.app_smhat_concluir(p_janela_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_janela casadobud.smhat_janela%rowtype;
begin
  select * into v_janela
    from casadobud.smhat_janela
   where id = p_janela_id and participante_id = auth.uid() and estado = 'aberta';
  if not found then
    raise exception 'NAO_ENCONTRADO';
  end if;

  -- Escores/bandas oficiais e cortes âmbar: Companion + seed clínico; aqui fecha a janela
  -- e emite smhat.concluida. Cálculo completo (ASSQ pesos, bandas) fica na revisão com Rafaela.
  update casadobud.smhat_janela
     set estado = 'concluida',
         concluida_em = now(),
         calculo_versao = coalesce(calculo_versao, 'smhat2_v1')
   where id = p_janela_id;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'smhat.concluida',
    'smhat.concluida:' || p_janela_id::text,
    jsonb_build_object(
      'janela_id', p_janela_id,
      'participante_id', auth.uid(),
      'flag_item9', coalesce(v_janela.item9, 0) >= 1
    )
  )
  on conflict (chave_idempotencia) do nothing;

  return jsonb_build_object('ok', true, 'janela_id', p_janela_id, 'estado', 'concluida');
end;
$$;

revoke all on function public.app_smhat_concluir(uuid) from public;
grant execute on function public.app_smhat_concluir(uuid) to authenticated;
