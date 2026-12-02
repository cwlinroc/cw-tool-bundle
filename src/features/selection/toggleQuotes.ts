import * as vscode from 'vscode';
import { getSwitchables } from './quoteActions';
import { charRange, getCharacterIndexes } from './utils';

function findSurroundingQuote(document: vscode.TextDocument, { start, end }: vscode.Selection) {
    if (start.character === 0) { return; }
    const quote = document.lineAt(start.line).text[start.character - 1];
    if (!getSwitchables().includes(quote) || document.lineAt(end.line).text[end.character] !== quote) { return; }
    if (quote !== '`' && start.line !== end.line) { return; }

    // Like the other selection commands, pair literal delimiters in order.
    // Single/double quotes are line-local; backticks can span lines.
    const indexes = getCharacterIndexes(document, start.line, quote);
    const opening = indexes.indexOf(start.character);
    let preceding = opening;
    if (quote === '`') {
        for (let line = 0; line < start.line; line++) {
            preceding += getCharacterIndexes(document, line, quote).length;
        }
    }
    if (preceding % 2 !== 0) { return; }

    if (start.line === end.line) {
        return indexes[opening + 1] === end.character + 1 ? quote : undefined;
    }
    if (indexes[opening + 1] !== undefined) { return; }
    for (let line = start.line + 1; line <= end.line; line++) {
        const [next] = getCharacterIndexes(document, line, quote);
        if (next !== undefined) {
            return line === end.line && next === end.character + 1 ? quote : undefined;
        }
    }
}

function sameSelection(a: vscode.Selection, b: vscode.Selection) {
    return a.anchor.isEqual(b.anchor) && a.active.isEqual(b.active);
}

interface RestoreState {
    editor: vscode.TextEditor;
    version: number;
    before: vscode.Selection;
    after: vscode.Selection;
    quote: string;
}

export function createToggleQuotes(): vscode.Disposable & { execute: () => Promise<void> } {
    let restore: RestoreState | undefined;
    let interaction = 0;
    let editing = false;
    const invalidate = () => {
        restore = undefined;
        interaction++;
    };

    const execute = async () => {
        if (editing) { return; }
        const previous = restore;
        restore = undefined;
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.selections.length !== 1) { return; }

        const { document, selection } = editor;
        const version = document.version;
        const wasFocused = vscode.window.state.focused;
        const atInvocation = interaction;
        let after: vscode.Selection;
        let edit: (builder: vscode.TextEditorEdit) => void;
        let quoteToRestore: string | undefined;

        if (previous?.editor === editor && previous.version === version &&
            wasFocused && sameSelection(previous.after, selection)) {
            after = previous.before;
            edit = builder => {
                if (selection.isEmpty) {
                    builder.insert(selection.start, previous.quote.repeat(2));
                } else {
                    builder.insert(selection.start, previous.quote);
                    builder.insert(selection.end, previous.quote);
                }
            };
        } else {
            const quote = findSurroundingQuote(document, selection);
            if (!quote) { return; }
            const opening = selection.start.translate(0, -1);
            const shift = (position: vscode.Position) =>
                position.line === opening.line ? position.translate(0, -1) : position;
            after = new vscode.Selection(shift(selection.anchor), shift(selection.active));
            quoteToRestore = quote;
            edit = builder => {
                builder.delete(charRange(opening));
                builder.delete(charRange(selection.end));
            };
        }

        editing = true;
        try {
            const applied = await editor.edit(edit);
            if (!applied || document.version !== version + 1 || atInvocation !== interaction ||
                vscode.window.activeTextEditor !== editor) { return; }
            editor.selection = after;
            if (quoteToRestore && wasFocused && vscode.window.state.focused) {
                restore = { editor, version: document.version, before: selection, after, quote: quoteToRestore };
            }
        } finally {
            editing = false;
        }
    };

    const listeners = vscode.Disposable.from(
        vscode.window.onDidChangeActiveTextEditor(invalidate),
        vscode.window.onDidChangeWindowState(state => {
            if (!state.focused) { invalidate(); }
        }),
        vscode.window.onDidChangeTextEditorSelection(event => {
            if (restore?.editor === event.textEditor &&
                (event.selections.length !== 1 || !sameSelection(restore.after, event.selections[0]))) {
                invalidate();
            } else if (editing && event.textEditor === vscode.window.activeTextEditor &&
                (event.kind === vscode.TextEditorSelectionChangeKind.Keyboard ||
                    event.kind === vscode.TextEditorSelectionChangeKind.Mouse)) {
                // Do not overwrite a user interaction while the asynchronous edit is in flight.
                invalidate();
            }
        }),
        vscode.workspace.onDidChangeTextDocument(event => {
            if (restore?.editor.document === event.document && restore.version !== event.document.version) {
                invalidate();
            }
        }),
        vscode.workspace.onDidCloseTextDocument(document => {
            if (restore?.editor.document === document) { invalidate(); }
        }),
        new vscode.Disposable(invalidate),
    );

    return {
        execute,
        dispose: () => listeners.dispose(),
    };
}
