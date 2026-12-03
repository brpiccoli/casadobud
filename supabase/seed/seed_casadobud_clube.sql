-- Seed [CLUBE] Clube Demo · só desenvolvimento · idempotente
-- Card: Modelo de dados, RLS e seeds
-- Gaps 03/12: checkin_modelo (3 itens → 2 atletas) + 2 intervenções; sem rastreio/evento-gatilho.
-- UI mocks em src/features/* cobrem o restante do volume (23 atletas / 90 dias) até o seed completo.

begin;

-- Auth users mínimos (FK de membro / vinculo). Só branch local / seed.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-0000000000d1',
    'authenticated', 'authenticated',
    'pedro.clube@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Pedro Clube"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-0000000000e1',
    'authenticated', 'authenticated',
    'comissao@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Comissão Demo"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-0000000000f1',
    'authenticated', 'authenticated',
    'sofia.escola@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Sofia Escola"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '40000000-0000-0000-0000-000000000011',
    'authenticated', 'authenticated',
    'rafael.sub17@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Rafael Sub-17"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '40000000-0000-0000-0000-000000000012',
    'authenticated', 'authenticated',
    'lucas.sub17@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Lucas Sub-17"}',
    now(), now(), '', '', '', ''
  )
on conflict (id) do nothing;

insert into casadobud.instituicao (id, nome, tipo, modulos, termo_versao, clausula_pesquisa_ok, estado, contrato_inicio, contrato_fim)
values (
  '10000000-0000-0000-0000-000000000010',
  'Clube Demo',
  'clube',
  '{uso,risco,mensagem,smhat2,checkin}',
  'termo-clube-v1',
  true,
  'ativa',
  current_date - 120,
  current_date + 245
)
on conflict (id) do nothing;

update casadobud.instituicao
set modulos = array_remove(modulos, 'rastreios')
where id = '10000000-0000-0000-0000-000000000010'
  and 'rastreios' = any (modulos);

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

-- 2 atletas Sub-17 (mínimo para checkin_modelo + intervenções 03/12)
insert into casadobud.consentimento (id, participante_id, link_convite_id, instituicao_id, tipo, versao)
values
  ('41000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000010', 'termo_vinculo', 'termo-clube-v1'),
  ('41000000-0000-0000-0000-000000000012', '40000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000010', 'termo_vinculo', 'termo-clube-v1')
on conflict (id) do nothing;

insert into casadobud.vinculo_instituicao (
  id, participante_id, instituicao_id, grupo_id, link_convite_id, consentimento_id, origem, nome_exibicao, inicio
) values
  (
    '42000000-0000-0000-0000-000000000011',
    '40000000-0000-0000-0000-000000000011',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000011',
    '30000000-0000-0000-0000-000000000011',
    '41000000-0000-0000-0000-000000000011',
    'link', 'Rafael Sub-17', now() - interval '95 days'
  ),
  (
    '42000000-0000-0000-0000-000000000012',
    '40000000-0000-0000-0000-000000000012',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000011',
    '30000000-0000-0000-0000-000000000011',
    '41000000-0000-0000-0000-000000000012',
    'link', 'Lucas Sub-17', now() - interval '95 days'
  )
on conflict (id) do nothing;

-- checkin_modelo 3 itens · prescrito a 2 atletas
insert into casadobud.checkin_modelo (id, instituicao_id, nome, itens, criado_por)
values (
  '50000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000010',
  'Pós-lesão rápido',
  '[
    {"id":"dor","rotulo":"Dor","escala":7},
    {"id":"sono","rotulo":"Sono","escala":7},
    {"id":"confianca","rotulo":"Confiança","escala":7}
  ]'::jsonb,
  '00000000-0000-0000-0000-0000000000d1'
)
on conflict (id) do nothing;

insert into casadobud.checkin_prescrito (
  id, lote_id, participante_id, psicologo_id, cadencia, duracao_semanas,
  contexto, lembrete, modelo_id, inicio, inicio_hora, horario_lembrete, estado
) values
  (
    '51000000-0000-0000-0000-000000000011',
    '52000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000011',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'pos_lesao',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    current_date - 7, '09:00', '09:00', 'ativa'
  ),
  (
    '51000000-0000-0000-0000-000000000012',
    '52000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000012',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'pos_lesao',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    current_date - 7, '09:00', '09:00', 'ativa'
  )
on conflict (id) do nothing;

-- Alerta vermelho (Rafael) · fechado pela 1ª intervenção
insert into casadobud.alerta (
  id, instituicao_id, grupo_id, participante_id, nivel, origem, categoria,
  estado, detectado_em, dedupe_chave
) values (
  '60000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000010',
  '20000000-0000-0000-0000-000000000011',
  '40000000-0000-0000-0000-000000000011',
  'vermelho', 'chat', 'risco',
  'encerrado', now() - interval '2 days', 'seed-clube-rafael-vermelho'
)
on conflict (id) do nothing;

-- 2 intervenções: 1 fechou alerta · 1 sem alerta (com Passo 3)
insert into casadobud.intervencao (
  id, participante_id, membro_id, alerta_id, tipo, quando, nota, desfecho,
  passo3_eixos, passo3_desfecho, criado_em
) values
  (
    '70000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000011',
    '00000000-0000-0000-0000-0000000000d1',
    '60000000-0000-0000-0000-000000000001',
    'presencial',
    now() - interval '1 day',
    'Conversa no vestiário, seguro com plano',
    'seguro_com_plano',
    null, null,
    now() - interval '1 day'
  ),
  (
    '70000000-0000-0000-0000-000000000002',
    '40000000-0000-0000-0000-000000000011',
    '00000000-0000-0000-0000-0000000000d1',
    null,
    'telefone',
    now() - interval '20 days',
    '',
    'sem_risco_atual',
    '{
      "severidade":"moderada",
      "complexidade":"baixa",
      "incerteza":"media",
      "naoResposta":"sem_tratamento_previo"
    }'::jsonb,
    'tratar_aqui',
    now() - interval '20 days'
  )
on conflict (id) do nothing;

insert into casadobud.dashboard (id, membro_id, filtro_grupos)
values (
  '80000000-0000-0000-0000-0000000000d1',
  '00000000-0000-0000-0000-0000000000d1',
  array['20000000-0000-0000-0000-000000000011']::uuid[]
)
on conflict (membro_id) do nothing;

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
