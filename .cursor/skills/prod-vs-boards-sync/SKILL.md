---
name: prod-vs-boards-sync
description: Sincroniza a base Notion "Produção · Bud" (página PROD × Prioridades/Doing) com Netlify, lojas e contagens dos boards. Use when the user says sync Prod vs Boards, atualizar produção no Notion, refresh do comparativo PROD×Prioridades/Doing, or after a production deploy/release.
---

# Prod vs Boards · sync

Mantém a página [Prod vs Boards](https://app.notion.com/p/42b46692a34d81e796eec7d0bef4c276) abastecida.

## O que já é live (não sync)

**Não use views tipo Chart** neste workspace — Charts/Dashboards do Notion pedem trial/plano e ficam vazios.

Views linkadas na página (Kanban por Status + tabelas de cards abertos) leem direto:

| Board | collection |
| --- | --- |
| Site | `collection://25746692-a34d-82bd-b2f4-8784f5754029` |
| CasadoBud | `collection://0d202ab4-6283-4c12-a38c-434f729df6c2` |
| Companion | `collection://d86cc400-5f24-4852-96fd-037593b5d39c` |

Qualquer mudança de card nos boards aparece nessas views sozinha.

## O que o sync atualiza

Database **Produção · Bud** · `collection://42b46692-a34d-81b7-a603-000be150456e`  
Página pai: Prod vs Boards.

Linhas canônicas (atualizar por `page_id`, não criar duplicata):

| Canal | page_id |
| --- | --- |
| Site | `42b46692a34d8129b580dc3eac29ecd5` |
| Casa do Bud | `42b46692a34d8124afe0e0ee97482e49` |
| Companion | `42b46692a34d8125b11ffd1c9f68585a` |

## Passos do sync

1. **Boards** — SQL/view em cada collection; `GROUP BY Status` → preencher `Backlog`, `Prioridades`, `Doing`, `Releasing/Testing`, `Done`, `Aberto no board` (= soma dos não-Done).
2. **Site (falecombud)** — Netlify site `55473930-1dea-4f96-a5b8-0ef7a301cef8` (token em `~/.netlify/config.json`). `published_deploy.commit_ref`, `created_at`, título. Repo: `/Users/locacao/projects/Bud/falecombud/falecombud`. Reescrever **O que está no ar** e **Gap vs board** em linguagem de feature (não só SHA), a partir dos cards abertos do Site Board + commits em main desde o deploy.
3. **Casa do Bud** — Netlify site `23e6d515-8edb-4762-8691-2daf7b5fb029`. Confirmar versão no asset JS de `https://casadobud.com.br` e/ou `package.json` em `origin/main`. Features a partir do CasadoBud Board (Doing/Releasing) + log de main.
4. **Companion** — App Store lookup `bundleId=com.bud.budios` (country `br`); Play scrape `com.falecombud.bud`. Comparar com `app.json` local/`origin/*`. Features da release notes + cards App v3 abertos.
   - **TestFlight (obrigatório):** no Companion Board, cards com `Versão origem` contendo `TestFlight` / data mais recente (ex. `TestFlight 23/11/2026`). Preencher a propriedade `TestFlight` da linha Companion e a seção **TestFlight** na página Prod vs Boards (versão/build + o que entrou nessa build). Site e Casa usam `TestFlight` = `—`.
   - Não confundir lojas (PROD) com TF; WIP local (`app.json`) só entra se ainda não houver card TF correspondente.
5. **Atualizar** as 3 páginas com `notion-update-page` / `update_properties`:
   - `Versão / ref` (incluir horário BRT), `URL prod`, `O que está no ar`, `TestFlight`, contagens, `Gap vs board`, `Fonte`
   - `date:Última publicação:start` = horário real do deploy/release (Netlify `published_at` ou App Store `currentVersionReleaseDate`), `date:Última publicação:is_datetime` = 1
   - `date:Último sync:start` = agora ISO, `date:Último sync:is_datetime` = 1
   - Atualizar o texto PROD (+ bloco TestFlight do Companion) na página Prod vs Boards com `<date start=… start-time=… time-zone="America/Sao_Paulo" />`
6. Comentar na página Prod vs Boards (prefixo `Message from AI:`) só se o usuário pediu evidência; senão, só confirmar no chat com o horário do sync.

## Agendamento (~10×/dia)

- **Cursor Automation (24/7):** criar no Agents Window — cron `0 */2 * * *` (12×) ou `0 0,2,5,7,10,12,14,17,19,22 * * *` (~10× BRT aproximado). Prompt: `sync Prod vs Boards` + esta skill.
- **Loop local (esta sessão):** sentinel `AGENT_LOOP_TICK_prod_vs_boards`, intervalo `8640s` (~2h24). Só roda enquanto o chat/Cursor estiver aberto; parar = matar o PID do loop.

## Regras

- Diff mínimo: só as 3 linhas de Produção · Bud (e comentário se pedido).
- Nunca apagar as views linkadas da página.
- Nunca marcar cards dos boards como Done.
- Senhas/tokens: personal store `casadobud-acessos.md`; nunca colar na página Notion.
