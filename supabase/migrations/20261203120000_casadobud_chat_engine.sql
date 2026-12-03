-- casadobud · motor do chat (edge function casadobud-chat) · lote 03/12
-- Pré-requisito: 20261130120000_casadobud_schema.sql
-- Tudo roda com o JWT do psicólogo: o membro vem de auth.uid(), nunca do corpo da requisição.

alter table casadobud.chat_turno
  add column if not exists modo text not null default 'texto' check (modo in ('texto', 'ditado')),
  add column if not exists prompt_versao text,
  add column if not exists modelo text,
  add column if not exists rodadas smallint not null default 0,
  add column if not exists tokens_in integer,
  add column if not exists tokens_out integer,
  add column if not exists custo_usd numeric(10, 6),
  add column if not exists latencia_primeiro_token_ms integer,
  add column if not exists concluido_em timestamptz;

alter table casadobud.tool_call_auditoria
  add column if not exists turno_id uuid references casadobud.chat_turno(id),
  add column if not exists call_id text,
  add column if not exists codigo_resultado text,
  add column if not exists instituicao_id uuid,
  add column if not exists trilha text;

create unique index if not exists tool_call_auditoria_call_id_unico
  on casadobud.tool_call_auditoria (call_id) where call_id is not null;

create or replace function casadobud.fn_chat_contexto()
returns table (
  membro_id uuid,
  papel text,
  instituicao_id uuid,
  tipo casadobud.tipo_instituicao,
  trilha text,
  grupos uuid[],
  membro_nome text,
  instituicao_nome text,
  vocabulario jsonb
)
language sql
stable
security definer
set search_path = casadobud
as $$
  select
    m.id,
    m.papel,
    m.instituicao_id,
    i.tipo,
    i.trilha,
    coalesce(array_agg(distinct mg.grupo_id) filter (where mg.grupo_id is not null), '{}'),
    m.nome,
    i.nome,
    coalesce(
      (select jsonb_object_agg(v.chave, v.singular) from vocabulario v where v.tipo_instituicao = i.tipo),
      '{}'::jsonb
    )
  from membro m
  join instituicao i on i.id = m.instituicao_id
  left join membro_grupo mg on mg.membro_id = m.id
  where m.user_id = auth.uid() and m.ativo
  group by m.id, m.papel, m.instituicao_id, i.tipo, i.trilha, m.nome, i.nome
  limit 1;
$$;

create or replace function casadobud.fn_chat_registrar_turno(
  p_conversa_id uuid,
  p_cliente_turno_id text,
  p_mensagem text,
  p_modo text,
  p_prompt_versao text,
  p_modelo text
) returns uuid
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_membro uuid;
  v_conversa uuid;
  v_turno uuid;
begin
  select m.id into v_membro from membro m where m.user_id = auth.uid() and m.ativo limit 1;
  if v_membro is null then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  v_conversa := coalesce(p_conversa_id, gen_random_uuid());
  insert into chat_conversa (id, membro_id, titulo)
  values (v_conversa, v_membro, left(p_mensagem, 80))
  on conflict (id) do nothing;

  if not exists (select 1 from chat_conversa c where c.id = v_conversa and c.membro_id = v_membro) then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  select t.id into v_turno
  from chat_turno t
  where t.conversa_id = v_conversa and t.cliente_turno_id = p_cliente_turno_id;

  if v_turno is null then
    insert into chat_turno (conversa_id, cliente_turno_id, modo, prompt_versao, modelo)
    values (v_conversa, p_cliente_turno_id, coalesce(p_modo, 'texto'), p_prompt_versao, p_modelo)
    returning id into v_turno;

    insert into chat_mensagem (conversa_id, turno_id, papel, conteudo)
    values (v_conversa, v_turno, 'user', p_mensagem);
  end if;

  update chat_conversa set atualizada_em = now() where id = v_conversa;
  return v_turno;
end;
$$;

create or replace function casadobud.fn_chat_registrar_mensagem(
  p_turno_id uuid,
  p_papel text,
  p_conteudo text
) returns void
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_conversa uuid;
begin
  select t.conversa_id into v_conversa
  from chat_turno t
  join chat_conversa c on c.id = t.conversa_id
  join membro m on m.id = c.membro_id
  where t.id = p_turno_id and m.user_id = auth.uid() and m.ativo;

  if v_conversa is null then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  insert into chat_mensagem (conversa_id, turno_id, papel, conteudo)
  values (v_conversa, p_turno_id, p_papel, p_conteudo);
end;
$$;

create or replace function casadobud.fn_chat_fechar_turno(
  p_turno_id uuid,
  p_estado text,
  p_rodadas integer,
  p_tokens_in integer,
  p_tokens_out integer,
  p_custo_usd numeric,
  p_latencia_primeiro_token_ms integer
) returns void
language plpgsql
security definer
set search_path = casadobud
as $$
begin
  update chat_turno t
  set estado = p_estado,
      rodadas = greatest(t.rodadas, p_rodadas),
      tokens_in = coalesce(t.tokens_in, 0) + coalesce(p_tokens_in, 0),
      tokens_out = coalesce(t.tokens_out, 0) + coalesce(p_tokens_out, 0),
      custo_usd = coalesce(t.custo_usd, 0) + coalesce(p_custo_usd, 0),
      latencia_primeiro_token_ms = coalesce(t.latencia_primeiro_token_ms, p_latencia_primeiro_token_ms),
      concluido_em = now()
  where t.id = p_turno_id
    and exists (
      select 1
      from chat_conversa c
      join membro m on m.id = c.membro_id
      where c.id = t.conversa_id and m.user_id = auth.uid() and m.ativo
    );
end;
$$;

create or replace function casadobud.fn_chat_registrar_tool_call(
  p_turno_id uuid,
  p_call_id text,
  p_tool text,
  p_args jsonb,
  p_resultado jsonb,
  p_codigo text
) returns void
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_membro uuid;
  v_instituicao uuid;
  v_trilha text;
begin
  select m.id, m.instituicao_id, i.trilha
    into v_membro, v_instituicao, v_trilha
  from chat_turno t
  join chat_conversa c on c.id = t.conversa_id
  join membro m on m.id = c.membro_id
  join instituicao i on i.id = m.instituicao_id
  where t.id = p_turno_id and m.user_id = auth.uid() and m.ativo;

  if v_membro is null then
    raise exception 'RBAC_NEGADO' using errcode = '42501';
  end if;

  insert into tool_call_auditoria
    (membro_id, tool, args, resultado, turno_id, call_id, codigo_resultado, instituicao_id, trilha)
  values
    (v_membro, p_tool, coalesce(p_args, '{}'::jsonb), p_resultado, p_turno_id, p_call_id, p_codigo, v_instituicao, v_trilha)
  on conflict (call_id) where call_id is not null do nothing;
end;
$$;

revoke all on function casadobud.fn_chat_contexto() from public;
revoke all on function casadobud.fn_chat_registrar_turno(uuid, text, text, text, text, text) from public;
revoke all on function casadobud.fn_chat_registrar_mensagem(uuid, text, text) from public;
revoke all on function casadobud.fn_chat_fechar_turno(uuid, text, integer, integer, integer, numeric, integer) from public;
revoke all on function casadobud.fn_chat_registrar_tool_call(uuid, text, text, jsonb, jsonb, text) from public;

grant execute on function casadobud.fn_chat_contexto() to authenticated;
grant execute on function casadobud.fn_chat_registrar_turno(uuid, text, text, text, text, text) to authenticated;
grant execute on function casadobud.fn_chat_registrar_mensagem(uuid, text, text) to authenticated;
grant execute on function casadobud.fn_chat_fechar_turno(uuid, text, integer, integer, integer, numeric, integer) to authenticated;
grant execute on function casadobud.fn_chat_registrar_tool_call(uuid, text, text, jsonb, jsonb, text) to authenticated;

-- Anexos do chat (Foto ou imagem e Arquivo): Storage do membro, imagem e PDF até 10 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'casadobud-anexos',
  'casadobud-anexos',
  false,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists casadobud_anexos_dono_insert on storage.objects;
create policy casadobud_anexos_dono_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'casadobud-anexos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists casadobud_anexos_dono_select on storage.objects;
create policy casadobud_anexos_dono_select on storage.objects for select to authenticated
  using (
    bucket_id = 'casadobud-anexos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
