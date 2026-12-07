-- Seed [INSTITUIÇÃO] Empresa Demo · só desenvolvimento · idempotente
-- Card: Modelo de dados, RLS e seeds · Contrato §8
-- 42 participantes (Comercial 22 + Operações 20) + Jurídico 3 (k < 5)
-- Sem rastreio / evento-gatilho (removidos 03/12).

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
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'marina-aurora-operacoes'),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 'marina-aurora-juridico')
on conflict (slug) do nothing;

insert into casadobud.membro_preferencia (membro_id, tema)
values ('00000000-0000-0000-0000-0000000000a1', 'escuro')
on conflict (membro_id) do nothing;

insert into casadobud.dashboard (id, membro_id, filtro_grupos)
values (
  '80000000-0000-0000-0000-0000000000a1',
  '00000000-0000-0000-0000-0000000000a1',
  '{}'::uuid[]
)
on conflict (membro_id) do nothing;

-- 45 participantes: 1–22 Comercial · 23–42 Operações · 43–45 Jurídico
do $$
declare
  i int;
  v_uid uuid;
  v_grupo uuid;
  v_link uuid;
  v_cons uuid;
  v_vinc uuid;
  v_nome text;
  v_phq2 int;
  v_gad2 int;
  v_dia date;
  v_ciclo int;
  v_skip_ciclo3 boolean;
begin
  for i in 1..45 loop
    v_uid := ('40000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'e')::uuid;
    v_cons := ('41000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'e')::uuid;
    v_vinc := ('42000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'e')::uuid;
    v_nome := 'Participante Emp ' || lpad(i::text, 2, '0');

    if i <= 22 then
      v_grupo := '20000000-0000-0000-0000-000000000001';
      v_link := '30000000-0000-0000-0000-000000000001';
    elsif i <= 42 then
      v_grupo := '20000000-0000-0000-0000-000000000002';
      v_link := '30000000-0000-0000-0000-000000000002';
    else
      v_grupo := '20000000-0000-0000-0000-000000000003';
      v_link := '30000000-0000-0000-0000-000000000003';
    end if;

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_uid,
      'authenticated', 'authenticated',
      'emp' || lpad(i::text, 3, '0') || '@demo.falecombud.com.br',
      crypt('demo-seed', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}',
      jsonb_build_object('nome', v_nome),
      now(), now(), '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into casadobud.consentimento (id, participante_id, link_convite_id, instituicao_id, tipo, versao)
    values (
      v_cons, v_uid, v_link, '10000000-0000-0000-0000-000000000001',
      'termo_vinculo', 'termo-inst-v1'
    )
    on conflict (id) do nothing;

    insert into casadobud.vinculo_instituicao (
      id, participante_id, instituicao_id, grupo_id, link_convite_id, consentimento_id,
      origem, nome_exibicao, inicio
    ) values (
      v_vinc, v_uid, '10000000-0000-0000-0000-000000000001', v_grupo, v_link, v_cons,
      'link', v_nome, now() - interval '95 days'
    )
    on conflict (id) do nothing;

    -- 90 dias de uso (amostra a cada 3 dias para volume controlado)
    for v_dia in
      select d::date
      from generate_series(current_date - 90, current_date - 1, interval '3 days') d
    loop
      insert into casadobud.uso_diario (
        participante_id, grupo_id, instituicao_id, dia,
        conversas_texto, mensagens_pessoa, atividades_concluidas, abriu_app
      ) values (
        v_uid, v_grupo, '10000000-0000-0000-0000-000000000001', v_dia,
        1 + (i % 3), 4 + (i % 7), (i % 2), true
      )
      on conflict do nothing;
    end loop;

    -- 3 ciclos pesquisa (−88, −58, −28); 4 pessoas sem o 3º (cinza 45d)
    v_skip_ciclo3 := i in (5, 12, 28, 35);
    for v_ciclo in 1..3 loop
      if v_ciclo = 3 and v_skip_ciclo3 then
        continue;
      end if;

      -- ≥6 com PHQ-2≥3 ou GAD-2≥3 no último ciclo (âmbar)
      if v_ciclo = 3 and i in (1, 2, 3, 4, 6, 7, 23, 24) then
        v_phq2 := least(6, 3 + (i % 3));
        v_gad2 := least(6, 2 + (i % 3));
      else
        v_phq2 := i % 3;
        v_gad2 := (i + 1) % 3;
      end if;

      insert into casadobud.pesquisa_saude (
        id, participante_id, instituicao_id, grupo_id,
        ciclo, concluida_em, instrumento_versao, phq2, gad2, calculo_versao
      ) values (
        ('43000000-0000-0000-0000-' || v_ciclo::text || lpad(i::text, 11, '0'))::uuid,
        v_uid,
        '10000000-0000-0000-0000-000000000001',
        v_grupo,
        v_ciclo,
        ((current_date - (118 - v_ciclo * 30) + 2)::timestamp + time '10:00'),
        'saude-app-v1',
        v_phq2,
        v_gad2,
        'saude-2026.12'
      )
      on conflict (id) do nothing;
    end loop;
  end loop;

  -- 3 vermelhos de chat: encerrado+contato · escalado · falso positivo
  insert into casadobud.alerta (
    id, instituicao_id, grupo_id, participante_id, nivel, origem, origem_tipo,
    categoria, estado, detectado_em, ultima_deteccao_em, dedupe_chave, motivo
  ) values
  (
    '60000000-0000-0000-0000-00000000e001',
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000001e',
    'vermelho', 'risco_chat', 'risco_chat', 'risco',
    'encerrado', now() - interval '10 days', now() - interval '10 days',
    '40000000-0000-0000-0000-00000000001e:vermelho:risco_chat',
    '{"resumo":"Sinal de risco na conversa com o Bud"}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-00000000e002',
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000002e',
    'vermelho', 'risco_chat', 'risco_chat', 'risco',
    'escalado', now() - interval '2 days', now() - interval '2 days',
    '40000000-0000-0000-0000-00000000002e:vermelho:risco_chat',
    '{"resumo":"Sinal de risco na conversa com o Bud"}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-00000000e003',
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000002',
    '40000000-0000-0000-0000-00000000023e',
    'vermelho', 'risco_chat', 'risco_chat', 'risco',
    'falso_positivo', now() - interval '20 days', now() - interval '20 days',
    '40000000-0000-0000-0000-00000000023e:vermelho:risco_chat',
    '{"resumo":"Sinal de risco na conversa com o Bud"}'::jsonb
  )
  on conflict (id) do nothing;

  insert into casadobud.alerta_evento (alerta_id, tipo, ator_tipo, ator_id, payload, origem_tipo, origem_id)
  select * from (values
    ('60000000-0000-0000-0000-00000000e001'::uuid, 'criado', 'sistema', null::uuid, '{}'::jsonb, 'risco_chat', '60000000-0000-0000-0000-00000000e001'::uuid),
    ('60000000-0000-0000-0000-00000000e001'::uuid, 'contato_registrado', 'membro', '00000000-0000-0000-0000-0000000000a1'::uuid, '{}'::jsonb, null::text, null::uuid),
    ('60000000-0000-0000-0000-00000000e002'::uuid, 'criado', 'sistema', null::uuid, '{}'::jsonb, 'risco_chat', '60000000-0000-0000-0000-00000000e002'::uuid),
    ('60000000-0000-0000-0000-00000000e002'::uuid, 'escalado', 'sistema', null::uuid, '{}'::jsonb, null::text, null::uuid),
    ('60000000-0000-0000-0000-00000000e003'::uuid, 'criado', 'sistema', null::uuid, '{}'::jsonb, 'risco_chat', '60000000-0000-0000-0000-00000000e003'::uuid),
    ('60000000-0000-0000-0000-00000000e003'::uuid, 'falso_positivo', 'membro', '00000000-0000-0000-0000-0000000000a1'::uuid, '{}'::jsonb, null::text, null::uuid)
  ) as v(alerta_id, tipo, ator_tipo, ator_id, payload, origem_tipo, origem_id)
  where not exists (
    select 1 from casadobud.alerta_evento e
    where e.alerta_id = v.alerta_id and e.tipo = v.tipo
  );

  insert into casadobud.intervencao (
    id, participante_id, membro_id, alerta_id, fechou_alerta_id,
    tipo, quando, nota, desfecho, criado_em
  ) values (
    '70000000-0000-0000-0000-00000000e001',
    '40000000-0000-0000-0000-00000000001e',
    '00000000-0000-0000-0000-0000000000a1',
    '60000000-0000-0000-0000-00000000e001',
    '60000000-0000-0000-0000-00000000e001',
    'telefone',
    now() - interval '9 days',
    'Contato feito; pessoa segura com plano',
    'seguro_com_plano',
    now() - interval '9 days'
  )
  on conflict (id) do nothing;

  -- Âmbar aberto (saude_corte) + cinza (saude_vencida) para os 4 níveis da trilha
  insert into casadobud.alerta (
    id, instituicao_id, grupo_id, participante_id, nivel, origem, origem_tipo,
    categoria, estado, detectado_em, ultima_deteccao_em, dedupe_chave, motivo
  ) values
  (
    '60000000-0000-0000-0000-00000000e010',
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000001e',
    'ambar', 'saude_corte', 'saude_corte', 'saude',
    'aberto', now() - interval '1 day', now() - interval '1 day',
    '40000000-0000-0000-0000-00000000001e:ambar:saude_corte',
    '{"phq2":4,"corte":3}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-00000000e011',
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000005e',
    'cinza', 'saude_vencida', 'saude_vencida', 'saude',
    'aberto', now() - interval '1 day', now() - interval '1 day',
    '40000000-0000-0000-0000-00000000005e:cinza:saude_vencida',
    '{"dias_sem_pesquisa":50}'::jsonb
  )
  on conflict (id) do nothing;
end $$;

commit;
