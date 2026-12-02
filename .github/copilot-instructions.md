## Copilot Instructions: cw-tool-bundle
Goal: Enable rapid, correct edits to this VS Code extension (fast text selection + quote/delimiter utilities + explorer gitignore toggle).

### 1. Architecture Snapshot
Entry: `src/extension.ts` -> calls `registerSelectionFeatures`, `registerToggleGitFeatures`, and `registerStatusBarTime`.
Selection logic lives in `src/features/selection/` (`index.ts` for registration, `utils.ts` for shared position/scanning helpers, `singleSelect.ts`, `quoteActions.ts`, `matchingSelect.ts`, `autoSelectQuote.ts`, and `autoSelectDelimiter.ts`). Git visibility toggle logic in `src/features/toggleGit.ts` (updates `explorer.excludeGitIgnore` and a context key for menu buttons). Status bar clock logic in `src/features/statusBarTime.ts` (creates a right-aligned status bar item showing current HH:MM, updating at the minute boundary).
Build output: `dist/extension.js` (esbuild + type check + lint before bundling).

### 2. Command Families (see `package.json` for authoritative list)
Quotes (same-char): `selectSingleQuote`, `selectDoubleQuote`, `selectBackTick`, `selectEitherQuote`, `autoSelectQuote`, `switchQuotes`.
Paired delimiters: `selectParenthesis|SquareBrackets|CurlyBrackets` (+Outer variants), `selectAngleBrackets`, `selectInTag` (note reversed args ">", "<" to target tag content).
Auto: `autoSelectDelimiter` (multi-step heuristic: expand outer -> inside enclosing -> next pair).
Explorer: `explorer-gitignore.toggle|hide|show` (mirrors / sets `explorer.excludeGitIgnore`).

### 3. Selection Mechanics (critical invariants)
Index contract: `getCharacterIndexes` stores positions as (charIndex + 1); downstream comparisons subtract 1 when forming selections. Preserve this or off‑by‑one bugs surface.
Grow outward behavior: Re‑invoking a select command while the inner region is selected expands to include delimiters (implemented by checking anchor/end vs computed inner span and toggling an offset).
`matchingSelect` & `findPrevious` / `findNext`: use nesting counters; a counter crossing below 0 signals the matching boundary. Do not flip the decrement logic.
Angle bracket success triggers `editor.action.addSelectionToNextFindMatch` for multi-cursor chaining.
`switchQuotes` must restore original `editor.selections` after edits (batch edit applied, then reset selection list).

### 4. Toggle Git Feature
`toggleGit.ts` registers three commands; central command flips `explorer.excludeGitIgnore` (workspace override only if user had no workspace value). Maintains context key `explorer-gitignore.hidden` used by contributed `view/title` menu items. If you add variants, ensure context key stays in sync when config changes via onDidChangeConfiguration listener.

### 5. Config & Extensibility
Single setting: `quick-select.includeBackticks` (affects `getSwitchables()` and thus `selectEitherQuote` / `switchQuotes`). Never inline assumptions about backticks; always call `getSwitchables()`.
Adding a new delimiter: Extend `getDelimiterMap` (optionally include in angle-enabled branch) + register command + add activationEvent + keybinding + test.

### 6. Development Workflow
Install deps: `pnpm install` (pnpm locked).
Fast edit loop: `pnpm watch` (parallel tsc --noEmit + esbuild watcher). Tests recompile: `pnpm watch-tests`.
One-off: `pnpm compile`; Production: `pnpm package` (minified, no sourcemaps). Tests: `pnpm test` (runs pretest -> compiles + lints first).

### 7. Testing Pattern
Tests reside under `src/test/*.test.ts` using VS Code test runner. Pattern: create document -> set selection(s) -> execute command via `vscode.commands.executeCommand` -> assert selection ranges. When adding behavior, write focused tests rather than broad scenario clusters. Ensure activationEvent is present or command won’t register during tests.

### 8. Common Pitfalls
Missing activationEvent for a new command (command inert in tests / runtime).
Breaking off‑by‑one invariants (look for +1 adjustments around positions and selection end indices).
Mutating `editor.selections` inside iteration—follow existing pattern: map to new selections, then assign once.
For quote switching: forgetting to include backticks when setting turned on.

### 9. Quick Reference
Core selection directory: `src/features/selection/`
Git toggle: `src/features/toggleGit.ts`
Status bar time: `src/features/statusBarTime.ts`
Build config: `esbuild.js`
Entry / registration: `src/extension.ts`
Setting key: `quick-select.includeBackticks`
Helper pattern: shared helpers in `src/features/selection/utils.ts`; module-private helpers unexported.

Update this file whenever adding commands, new delimiter types, or config surface so AI agents remain context-aware.
