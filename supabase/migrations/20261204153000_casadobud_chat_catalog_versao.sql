-- casadobud · chat 2.1 · grava CATALOG_VERSAO no turno (junto com PROMPT_VERSAO)

alter table casadobud.chat_turno
  add column if not exists catalog_versao text,
  add column if not exists origem text not null default 'chat'
    check (origem in ('chat', 'builder'));

drop function if exists casadobud.fn_chat_registrar_turno(uuid, text, text, text, text, text);

create or replace function casadobud.fn_chat_registrar_turno(
  p_conversa_id uuid,
  p_cliente_turno_id text,
  p_mensagem text,
  p_modo text,
  p_prompt_versao text,
  p_modelo text,
  p_catalog_versao text default null,
  p_origem text default 'chat'
) returns uuid
language plpgsql
security definer
set search_path = casadobud
as $$
declare
  v_membro uuid;
  v_conversa uuid;
  v_turno uuid;
  v_origem text := case when p_origem = 'builder' then 'builder' else 'chat' end;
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
    insert into chat_turno (
      conversa_id, cliente_turno_id, modo, prompt_versao, catalog_versao, modelo, origem
    )
    values (
      v_conversa,
      p_cliente_turno_id,
      coalesce(p_modo, 'texto'),
      p_prompt_versao,
      p_catalog_versao,
      p_modelo,
      v_origem
    )
    returning id into v_turno;

    insert into chat_mensagem (conversa_id, turno_id, papel, conteudo)
    values (v_conversa, v_turno, 'user', p_mensagem);
  end if;

  update chat_conversa set atualizada_em = now() where id = v_conversa;
  return v_turno;
end;
$$;

revoke all on function casadobud.fn_chat_registrar_turno(
  uuid, text, text, text, text, text, text, text
) from public;
grant execute on function casadobud.fn_chat_registrar_turno(
  uuid, text, text, text, text, text, text, text
) to authenticated;
