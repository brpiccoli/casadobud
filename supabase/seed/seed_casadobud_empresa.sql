-- Seed [INSTITUIÇÃO] Empresa Demo · só desenvolvimento · idempotente
-- Card: Modelo de dados, RLS e seeds · Contrato §8 (nomes harmonizados)
-- Sem rastreio / evento-gatilho (removidos 03/12). Volumes 42+ ciclos: TODO Bruno / simulador.

begin;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-0000000000a1',
    'authenticated', 'authenticated',
    'marina.aurora@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Marina Aurora"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-0000000000b1',
    'authenticated', 'authenticated',
    'gestao@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Gestão Demo"}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-0000000000c1',
    'authenticated', 'authenticated',
    'admin@demo.falecombud.com.br',
    crypt('demo-seed', gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{"nome":"Admin Demo"}',
    now(), now(), '', '', '', ''
  )
on conflict (id) do nothing;

insert into casadobud.instituicao (id, nome, tipo, modulos, termo_versao, clausula_pesquisa_ok, estado, contrato_inicio)
values (
  '10000000-0000-0000-0000-000000000001',
  'Empresa Demo',
  'empresa',
  '{uso,risco,mensagem,pesquisa_saude}',
  'termo-inst-v1',
  true,
  'ativa',
  current_date - 100
)
on conflict (id) do nothing;

insert into casadobud.grupo (id, instituicao_id, nome) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Comercial'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Operações'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'Jurídico')
on conflict do nothing;

-- Membros: psicóloga + gestão + admin (auth.users criados à parte / simulador)
insert into casadobud.membro (id, user_id, instituicao_id, papel, nome, email, crp, responsavel)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', 'psicologo', 'Marina Aurora', 'marina.aurora@demo.falecombud.com.br', 'SP/06-000001', true),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-000000000001', 'gestao', 'Gestão Demo', 'gestao@demo.falecombud.com.br', null, false),
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-000000000001', 'admin_instituicao', 'Admin Demo', 'admin@demo.falecombud.com.br', null, false)
on conflict (user_id, instituicao_id) do nothing;

insert into casadobud.membro_grupo (membro_id, grupo_id) values
  ('00000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-000000000003')
on conflict do nothing;

insert into casadobud.plano_emergencia (
  instituicao_id, contato_primario_id, contato_secundario_nome, contato_secundario_papel,
  contato_secundario_telefone, contato_secundario_email, orientacao_texto
) values (
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-0000000000a1',
  'Carlos Demo',
  'Coordenação de saúde',
  '+5511900000000',
  'saude@demo.falecombud.com.br',
  'Ligar para a pessoa hoje; se não atender, acionar o contato de emergência do cadastro.'
)
on conflict (instituicao_id) do nothing;

insert into casadobud.link_convite (id, membro_id, instituicao_id, grupo_id, slug) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'marina-aurora-comercial'),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'marina-aurora-operacoes')
on conflict (slug) do nothing;

insert into casadobud.membro_preferencia (membro_id, tema)
values ('00000000-0000-0000-0000-0000000000a1', 'escuro')
on conflict (membro_id) do nothing;

-- Vínculos 42 + Jurídico 3: requer auth.users seed (scripts/simular_app.ts / supabase seed)
-- TODO(Bruno): popular auth.users + consentimento + vinculo_instituicao + uso_diario + pesquisa_saude + alertas
--             conforme Contrato §8 (números do card: 42 participantes, 3 ciclos, 3 vermelhos, k<5 Jurídico).

commit;
