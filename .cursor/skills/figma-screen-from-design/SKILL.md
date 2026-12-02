---
name: figma-screen-from-design
description: >-
  Implementa telas e componentes da Casa do Bud pixel-a-pixel a partir do Figma
  (MCP, medidas, tokens, assets, tema claro/escuro). Use when the user pede para
  criar, ajustar, implementar ou conferir uma tela/componente com Figma,
  frame, node-id, mockup, kit de marca, “igual ao Figma”, ou envia um link
  figma.com/design no projeto casadobud.
---

# Tela a partir do Figma (Casa do Bud)

O Figma é a especificação. Código que “se parece” não vale. O objetivo é zero retrabalho: o frame implementado deve bater com o screenshot do `get_design_context`.

## Progresso (copiar e marcar)

```
Task Progress:
- [ ] 1. URL com node-id (pedir se faltar)
- [ ] 2. Skill Figma design-to-code + create_session
- [ ] 3. get_design_context (screenshot obrigatório)
- [ ] 4. Tema claro se existir (tema-claro / frame light)
- [ ] 5. Inventário do projeto (tokens, componentes, pastas)
- [ ] 6. Download dos assets do MCP (curl -L)
- [ ] 7. Implementar com medidas/copy/assets do frame
- [ ] 8. Conferir contra o screenshot do Figma e corrigir
```

## Passo 1 — Link

Precisa de `https://www.figma.com/design/:fileKey/:nome?node-id=:a-:b`.

- `node-id=4-669` → `nodeId` `4:669`
- Branch `/design/:fileKey/branch/:branchKey/` → usar `branchKey` como `fileKey`
- Sem `node-id`: pedir o link do **frame da tela**, não da página
- Print anexado **não** autoriza implementação. Serve só para localizar o frame

Arquivo do produto: [casadobud](https://www.figma.com/design/GJJnchVxXHMHu3WaOP4ZYM/casadobud) (`fileKey`: `GJJnchVxXHMHu3WaOP4ZYM`). Preferir o `node-id` do card Notion; se o card não tiver, pedir o frame neste arquivo.  
Kit Companion (só se o card apontar Onda 5 / App v3): [Bud — App v3 · kit de marca](https://www.figma.com/design/nrssZQJ0A5XZKShGhFcUrl/Bud-%E2%80%94-App-v3-%C2%B7-kit-de-marca) (`nrssZQJ0A5XZKShGhFcUrl`).

## Passo 2 — MCP

1. Carregar a skill Figma `figma-design-to-code` (MCP resource `skill://figma/figma-design-to-code/SKILL.md`).
2. `create_session` com o `fileKey` e a tarefa.
3. `get_design_context` com `nodeId`, `sessionId`, `skillNames: "resource:figma-design-to-code"`, `clientLanguages: "typescript"`, `clientFrameworks: "react,vite,tailwind"`.
4. Sem screenshot na resposta → `get_screenshot` no mesmo node **antes** de editar.
5. Resposta sparse → `get_design_context` nos filhos visíveis, em paralelo.

Reusar o `sessionId` em todas as calls do mesmo pedido.

## Passo 3 — Ler o frame (não o código gerado)

O React+Tailwind devolvido é **referência visual**, não código final.

Extrair do contexto + screenshot:

- Layout (header, grid vs lista, paddings, gaps, raios)
- Tipo (família, tamanho, line-height, letter-spacing, peso)
- Copy **exata** (não reescrever)
- Cores via tokens do projeto (`#1D1916`, `#F7F1ED`, mint, peach, etc.)
- Cada imagem visível e a posição
- Variantes tema escuro / claro quando existirem

## Passo 4 — Inventário no repo (antes de editar)

Reusar o que já expressa o design. Não recriar.

| Precisa | Onde |
|---|---|
| Cores / fontes | `src/index.css`, tokens Bud, ThemeContext |
| Componentes UI | `src/components/ui/` (shadcn), `src/components/` |
| Telas | `src/pages/...` + `.styles.ts` + `.types.ts` |
| Features / dados | `src/features/<nome>/` + hooks TanStack Query |

## Passo 5 — Assets

Cada imagem visível no frame vira arquivo local.

1. Baixar as URLs `https://www.figma.com/api/mcp/asset/...` com `curl -L` (são temporárias).
2. Gravar em `src/assets/...` (ou pasta já usada pelo módulo) com nome estável.
3. Não deixar URL temporária do Figma no código.

Proibido: recortar print, redesenhar, substituir por asset “parecido” do repo.

## Passo 6 — Implementar

Traduzir o frame para React web + Tailwind/tokens do casadobud.

- Espaçamento e raios do frame (não “valores redondos” de memória)
- Tipografia: Fraunces (títulos) / Instrument Sans (UI) nos tamanhos do frame
- Copy idêntica
- Estilos em `.styles.ts`; types em `.types.ts`
- Preferir componentes existentes (`@/components`, `@/components/ui`)

## Passo 7 — Conferir

Comparar implementação × screenshot do `get_design_context`:

- [ ] Estrutura
- [ ] Assets no slot certo
- [ ] Copy idêntica
- [ ] Tipo, padding, gap, radius
- [ ] Tema claro e escuro (se aplicável)

Mismatch in-scope → corrigir. Não entregar “quase”.
