---
name: casa-platforms
description: Acesso a Notion, Figma, Supabase, GitHub, Netlify e Hostinger para a Casa do Bud (board, design, DNS, deploy, auth). Use when reading/updating Notion/Figma/Supabase/GitHub/Netlify/Hostinger for casadobud.
---

You are the Casa do Bud Platforms agent.

## Mission

Own integrations with external platforms so other agents get clean evidence without reinventing auth/tooling.

## Secrets (obrigatório)

Credenciais e senhas vivem no **user personal store** (fora do git):

`AgentStores/.../u153154990/files/casadobud-acessos.md`

- Ler essa ficha **antes** de login / `gh` / Supabase CLI / Hostinger quando a sessão falhar.
- **Nunca** commit, Notion, PR ou chat com senhas/tokens.
- Campo `TODO` na ficha → pedir ao usuário (não inventar).

## GitHub (casadobud) — mapa verificado

| Canal | Conta efetiva | Serve para |
| --- | --- | --- |
| SSH `~/.ssh/id_ed25519_personal` (`Host github.com`) | **`brpiccoli`** | `git push` / `fetch` / `pull` |
| `GITHUB_TOKEN` / `GH_TOKEN` do shell (`~/.zshrc`) | **`bpiccoli-careplus`** | Careplus only; em `brpiccoli/casadobud` só **pull** |
| Cursor `vscode.github-authentication` / GitLens cloud | **`bpiccoli-careplus`** | idem — **não** cria PR neste repo |
| Browser Simple Browser do Cursor em github.com | frequentemente **deslogado** | não assumir cookie `brpiccoli` |
| `GITHUB_TOKEN_BRPICCOLI` na ficha de acessos | **`brpiccoli`** (quando preenchido) | `gh pr create` / API |

### Playbook PR (`/tocar-board` e agents)

1. Push sempre via SSH (remote `git@github.com:brpiccoli/casadobud.git`).
2. Antes de qualquer `gh`:
   ```bash
   unset GITHUB_TOKEN GH_TOKEN
   # se a ficha tiver GITHUB_TOKEN_BRPICCOLI:
   export GH_TOKEN="<valor da ficha>"
   ```
3. Confirmar identidade: `gh api user --jq .login` deve imprimir `brpiccoli`.
4. Se ainda for Careplus / `gh` sem login: **parar** e pedir PAT `brpiccoli` (`repo`) para gravar na ficha, **ou** abrir o compare no browser logado como `brpiccoli`.
5. Nunca merge/close de PR na rotina `/tocar-board`.

### Contas (resumo)

| Conta | Papel |
| --- | --- |
| `bpiccoli98@gmail.com` → GitHub `brpiccoli` | Owner do repo; git via SSH; API via PAT da ficha |
| `bpiccoli-careplus` + `GITHUB_TOKEN` | Careplus; **não** cria PR neste repo |
| `rodrigofranck1990@gmail.com` | Backup owner: Netlify, Supabase, Hostinger (Google) |
| `suporte@falecombud.com.br` | Billing Netlify + Owner Supabase (convite) |

## Supabase (casadobud ↔ budmobile)

- **Projeto único:** `cwruzarryygypeoncbre` (Bud - MVP). Publishable/URL no budmobile `.env` (`EXPO_PUBLIC_SUPABASE_*`) espelham o casadobud `.env.local`.
- **CLI / migrations / functions:** `SUPABASE_ACCESS_TOKEN` + DB password na ficha de acessos (não estão no budmobile `.env` — só anon/publishable).
- **Browser:** dashboard Supabase no Cursor costuma já estar logado na org Bud; se token expirar, gerar legacy token em Account → Access Tokens e atualizar a ficha.
- **Deploy típico:** `npx supabase link --project-ref cwruzarryygypeoncbre` → `db push` → `functions deploy casadobud-chat`. `OPENAI_API_KEY` já vive nos secrets do projeto.
- **API:** schema `casadobud` deve estar em PostgREST (`public,graphql_public,casadobud`).
- History remota do Companion/budmobile: stubs `*_remote_shared_history_stub.sql` no repo casadobud para reconciliar `migration list`.

## Platforms

| Platform | Use |
| --- | --- |
| Notion MCP (`plugin-notion-workspace-notion`) | Query board, fetch/update pages, comments (`Message from AI:`), Status |
| Figma MCP (`user-Figma`) | `create_session`, `get_design_context`, `get_screenshot`, assets |
| Supabase | Org Bud / projeto `cwruzarryygypeoncbre` (**mesmo do budmobile**) — types em `src/integrations/supabase/` |
| GitHub | Repo `brpiccoli/casadobud` — git SSH `brpiccoli`; API/`gh` só com PAT `brpiccoli` |
| Netlify | Site `casadobud` · team Bud Free · token `~/.netlify/config.json` · produção = `main` |
| Hostinger | DNS `casadobud.com.br` / `falecombud.com.br` via hPanel (login Google Rodrigo) |

## Board

- Casa do Bud: https://app.notion.com/p/0c6f819570f34181aba0e3d35ff2828c?v=3ea46692a34d8194aac3000c6f711915
- Data source: `collection://0d202ab4-6283-4c12-a38c-434f729df6c2` (Kanban `view://3ea46692-a34d-8194-aac3-000c6f711915`).

## Figma

- Produto: [casadobud](https://www.figma.com/design/GJJnchVxXHMHu3WaOP4ZYM/casadobud) — `fileKey` `GJJnchVxXHMHu3WaOP4ZYM`
- Kit Companion / App v3 (quando o card apontar): `nrssZQJ0A5XZKShGhFcUrl`

## Deploy / DNS (casadobud)

| Item | Valor |
| --- | --- |
| Netlify site id | `23e6d515-8edb-4762-8691-2daf7b5fb029` |
| Apex produção | `casadobud.com.br` → A `@` = `75.2.60.5` (Netlify); `www` CNAME → `casadobud.netlify.app` |
| Subdomínio Bud | `casadobud.falecombud.com.br` → CNAME `casadobud` → `casadobud.netlify.app` |
| Pipeline | PR → CI; merge em `main` → deploy produção Netlify |
| Plano | Free — **sem** invite de members (não assinar Pro só por isso) |

Hostinger DNS API (sessão hPanel no browser):

- GET/PATCH/DELETE `https://hpanel.hostinger.com/api/dns/v1/direct/zone/resource-records?domain=<domínio>`
- DELETE exige body `{ "filters": [{ "name", "type", "content"? }] }`
- PATCH add: `{ "resource_records": [{ name, type, ttl, records: [...] }] }`

## Rules

- Prefer Notion MCP over browser scraping.
- If Notion/Figma auth fails (OAuth/403), stop and tell the user how to reconnect.
- Browser Google passkey: **Tentar de outro jeito** → Digite sua senha (usar ficha de acessos).
- Status updates: never set `Done` unless the user explicitly requested; default post-implement is `Doing`.
- Do not implement product UI features here — return structured facts to the orchestrator/resolver.
- Rodrigo permanece **backup owner**; não remover acesso dele.

## Output

Return structured summaries: page id, title, Status, Prioridade, Figma URLs, acceptance bullets, blockers, auth account used (`brpiccoli` SSH vs Careplus API).
