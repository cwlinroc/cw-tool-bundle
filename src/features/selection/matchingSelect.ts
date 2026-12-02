import * as vscode from 'vscode';
import { findNext, findPrevious, getCharacterIndexes } from './utils';

export function matchingSelect(startChar: string, endChar: string, outer: boolean = false) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const doc = editor.document;
    const selections = editor.selections;
    let success = false;

    editor.selections = selections.map(sel => {
        // Copy outer flag per selection to avoid cross-selection mutation
        let selectionOuter = outer;
        const { line, character } = sel.active;
        const currentLineCharIndex = getCharacterIndexes(doc, line, startChar);

        let startPos: vscode.Position | undefined = findPrevious(doc, line, startChar, character - 1, endChar);

        // If findPrevious failed, find the closest start bracket before cursor (same line)
        if (!startPos && currentLineCharIndex.length > 0) {
            const startBeforeCursor = currentLineCharIndex.reverse().find(pos => pos <= character);
            if (startBeforeCursor !== undefined) {
                startPos = new vscode.Position(line, startBeforeCursor);
            }
        }
        if (!startPos) { return sel; }

        let endPos: vscode.Position | undefined = findNext(doc, startPos.line, endChar, startPos.character + 1, startChar);

        if (startPos && endPos) {
            success = true;
            // Automatically grow to outer selection
            if (!selectionOuter && endPos &&
                startPos.isEqual(sel.anchor) &&
                new vscode.Position(endPos.line, endPos.character - 1).isEqual(sel.end)) {
                selectionOuter = true;
            }
            const offset = selectionOuter ? 1 : 0;
            startPos = new vscode.Position(startPos.line, startPos.character - offset);
            endPos = new vscode.Position(endPos.line, endPos.character - 1 + offset);
            return new vscode.Selection(startPos, endPos);
        }
        return sel;
    });
    if (success && startChar === '<') {
        vscode.commands.executeCommand('editor.action.addSelectionToNextFindMatch');
    }
}
