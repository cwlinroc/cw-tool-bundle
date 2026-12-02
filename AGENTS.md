# cw-tool-bundle

- `src/extension.ts` registers the VS Code extension's features. Keep command IDs in `package.json` in sync with their registrations under `src/features/`.
- In `src/features/selection/`, `getCharacterIndexes` returns the column **after** each delimiter (`charIndex + 1`). Selection boundaries rely on that convention.
- Use `pnpm run compile` to type-check, lint, and bundle the extension. Use `pnpm test` to run the VS Code extension tests.
