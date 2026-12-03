-- Seed [CLUBE] Clube Demo · só desenvolvimento · idempotente
-- Card: Modelo de dados, RLS e seeds
-- UI mocks em src/features/alerts/alerts.mocks.ts cobrem 23 atletas + fila até este SQL
-- ser completado (SMHAT2 / check-in / rastreio / Passo 3 / 90 dias).
-- TODO(Bruno): completar volumes do aceite (23 atletas, janelas, alertas, item 9, check-ins).

begin;

insert into casadobud.instituicao (id, nome, tipo, modulos, termo_versao, clausula_pesquisa_ok, estado, contrato_inicio, contrato_fim)
values (
  '10000000-0000-0000-0000-000000000010',
  'Clube Demo',
  'clube',
  '{uso,risco,mensagem,smhat2,checkin,rastreios}',
  'termo-clube-v1',
  true,
  'ativa',
  current_date - 120,
  current_date + 245
)
on conflict (id) do nothing;

insert into casadobud.grupo (id, instituicao_id, nome) values
  ('20000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000010', 'Sub-17'),
  ('20000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000010', 'Sub-20')
on conflict do nothing;

insert into casadobud.membro (id, user_id, instituicao_id, papel, nome, email, crp, responsavel)
values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-000000000010', 'psicologo', 'Pedro Clube', 'pedro.clube@demo.falecombud.com.br', 'SP/06-000010', true),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e1', '10000000-0000-0000-0000-000000000010', 'gestao', 'Comissão Demo', 'comissao@demo.falecombud.com.br', null, false)
on conflict (user_id, instituicao_id) do nothing;

insert into casadobud.membro_grupo (membro_id, grupo_id) values
  ('00000000-0000-0000-0000-0000000000d1', '20000000-0000-0000-0000-000000000011'),
  ('00000000-0000-0000-0000-0000000000d1', '20000000-0000-0000-0000-000000000012')
on conflict do nothing;

insert into casadobud.plano_emergencia (
  instituicao_id, contato_primario_id, contato_secundario_nome, contato_secundario_papel,
  contato_secundario_telefone, contato_secundario_email, orientacao_texto
) values (
  '10000000-0000-0000-0000-000000000010',
  '00000000-0000-0000-0000-0000000000d1',
  'Médico do clube',
  'Departamento médico',
  '+5511911111111',
  'medico@demo.falecombud.com.br',
  'Acionar protocolo do departamento médico e registrar a intervenção na casadobud.'
)
on conflict (instituicao_id) do nothing;

insert into casadobud.link_convite (id, membro_id, instituicao_id, grupo_id, slug) values
  ('30000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000011', 'pedro-clube-sub17'),
  ('30000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000012', 'pedro-clube-sub20')
on conflict (slug) do nothing;

-- Instituição sem vínculo (estados vazios)
insert into casadobud.instituicao (id, nome, tipo, modulos, termo_versao, clausula_pesquisa_ok, estado, contrato_inicio)
values (
  '10000000-0000-0000-0000-000000000020',
  'Escola Sem Vínculo',
  'escola',
  '{uso,risco,mensagem,pesquisa_saude}',
  'termo-inst-v1',
  true,
  'implantacao',
  current_date - 10
)
on conflict (id) do nothing;

insert into casadobud.grupo (id, instituicao_id, nome) values
  ('20000000-0000-0000-0000-000000000021', '10000000-0000-0000-0000-000000000020', 'Turma A')
on conflict do nothing;

insert into casadobud.membro (id, user_id, instituicao_id, papel, nome, email, crp, responsavel)
values (
  '00000000-0000-0000-0000-0000000000f1',
  '00000000-0000-0000-0000-0000000000f1',
  '10000000-0000-0000-0000-000000000020',
  'psicologo',
  'Sofia Escola',
  'sofia.escola@demo.falecombud.com.br',
  'SP/06-000020',
  true
)
on conflict (user_id, instituicao_id) do nothing;

insert into casadobud.membro_grupo (membro_id, grupo_id) values
  ('00000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-000000000021')
on conflict do nothing;

insert into casadobud.link_convite (id, membro_id, instituicao_id, grupo_id, slug) values
  ('30000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-000000000020', '20000000-0000-0000-0000-000000000021', 'sofia-escola-turma-a')
on conflict (slug) do nothing;

commit;
