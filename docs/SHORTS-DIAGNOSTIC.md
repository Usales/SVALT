# Análise: Página Shorts em branco

## 1. Evidências coletadas

### 1.1 Violação das Regras dos Hooks (causa raiz provável)

**Local:** `App.tsx` ~linha 181

```ts
if (currentPath === 'shorts') {
  // ...
  const shortsForFeed = useMemo(() => [...SHORTS, ...SHORTS, ...SHORTS, ...SHORTS], []);
  // ...
}
```

- `useMemo` é chamado **dentro** do bloco condicional `if (currentPath === 'shorts')`.
- Em um render com `currentPath === 'explorar'` (ou 'biblioteca'/'configuracoes'), esse `useMemo` **não é executado**.
- Em um render com `currentPath === 'shorts'`, o `useMemo` **é executado**.
- A ordem e a quantidade de hooks passam a variar entre renders → violação das [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks).

**Efeito:** O React assume que a ordem dos hooks é estável. Quando muda (ex.: ao clicar em Shorts), o mapeamento interno estado/hook quebra, podendo resultar em:
- tela em branco;
- estado incorreto;
- comportamento imprevisível.

Com **Strict Mode** (`main.tsx`), os efeitos são duplicados, o que pode agravar o problema.

### 1.2 Outros pontos analisados (menos prováveis como causa única)

| Hipótese | Evidência | Conclusão |
|----------|-----------|-----------|
| GSAP animando elementos inexistentes | `useLayoutEffect` anima `.hero-badge`, `.grid > div`, etc.; na view Shorts esses seletores não existem. | GSAP não dispara erro para alvos vazios; no máximo anima só `.section-header`. Improvável causar tela branca sozinho. |
| Altura do layout (flex) | `main.main-content--shorts` tem `min-height` e `display: flex`; `.shorts-section` tem `flex: 1` e `min-height: 0`. | Cadeia de flex está coerente; main recebe altura do app-container. Improvável colapso total. |
| Dependência externa (ex-react-icons) | Ícones já foram trocados por SVG inline. | Não é mais fator. |
| Erro em runtime (imagens, dados) | `STORE_LOGO[short.store]` com fallback; `SHORTS` estático. | Sem acesso a rede para thumbnails não costuma derrubar a árvore React. |

---

## 2. Soluções viáveis

### Solução A: Corrigir a ordem dos hooks (recomendada)

- Mover o `useMemo` para o **topo** do componente `App`, fora de qualquer `if`.
- Calcular `shortsForFeed` uma vez (ex.: `useMemo(() => [...SHORTS, ...SHORTS, ...SHORTS, ...SHORTS], [])`).
- Na branch `currentPath === 'shorts'`, apenas **usar** `shortsForFeed`, sem chamar hook.
- **Prós:** Resolve a violação, pouco código, sem novas dependências.  
- **Contras:** Nenhum relevante.

### Solução B: Isolar a view Shorts em um componente

- Criar um componente `ShortsView` que recebe `onOpenShort` (e dados se quiser).
- Dentro de `ShortsView`, usar `useMemo` e toda a lógica/JSX dos Shorts.
- No `App`, fazer `{currentPath === 'shorts' && <ShortsView onOpenShort={...} />}`.
- **Prós:** Hooks ficam estáveis dentro de `ShortsView`; separação de responsabilidades.  
- **Contras:** Mais arquivos e refatoração; a causa raiz (hook condicional no App) já estaria resolvida com A.

### Solução C: Não usar hook para a lista repetida

- Calcular a lista fora do componente:  
  `const SHORTS_FEED = [...SHORTS, ...SHORTS, ...SHORTS, ...SHORTS];`  
  (no módulo, junto de `SHORTS`).
- Na view Shorts, usar `SHORTS_FEED` diretamente.
- **Prós:** Simples, zero hooks.  
- **Contras:** Lista recriada no módulo (aceitável para array estático).

---

## 3. Estratégia escolhida

**Implementar Solução A e, como reforço opcional, Solução C.**

**Justificativa técnica:**

1. **Solução A** elimina a violação das Rules of Hooks, que é a explicação mais consistente para “ao clicar em Shorts a página fica em branco” (mudança de rota = mudança de quantidade de hooks).
2. Mantém a lista “infinta” no React (via `useMemo` estável), sem alterar o contrato do componente.
3. Solução C pode ser aplicada em seguida se quisermos evitar até o `useMemo` (constante no módulo); ambas são compatíveis e de baixo risco.

**Ordem de implementação sugerida:**

1. Mover `useMemo(shortsForFeed)` para o topo de `App` e usar `shortsForFeed` só no branch Shorts.
2. (Opcional) Substituir esse `useMemo` por uma constante `SHORTS_FEED` no módulo, se preferir menos hooks.
3. Testar: navegar para Shorts e confirmar que a lista e o scroll vertical aparecem; verificar console por erros.

---

## 4. Verificação pós-correção

- [ ] Clicar em "Shorts" no header e confirmar que a seção renderiza (título, descrição, cards).
- [ ] Verificar que o scroll vertical e o snap por vídeo funcionam.
- [ ] Abrir o DevTools → Console e garantir que não há erros ao trocar para Shorts.
- [ ] Em React DevTools, confirmar que não há avisos de "Rendered more hooks than during the previous render" (ou equivalente).
