-- casadobud · desvínculo e revogação · lote 03/12 (Ajustes #20, #10)
-- Pré-requisito: 20261130120000_casadobud_schema.sql (+ check-in ida/volta se presente)
--
-- Terceira origem de revogação: psicólogo remove pela casadobud (Elenco › Remover).
-- Motivo_fim = casadobud; mesmo efeito de vinculo.revogado (listas, Premium, outbox, auditoria).
-- Pedidos pendentes cancelados: check-in e janela SMHAT2 (rastreio removido 03/12).
-- Coleta some das views na hora e é apagada em 30 dias (job diário + relógio adiantado).

-- ---------------------------------------------------------------------------
-- motivo_fim: inclui origem casadobud
-- ---------------------------------------------------------------------------

alter table casadobud.vinculo_instituicao
  drop constraint if exists vinculo_instituicao_motivo_fim_check;

alter table casadobud.vinculo_instituicao
  add constraint vinculo_instituicao_motivo_fim_check
  check (
    motivo_fim is null
    or motivo_fim in (
      'revogado_pelo_participante',
      'desvinculado_pela_instituicao',
      'contrato_encerrado',
      'conta_excluida',
      'casadobud'
    )
  );

-- Coluna de retenção da coleta (pessoa/casadobud → apagar em 30 dias)
alter table casadobud.vinculo_instituicao
  add column if not exists apagar_coleta_em timestamptz;

create index if not exists vinculo_apagar_coleta_em
  on casadobud.vinculo_instituicao (apagar_coleta_em)
  where apagar_coleta_em is not null;

-- ---------------------------------------------------------------------------
-- psicologo_ve: histórico permanece acessível após qualquer fim
-- (listas ativas filtram fim is null em listar_participantes / v_participante_ativo)
-- ---------------------------------------------------------------------------

create or replace function casadobud.psicologo_ve(p uuid) returns boolean
language sql
stable
security definer
set search_path = casadobud
as $$
  select exists (
    select 1
    from vinculo_instituicao v
    join membro_grupo mg on mg.grupo_id = v.grupo_id
    join membro m on m.id = mg.membro_id and m.ativo and m.papel = 'psicologo'
    where v.participante_id = p
      and m.user_id = auth.uid()
  );
$$;

create or replace view casadobud.v_participante_ativo with (security_invoker = true) as
  select *
  from casadobud.v_participante
  where status = 'ativo';

-- ---------------------------------------------------------------------------
-- listar_participantes: só vínculo ativo (some das listas na hora)
-- ---------------------------------------------------------------------------

create or replace function casadobud.listar_participantes(
  p_grupo_ids uuid[] default null,
  p_busca text default null,
  p_status_vinculo text default 'ativo',
  p_com_alerta_aberto boolean default null,
  p_inativos_ha_dias int default null,
  p_cursor text default null
) returns table (
  participante_id uuid,
  nome_exibicao text,
  grupo_id uuid,
  status text,
  vinculado_em timestamptz,
  revogado_em timestamptz
)
language plpgsql
stable
security definer
set search_path = casadobud
as $$
declare
  v_membro record;
  v_status text := coalesce(nullif(btrim(p_status_vinculo), ''), 'ativo');
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO';
  end if;

  return query
  select
    v.participante_id,
    v.nome_exibicao,
    v.grupo_id,
    case when v.fim is null then 'ativo' else 'revogado' end as status,
    v.inicio as vinculado_em,
    v.fim as revogado_em
  from casadobud.vinculo_instituicao v
  where casadobud.psicologo_ve(v.participante_id)
    and (p_grupo_ids is null or v.grupo_id = any (p_grupo_ids))
    and (
      v_status = 'todos'
      or (v_status = 'ativo' and v.fim is null)
      or (v_status = 'revogado' and v.fim is not null)
    )
    and (
      p_busca is null
      or btrim(p_busca) = ''
      or v.nome_exibicao ilike '%' || btrim(p_busca) || '%'
    )
    and (
      p_com_alerta_aberto is null
      or p_com_alerta_aberto = false
      or exists (
        select 1 from casadobud.alerta a
        where a.participante_id = v.participante_id
          and a.estado not in ('encerrado', 'falso_positivo')
      )
    )
    and (
      p_inativos_ha_dias is null
      or exists (
        select 1 from casadobud.uso_diario u
        where u.participante_id = v.participante_id
        having max(u.dia) <= (current_date - p_inativos_ha_dias)
      )
    )
  order by v.nome_exibicao, v.participante_id;
end;
$$;

revoke all on function casadobud.listar_participantes(uuid[], text, text, boolean, int, text) from public;
grant execute on function casadobud.listar_participantes(uuid[], text, text, boolean, int, text) to authenticated;

-- ---------------------------------------------------------------------------
-- revogar_vinculo(participante_id): RLS psicólogo do grupo · motivo casadobud
-- ---------------------------------------------------------------------------

create or replace function casadobud.revogar_vinculo(p_participante_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = casadobud, public
as $$
declare
  v_membro record;
  v_vinculo casadobud.vinculo_instituicao%rowtype;
  v_agora timestamptz := now();
  v_apagar timestamptz := now() + interval '30 days';
  v_janelas int := 0;
  v_checkins int := 0;
begin
  select * into v_membro from casadobud.fn_membro_atual();
  if v_membro.membro_id is null or v_membro.papel <> 'psicologo' then
    raise exception 'RBAC_NEGADO';
  end if;

  select * into v_vinculo
  from casadobud.vinculo_instituicao
  where participante_id = p_participante_id
    and fim is null
  for update;

  if not found then
    raise exception 'VINCULO_INEXISTENTE';
  end if;

  if not casadobud.psicologo_ve(p_participante_id)
     or v_vinculo.instituicao_id <> v_membro.instituicao_id
     or not (v_vinculo.grupo_id = any (v_membro.grupos)) then
    raise exception 'RBAC_NEGADO';
  end if;

  update casadobud.vinculo_instituicao
  set
    fim = v_agora,
    motivo_fim = 'casadobud',
    apagar_coleta_em = v_apagar
  where id = v_vinculo.id;

  update casadobud.consentimento
  set revogado_em = coalesce(revogado_em, v_agora)
  where id = v_vinculo.consentimento_id
    and revogado_em is null;

  -- Cancela pedidos pendentes: check-in + janela SMHAT2 (sem rastreio)
  update casadobud.checkin_prescrito
  set estado = 'cancelada'
  where participante_id = p_participante_id
    and estado = 'ativa';
  get diagnostics v_checkins = row_count;

  update casadobud.smhat_janela
  set estado = 'cancelada'
  where participante_id = p_participante_id
    and estado in ('agendada', 'aberta');
  get diagnostics v_janelas = row_count;

  insert into casadobud.evento_outbox (nome, chave_idempotencia, payload)
  values (
    'vinculo.revogado',
    'vinculo.revogado:' || p_participante_id::text || ':' || v_agora::text,
    jsonb_build_object(
      'participante_id', p_participante_id,
      'instituicao_id', v_vinculo.instituicao_id,
      'grupo_id', v_vinculo.grupo_id,
      'motivo_fim', 'casadobud',
      'revogado_em', v_agora,
      'apagar_coleta_em', v_apagar,
      'premium_institucional_encerrado', true,
      'origem', 'casadobud',
      'checkins_cancelados', v_checkins,
      'janelas_canceladas', v_janelas
    )
  );

  perform casadobud.fn_registrar_auditoria(
    'vinculo.revogado',
    'participante',
    p_participante_id,
    jsonb_build_object(
      'motivo_fim', 'casadobud',
      'instituicao_id', v_vinculo.instituicao_id,
      'grupo_id', v_vinculo.grupo_id,
      'apagar_coleta_em', v_apagar
    )
  );

  return jsonb_build_object(
    'ok', true,
    'participante_id', p_participante_id,
    'motivo_fim', 'casadobud',
    'revogado_em', v_agora,
    'apagar_coleta_em', v_apagar,
    'premium_institucional_encerrado', true
  );
end;
$$;

revoke all on function casadobud.revogar_vinculo(uuid) from public;
grant execute on function casadobud.revogar_vinculo(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Job diário: apaga coleta após apagar_coleta_em (teste com relógio adiantado)
-- ---------------------------------------------------------------------------

create or replace function casadobud.fn_apagar_coleta_apos_revogacao(
  p_agora timestamptz default now()
) returns jsonb
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_row record;
  v_pessoas int := 0;
  v_uso int := 0;
  v_ps int := 0;
  v_checkin int := 0;
  v_smhat int := 0;
  v_tmp int;
begin
  for v_row in
    select participante_id, id as vinculo_id
    from casadobud.vinculo_instituicao
    where apagar_coleta_em is not null
      and apagar_coleta_em <= p_agora
      and motivo_fim in ('revogado_pelo_participante', 'casadobud')
  loop
    delete from casadobud.uso_diario where participante_id = v_row.participante_id;
    get diagnostics v_tmp = row_count;
    v_uso := v_uso + v_tmp;

    delete from casadobud.pesquisa_saude_resposta r
    using casadobud.pesquisa_saude p
    where p.id = r.pesquisa_id and p.participante_id = v_row.participante_id;
    delete from casadobud.pesquisa_saude where participante_id = v_row.participante_id;
    get diagnostics v_tmp = row_count;
    v_ps := v_ps + v_tmp;

    delete from casadobud.checkin_resposta_item where participante_id = v_row.participante_id;
    delete from casadobud.checkin_resposta where participante_id = v_row.participante_id;
    get diagnostics v_tmp = row_count;
    v_checkin := v_checkin + v_tmp;

    delete from casadobud.smhat_resposta r
    using casadobud.smhat_janela j
    where j.id = r.janela_id and j.participante_id = v_row.participante_id;
    delete from casadobud.smhat_janela where participante_id = v_row.participante_id;
    get diagnostics v_tmp = row_count;
    v_smhat := v_smhat + v_tmp;

    update casadobud.vinculo_instituicao
    set apagar_coleta_em = null
    where id = v_row.vinculo_id;

    v_pessoas := v_pessoas + 1;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'agora', p_agora,
    'pessoas', v_pessoas,
    'uso_diario', v_uso,
    'pesquisa_saude', v_ps,
    'checkin_resposta', v_checkin,
    'smhat_janela', v_smhat
  );
end;
$$;

revoke all on function casadobud.fn_apagar_coleta_apos_revogacao(timestamptz) from public;
grant execute on function casadobud.fn_apagar_coleta_apos_revogacao(timestamptz) to service_role;
