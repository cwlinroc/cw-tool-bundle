# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a VS Code extension called "cw-tool-bundle" that provides quick text selection commands for various delimiters (quotes, brackets, parentheses, etc.). The extension includes both inner and outer selection modes, quote switching functionality, and configurable backtick handling.

## Development Commands

- **Build**: `pnpm run compile` - Compiles TypeScript and runs linting
- **Watch Mode**: `pnpm run watch` - Runs both esbuild and TypeScript in watch mode
- **Lint**: `pnpm run lint` - Runs ESLint on src directory
- **Type Check**: `pnpm run check-types` - Runs TypeScript compiler without emitting files
- **Test**: `pnpm run test` - Runs tests using @vscode/test-cli (requires pretest compilation)
- **Package**: `pnpm run package` - Creates production build with minification
- **Test Compilation**: `pnpm run compile-tests` - Compiles tests to out directory

## Architecture

### Core Selection Logic

The extension implements text selection through two main patterns:

1. **singleSelect** (`src/features/selection/singleSelect.ts`) - Handles quote-like delimiters that use the same character for start/end (quotes, backticks)
2. **matchingSelect** (`src/features/selection/matchingSelect.ts`) - Handles paired delimiters with different start/end characters (brackets, parentheses, angle brackets)

### Key Functions

- `getCharacterIndexes` (`src/features/selection/utils.ts`) - Locates all instances of a character on a line
- `findNext`/`findPrevious` (`src/features/selection/utils.ts`) - Navigate through nested delimiter pairs using nesting counters
- `findSingleSelect` (`src/features/selection/singleSelect.ts`) - Core selection logic for same-character delimiters with multiline support
- `selectEitherQuote` (`src/features/selection/quoteActions.ts`) - Intelligent quote selection that finds the best matching quote pair
- `switchQuotes` (`src/features/selection/quoteActions.ts`) - Cycles through quote types based on configuration
- `autoSelectQuote` (`src/features/selection/autoSelectQuote.ts`) - Advanced auto-selection for quotes with next quote detection
- `autoSelectDelimiter` (`src/features/selection/autoSelectDelimiter.ts`) - Advanced auto-selection for any delimiters including multiline support

### Command Registration

All selection commands are registered in `src/features/selection/index.ts` (`registerSelectionFeatures`) and invoked from `src/extension.ts`. The extension exports an `activate` function that registers 15 different selection commands with VS Code.

### Build System

The project uses esbuild for fast compilation with a custom plugin for VS Code problem matching. The build configuration is in `esbuild.js` and supports both development and production modes with source maps and minification.

### Configuration

The extension provides a `quick-select.includeBackticks` setting that controls whether backticks are included in quote switching operations. This is accessed via `vscode.workspace.getConfiguration('quick-select')`.

### Selection Behavior

The extension has sophisticated selection behavior:

- **Auto-expansion**: If the current selection already matches inner delimiters, operations automatically expand to outer delimiters
- **Nested delimiter handling**: Uses nesting counters to properly handle nested brackets/parentheses
- **Multiline support**: Backticks and some operations support multiline selection
- **Intelligent quote detection**: `selectEitherQuote` finds the closest containing quote pair regardless of quote type
- **Next delimiter selection**: Auto-select functions can jump to the next available delimiter if none found at cursor

### Test Structure

Tests are located in `src/test/extension.test.ts` and use VS Code's testing framework. The test suite includes:

- **Quote Selection Tests**: Basic single/double quote and backtick selection
- **Bracket Selection Tests**: Parentheses, square brackets, curly brackets, angle brackets
- **Outer Selection Tests**: Testing outer/including delimiter selection
- **Quote Switching Tests**: Verifying quote type cycling functionality
- **Tag Selection Tests**: HTML/XML tag content selection
- **Advanced Scenarios**: Nested delimiters, multiline content, edge cases

Tests use helper functions `createTestDocument()`, `setEditorSelection()`, and `runTestCase()` for consistent test execution.