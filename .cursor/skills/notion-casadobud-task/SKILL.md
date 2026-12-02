---
name: notion-casadobud-task
description: Implementa um card do board Casa do Bud (Notion) no casadobud. Use when the user pede para tocar/implementar um card do board Casa do Bud, Prioridades, ou passa um link notion.com do board da Casa do Bud.
---

# Casa do Bud Board · implementar card

Board: [Casa do Bud](https://app.notion.com/p/0c6f819570f34181aba0e3d35ff2828c?v=3ea46692a34d8194aac3000c6f711915)

Complementa (e sobrescreve no projeto) a skill genérica `tasks-build` do plugin Notion.

## Fluxo de Status (obrigatório)

Fonte da verdade: propriedade **`Status`** (select Kanban). Data source: `collection://0d202ab4-6283-4c12-a38c-434f729df6c2`.

| Momento | Status |
| --- | --- |
| Na fila | `Prioridades` |
| Código implementado pelo agent (entregue no working tree / branch) | `Doing` |
| Pronto para QA (só se o usuário pedir) | `Releasing/Testing` |
| Validado pelo usuário / QA | `Done` |

**Não** marcar `Done` sozinho após implementar.  
**Não** marcar `Releasing/Testing` sem pedido explícito.  
Após as mudanças de código + review: `Status` → **`Doing`**.

## Workflow

1. **Fetch** o card (URL/`page_id`). Ler critérios, Figma, dependências e cards linkados.
2. Seguir `figma-screen-from-design` quando houver UI/Figma com `node-id`.
3. Implementar só o escopo do card. Comentários Notion com prefixo `Message from AI:`.
4. **Dúvida / ambiguidade / conflito entre cards:** parar, comentar no card (`Message from AI: …?`) e perguntar ao usuário/orquestrador. Não chutar spec.
5. Passar pelo `casa-code-reviewer` (ou checklist equivalente) antes de fechar.
6. Ao terminar a implementação: `Status` → `Doing`, comentário final com o que entrou / o que ficou de fora.
7. Sem commit/PR a menos que o usuário peça.
8. Um card por vez.

## Identificação

- ID estável = URL da página Notion.
- Query útil:

```sql
SELECT "Task", "Status", "Prioridade", url
FROM "collection://0d202ab4-6283-4c12-a38c-434f729df6c2"
WHERE "Status" = 'Prioridades'
```
