-- Corrige recursão infinita em casadobud.membro (policy membro_colegas_le
-- consultava a própria tabela sob RLS → erro 42P17 → login bloqueado).
-- Helper SECURITY DEFINER bypassa RLS só para resolver a instituição do usuário.

create or replace function casadobud.fn_instituicao_ids_do_usuario()
returns setof uuid
language sql
stable
security definer
set search_path = casadobud
as $$
  select instituicao_id
  from membro
  where user_id = auth.uid() and ativo;
$$;

revoke all on function casadobud.fn_instituicao_ids_do_usuario() from public;
grant execute on function casadobud.fn_instituicao_ids_do_usuario() to authenticated;

drop policy if exists membro_colegas_le on casadobud.membro;
create policy membro_colegas_le on casadobud.membro for select using (
  instituicao_id in (select casadobud.fn_instituicao_ids_do_usuario())
);

drop policy if exists instituicao_membro_le on casadobud.instituicao;
create policy instituicao_membro_le on casadobud.instituicao for select using (
  id in (select casadobud.fn_instituicao_ids_do_usuario())
);

drop policy if exists grupo_membro_le on casadobud.grupo;
create policy grupo_membro_le on casadobud.grupo for select using (
  instituicao_id in (select casadobud.fn_instituicao_ids_do_usuario())
);
