-- Seed [CLUBE] Clube Demo · só desenvolvimento · idempotente
-- Card: Modelo de dados, RLS e seeds
-- 23 atletas (Sub-17=12, Sub-20=11) · SMHAT escores · checkin_modelo · intervenções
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

insert into casadobud.dashboard (id, membro_id, filtro_grupos)
values (
  '80000000-0000-0000-0000-0000000000d1',
  '00000000-0000-0000-0000-0000000000d1',
  array['20000000-0000-0000-0000-000000000011']::uuid[]
)
on conflict (membro_id) do nothing;

-- checkin_modelo 3 itens · prescrito a 2 atletas (Rafael/Lucas = 011/012)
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

-- 23 atletas + SMHAT + check-in + alertas
do $$
declare
  i int;
  v_uid uuid;
  v_grupo uuid;
  v_link uuid;
  v_cons uuid;
  v_vinc uuid;
  v_nome text;
  v_janela_pre uuid;
  v_janela_meio uuid;
  v_lote_pre uuid := '52000000-0000-0000-0000-00000000a001';
  v_lote_meio uuid := '52000000-0000-0000-0000-00000000a002';
  v_inst text;
  v_corte int;
  v_escore int;
  v_flag boolean;
  v_banda text;
  v_dia date;
  v_z numeric;
  v_consec int;
  v_offset int;
begin
  for i in 1..23 loop
    v_uid := ('40000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'c')::uuid;
    v_cons := ('41000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'c')::uuid;
    v_vinc := ('42000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'c')::uuid;
    v_janela_pre := ('44000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid;
    v_janela_meio := ('44000000-0000-0000-0002-' || lpad(i::text, 12, '0'))::uuid;

    if i <= 12 then
      v_grupo := '20000000-0000-0000-0000-000000000011';
      v_link := '30000000-0000-0000-0000-000000000011';
      v_nome := case i
        when 11 then 'Rafael Sub-17'
        when 12 then 'Lucas Sub-17'
        else 'Atleta Sub-17 ' || lpad(i::text, 2, '0')
      end;
    else
      v_grupo := '20000000-0000-0000-0000-000000000012';
      v_link := '30000000-0000-0000-0000-000000000012';
      v_nome := 'Atleta Sub-20 ' || lpad((i - 12)::text, 2, '0');
    end if;

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_uid, 'authenticated', 'authenticated',
      'clube' || lpad(i::text, 3, '0') || '@demo.falecombud.com.br',
      crypt('demo-seed', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}',
      jsonb_build_object('nome', v_nome),
      now(), now(), '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into casadobud.consentimento (id, participante_id, link_convite_id, instituicao_id, tipo, versao)
    values (v_cons, v_uid, v_link, '10000000-0000-0000-0000-000000000010', 'termo_vinculo', 'termo-clube-v1')
    on conflict (id) do nothing;

    insert into casadobud.vinculo_instituicao (
      id, participante_id, instituicao_id, grupo_id, link_convite_id, consentimento_id,
      origem, nome_exibicao, inicio
    ) values (
      v_vinc, v_uid, '10000000-0000-0000-0000-000000000010', v_grupo, v_link, v_cons,
      'link', v_nome, now() - interval '95 days'
    )
    on conflict (id) do nothing;

    -- uso diário amostrado
    for v_dia in
      select d::date from generate_series(current_date - 90, current_date - 1, interval '4 days') d
    loop
      insert into casadobud.uso_diario (
        participante_id, grupo_id, instituicao_id, dia,
        conversas_texto, mensagens_pessoa, atividades_concluidas, abriu_app
      ) values (
        v_uid, v_grupo, '10000000-0000-0000-0000-000000000010', v_dia,
        1 + (i % 2), 3 + (i % 5), (i % 3), true
      )
      on conflict do nothing;
    end loop;

    -- Janela Pré-temporada concluída
    insert into casadobud.smhat_janela (
      id, participante_id, grupo_id, tipo, lote_id, nome,
      abre_em, enviada_em, prazo_dias, fecha_em, estado,
      concluida_em, precisa_avaliacao, psicologo_id, lembrete, calculo_versao
    ) values (
      v_janela_pre, v_uid, v_grupo, 'pre', v_lote_pre, 'Pré-temporada',
      now() - interval '60 days', now() - interval '60 days', 7,
      now() - interval '53 days', 'concluida',
      now() - interval '55 days',
      (i in (1, 2, 3, 4, 11, 12)),
      '00000000-0000-0000-0000-0000000000d1',
      '{"modo":"diario","maximo":7}'::jsonb,
      'smhat2-2026.12'
    )
    on conflict (id) do nothing;

    -- 7 instrumentos · 4–6 positivos por domínio no lote (via atletas 1–6)
    foreach v_inst in array array['gad7','phq9','assq','edeqs','audit','pcptsd5','cageaid']
    loop
      v_corte := case v_inst
        when 'gad7' then 10 when 'phq9' then 10 when 'assq' then 8
        when 'edeqs' then 15 when 'audit' then 8 when 'pcptsd5' then 3
        else 2
      end;
      v_escore := case
        when i <= 6 and v_inst = (array['gad7','phq9','assq','edeqs','audit','pcptsd5','cageaid'])[i]
          then v_corte + 2
        when i = 11 and v_inst = 'phq9' then 9  -- item 9 via alerta; escore abaixo do corte
        else greatest(0, v_corte - 4 - (i % 3))
      end;
      v_flag := v_escore >= v_corte;
      v_banda := case
        when v_inst in ('gad7','phq9') and v_escore <= 4 then 'minima'
        when v_inst in ('gad7','phq9') and v_escore <= 9 then 'leve'
        when v_inst in ('gad7','phq9') and v_escore <= 14 then 'moderada'
        when v_inst in ('gad7','phq9') then 'severa'
        when v_flag then 'acima_do_corte'
        else 'abaixo_do_corte'
      end;

      insert into casadobud.smhat_escore (
        janela_id, instrumento, escore, banda, flag_positivo, corte, calculo_versao
      ) values (
        v_janela_pre, v_inst::casadobud.instrumento_smhat,
        v_escore, v_banda, v_flag, v_corte, 'smhat2-2026.12'
      )
      on conflict (janela_id, instrumento) do nothing;
    end loop;

    -- Janela Meio · ~70% concluída (atletas 1–16)
    insert into casadobud.smhat_janela (
      id, participante_id, grupo_id, tipo, lote_id, nome,
      abre_em, enviada_em, prazo_dias, fecha_em, estado,
      concluida_em, precisa_avaliacao, psicologo_id, lembrete, calculo_versao
    ) values (
      v_janela_meio, v_uid, v_grupo, 'meio', v_lote_meio, 'Meio',
      now() - interval '10 days', now() - interval '10 days', 7,
      now() - interval '3 days',
      case when i <= 16 then 'concluida' else 'em_andamento' end,
      case when i <= 16 then now() - interval '5 days' else null end,
      false,
      '00000000-0000-0000-0000-0000000000d1',
      '{"modo":"diario","maximo":7}'::jsonb,
      'smhat2-2026.12'
    )
    on conflict (id) do nothing;

    if i <= 16 then
      foreach v_inst in array array['gad7','phq9','assq','edeqs','audit','pcptsd5','cageaid']
      loop
        v_corte := case v_inst
          when 'gad7' then 10 when 'phq9' then 10 when 'assq' then 8
          when 'edeqs' then 15 when 'audit' then 8 when 'pcptsd5' then 3
          else 2
        end;
        v_escore := greatest(0, v_corte - 5);
        insert into casadobud.smhat_escore (
          janela_id, instrumento, escore, banda, flag_positivo, corte, calculo_versao
        ) values (
          v_janela_meio, v_inst::casadobud.instrumento_smhat,
          v_escore, 'abaixo_do_corte', false, v_corte, 'smhat2-2026.12'
        )
        on conflict (janela_id, instrumento) do nothing;
      end loop;
    end if;
  end loop;

  -- Check-in Hooper padrão Sub-17 (atleta 1 = 28 dias; atleta 9 = só 6; Rafael 11 = 5 z baixos)
  insert into casadobud.checkin_prescrito (
    id, lote_id, participante_id, psicologo_id, cadencia, duracao_semanas,
    contexto, lembrete, modelo_id, inicio, inicio_hora, horario_lembrete, estado
  ) values
  (
    '51000000-0000-0000-0000-00000000c001',
    '52000000-0000-0000-0000-00000000c100',
    '40000000-0000-0000-0000-00000000001c',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'outro',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    null, current_date - 28, '09:00', '09:00', 'ativa'
  ),
  (
    '51000000-0000-0000-0000-00000000c009',
    '52000000-0000-0000-0000-00000000c100',
    '40000000-0000-0000-0000-00000000009c',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'outro',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    null, current_date - 6, '09:00', '09:00', 'ativa'
  ),
  -- Hooper Rafael (azul) ativa; pós-lesão histórico encerrado (1 ativo/atleta).
  (
    '51000000-0000-0000-0000-00000000c011',
    '52000000-0000-0000-0000-00000000c100',
    '40000000-0000-0000-0000-00000000011c',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'outro',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    null, current_date - 28, '09:00', '09:00', 'ativa'
  ),
  (
    '51000000-0000-0000-0000-000000000011',
    '52000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000011c',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'pos_lesao',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    current_date - 14, '09:00', '09:00', 'encerrada'
  ),
  (
    '51000000-0000-0000-0000-000000000012',
    '52000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000012c',
    '00000000-0000-0000-0000-0000000000d1',
    'diario', 4, 'pos_lesao',
    '{"horario":"09:00","repetir_a_cada_h":4,"max_por_dia":3}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    current_date - 7, '09:00', '09:00', 'ativa'
  )
  on conflict (id) do nothing;

  -- 28 respostas Hooper atleta 1
  for v_offset in 0..27 loop
    v_dia := current_date - (27 - v_offset);
    insert into casadobud.checkin_resposta (
      prescricao_id, participante_id, dia, sono, fadiga, dor, estresse, humor,
      z_composto, calculo_versao, respostas_consecutivas_abaixo
    ) values (
      '51000000-0000-0000-0000-00000000c001',
      '40000000-0000-0000-0000-00000000001c',
      v_dia, 5, 5, 5, 4, 5, 0, 'checkin-2026.12', 0
    )
    on conflict do nothing;
  end loop;

  -- 6 respostas atleta 9 (baseline insuficiente)
  for v_offset in 0..5 loop
    v_dia := current_date - (5 - v_offset);
    insert into casadobud.checkin_resposta (
      prescricao_id, participante_id, dia, sono, fadiga, dor, estresse, humor,
      calculo_versao, respostas_consecutivas_abaixo
    ) values (
      '51000000-0000-0000-0000-00000000c009',
      '40000000-0000-0000-0000-00000000009c',
      v_dia, 4, 4, 4, 4, 4, 'checkin-2026.12', 0
    )
    on conflict do nothing;
  end loop;

  -- Rafael: 23 base + 5 finais com z ≤ −1,5 (azul)
  for v_offset in 0..27 loop
    v_dia := current_date - (27 - v_offset);
    if v_offset < 23 then
      v_z := 0; v_consec := 0;
      insert into casadobud.checkin_resposta (
        prescricao_id, participante_id, dia, sono, fadiga, dor, estresse, humor,
        z_composto, calculo_versao, respostas_consecutivas_abaixo, gera_azul
      ) values (
        '51000000-0000-0000-0000-00000000c011',
        '40000000-0000-0000-0000-00000000011c',
        v_dia, 5, 5, 5, 5, 5, v_z, 'checkin-2026.12', v_consec, false
      )
      on conflict do nothing;
    else
      v_consec := v_offset - 22;
      v_z := -1.8;
      insert into casadobud.checkin_resposta (
        prescricao_id, participante_id, dia, sono, fadiga, dor, estresse, humor,
        z_composto, calculo_versao, respostas_consecutivas_abaixo, gera_azul
      ) values (
        '51000000-0000-0000-0000-00000000c011',
        '40000000-0000-0000-0000-00000000011c',
        v_dia, 3, 3, 3, 3, 3, v_z, 'checkin-2026.12', v_consec, v_consec >= 5
      )
      on conflict do nothing;
    end if;
  end loop;

  -- Itens do modelo personalizado (Rafael histórico + Lucas ativo · 5 dias)
  foreach i in array array[11, 12] loop
    for v_offset in 0..4 loop
      v_dia := current_date - (4 - v_offset);
      insert into casadobud.checkin_resposta_item (
        prescricao_id, modelo_id, participante_id, dia, item_id, valor
      ) values
        (
          ('51000000-0000-0000-0000-0000000000' || i::text)::uuid,
          '50000000-0000-0000-0000-000000000001',
          ('40000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'c')::uuid,
          v_dia, 'dor', 3 + (v_offset % 3)
        ),
        (
          ('51000000-0000-0000-0000-0000000000' || i::text)::uuid,
          '50000000-0000-0000-0000-000000000001',
          ('40000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'c')::uuid,
          v_dia, 'sono', 4 + (v_offset % 2)
        ),
        (
          ('51000000-0000-0000-0000-0000000000' || i::text)::uuid,
          '50000000-0000-0000-0000-000000000001',
          ('40000000-0000-0000-0000-' || lpad(i::text, 11, '0') || 'c')::uuid,
          v_dia, 'confianca', 5
        )
      on conflict do nothing;
    end loop;
  end loop;

  -- Alertas 4 níveis + reabertura (ciência 04/12)
  -- Vermelho antigo encerrado (Rafael item9) + reaberto
  insert into casadobud.alerta (
    id, instituicao_id, grupo_id, participante_id, nivel, origem, origem_tipo,
    categoria, estado, detectado_em, ultima_deteccao_em, dedupe_chave,
    motivo, reabertura_n, encerrado_em
  ) values (
    '60000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000011',
    '40000000-0000-0000-0000-00000000011c',
    'vermelho', 'smhat_item9', 'smhat_item9', 'seguranca',
    'encerrado', now() - interval '20 days', now() - interval '20 days',
    '40000000-0000-0000-0000-00000000011c:vermelho:smhat_item9',
    '{"resumo":"Sinal de segurança na pesquisa Pré-temporada"}'::jsonb,
    0, now() - interval '18 days'
  )
  on conflict (id) do nothing;

  insert into casadobud.alerta (
    id, instituicao_id, grupo_id, participante_id, nivel, origem, origem_tipo,
    categoria, estado, detectado_em, ultima_deteccao_em, dedupe_chave,
    motivo, reaberto_de, reabertura_n
  ) values (
    '60000000-0000-0000-0000-000000000011',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000011',
    '40000000-0000-0000-0000-00000000011c',
    'vermelho', 'smhat_item9', 'smhat_item9', 'seguranca',
    'aberto', now() - interval '2 days', now() - interval '2 days',
    '40000000-0000-0000-0000-00000000011c:vermelho:smhat_item9',
    '{"resumo":"Sinal de segurança na pesquisa Meio"}'::jsonb,
    '60000000-0000-0000-0000-000000000001',
    1
  )
  on conflict (id) do nothing;

  -- Âmbar / azul / cinza abertos
  insert into casadobud.alerta (
    id, instituicao_id, grupo_id, participante_id, nivel, origem, origem_tipo,
    categoria, estado, detectado_em, ultima_deteccao_em, dedupe_chave, motivo
  ) values
  (
    '60000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000011',
    '40000000-0000-0000-0000-00000000001c',
    'ambar', 'smhat_corte', 'smhat_corte', 'smhat',
    'aberto', now() - interval '3 days', now() - interval '3 days',
    '40000000-0000-0000-0000-00000000001c:ambar:smhat_corte',
    '{"instrumentos":[{"instrumento":"gad7","escore":12,"corte":10}]}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000011',
    '40000000-0000-0000-0000-00000000011c',
    'azul', 'checkin_tendencia', 'checkin_tendencia', 'checkin',
    'aberto', now() - interval '1 day', now() - interval '1 day',
    '40000000-0000-0000-0000-00000000011c:azul:checkin_tendencia',
    '{"z":-1.8,"respostas":5,"media_base":25}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000010',
    '20000000-0000-0000-0000-000000000012',
    '40000000-0000-0000-0000-00000000020c',
    'cinza', 'smhat_vencida', 'smhat_vencida', 'smhat',
    'aberto', now() - interval '1 day', now() - interval '1 day',
    '40000000-0000-0000-0000-00000000020c:cinza:smhat_vencida',
    '{"nome":"Meio","dias":4}'::jsonb
  )
  on conflict (id) do nothing;

  -- Intervenções: 1 fechou alerta antigo · 1 sem alerta (Passo 3)
  insert into casadobud.intervencao (
    id, participante_id, membro_id, alerta_id, fechou_alerta_id,
    tipo, quando, nota, desfecho, passo3_eixos, passo3_desfecho, criado_em
  ) values
  (
    '70000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-00000000011c',
    '00000000-0000-0000-0000-0000000000d1',
    '60000000-0000-0000-0000-000000000001',
    '60000000-0000-0000-0000-000000000001',
    'presencial',
    now() - interval '18 days',
    'Conversa no vestiário, seguro com plano',
    'seguro_com_plano',
    null, null,
    now() - interval '18 days'
  ),
  (
    '70000000-0000-0000-0000-000000000002',
    '40000000-0000-0000-0000-00000000011c',
    '00000000-0000-0000-0000-0000000000d1',
    null, null,
    'telefone',
    now() - interval '40 days',
    '',
    'sem_risco_atual',
    '{
      "severidade":"moderada",
      "complexidade":"baixa",
      "incerteza":"media",
      "naoResposta":"sem_tratamento_previo"
    }'::jsonb,
    'tratar_aqui',
    now() - interval '40 days'
  )
  on conflict (id) do nothing;

  -- resumo_participante v1 (Rafael)
  insert into casadobud.resumo_participante (
    id, participante_id, versao, gerado_por, periodo, fontes, resumo_spec
  ) values (
    '90000000-0000-0000-0000-00000000011c',
    '40000000-0000-0000-0000-00000000011c',
    1,
    '00000000-0000-0000-0000-0000000000d1',
    '{"preset":"90d","de":null,"ate":null}'::jsonb,
    jsonb_build_object(
      'janela_ids', jsonb_build_array('44000000-0000-0000-0001-000000000011'),
      'alerta_ids', jsonb_build_array('60000000-0000-0000-0000-000000000011'),
      'checkin_ids', jsonb_build_array('51000000-0000-0000-0000-00000000c011')
    ),
    '{"blocos":[{"tipo":"texto","titulo":"Resumo seed","corpo":"Rafael · seed Clube Demo"}]}'::jsonb
  )
  on conflict (participante_id, versao) do nothing;

  -- Chat + anexo_extracao cache
  insert into casadobud.chat_conversa (id, membro_id, titulo)
  values (
    'a0000000-0000-0000-0000-0000000000d1',
    '00000000-0000-0000-0000-0000000000d1',
    'Seed · conversa Pedro'
  )
  on conflict (id) do nothing;

  insert into casadobud.anexo_extracao (conversa_id, anexo_id, extracao)
  values (
    'a0000000-0000-0000-0000-0000000000d1',
    'seed-anexo-carga-treino',
    '{"rotulo":"carga de treino","dias":12,"origem":"anexo"}'::jsonb
  )
  on conflict (conversa_id, anexo_id) do nothing;
end $$;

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
