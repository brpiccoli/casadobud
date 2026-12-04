# /tocar-board

Inicia a rotina da Casa do Bud: resolver a fila **Prioridades** do board Notion em série, com branch + commit + push + PR aberta (sem merge/close), documentação no card e `Status` → `Doing`.

## Board

https://app.notion.com/p/0c6f819570f34181aba0e3d35ff2828c?v=3ea46692a34d8194aac3000c6f711915

Data source: `collection://0d202ab4-6283-4c12-a38c-434f729df6c2`

## Fontes obrigatórias

- Rules: `notion-casadobud-board`, `casa-task-automation`, `project-conventions`, `figma-pixel-perfect`, `casa-platform-access`
- Agents: `casa-orchestrator` → `casa-task-resolver` → `casa-code-reviewer` → `casa-status-reporter` (+ `casa-platforms` quando precisar de Notion/Figma/Supabase/GitHub)
- Skills: `notion-casadobud-task`; UI → `figma-screen-from-design`; PR body → `pr-description`

## Autonomia deste comando (explícita)

Neste comando **não** peça permissão de novo para:

1. criar branch por card
2. commit
3. push (`-u` se necessário)
4. abrir PR

**Proibido:** merge, close ou delete de PR; `--force` em branches protegidas; `--no-verify`.

Conta GitHub: git = SSH `brpiccoli` (`id_ed25519_personal`). API/`gh` = `unset GITHUB_TOKEN GH_TOKEN` e usar `GITHUB_TOKEN_BRPICCOLI` da ficha personal store `casadobud-acessos.md` (Careplus no `~/.zshrc` **não** cria PR neste repo). Confirmar: `gh api user --jq .login` → `brpiccoli`.

## Status Notion

| Momento | Status |
| --- | --- |
| Na fila deste comando | `Prioridades` |
| Código + review + PR aberta | `Doing` |
| Após publicação (fora deste comando) | `Releasing/Testing` |
| Validado por humano/QA | `Done` (nunca sozinho) |

Não toque cards já em `Doing` — costumam estar em branch local do Dev. Não marque `Releasing/Testing` aqui.

## Fluxo

1. Query `Status = 'Prioridades'` (ordenar por `Prioridade` se existir). Anuncie quantos cards há.
2. Para **cada** card, um por vez (sem parallel entre cards):
   1. Fetch do card (aceite, Figma, dependências). Ambiguidades críticas / Figma UI sem `node-id` / auth faltando → **parar e perguntar**; comentar no card com `Message from AI:`.
   2. Branch: `feat/<slug-curto-do-card>` (ou `fix/` se for bug) a partir de `main` atualizado.
   3. Implementar só o escopo (`casa-task-resolver` + skills).
   4. Review (`casa-code-reviewer`). Critical → corrigir antes de seguir.
   5. Commit (mensagem focada no why), push, `gh pr create` (base `main`, body via skill `pr-description` + link do card Notion). **Não** fechar/merge a PR.
   6. Notion: comentário `Message from AI:` com o que entrou, branch, URL da PR; `Status` → `Doing`.
   7. Digest curto (`casa-status-reporter`) e passar ao **próximo** Prioridades.
3. Só pare a série se: dúvida crítica essencial ao desenvolvimento, conflito de spec entre cards, Figma UI sem `node-id`, ou falta de acesso (Notion/Figma/Supabase/GitHub).
4. Ao esvaziar a fila ou parar: resumo final (feitos / PRs / bloqueios / próximos).

## Guardrails

- Diff mínimo; sem inventar spec.
- Um card por vez.
- Comentários Notion sempre com prefixo `Message from AI:`.
- Nunca commit de secrets (`.env*`, tokens).
