import * as vscode from 'vscode';
import { findNext, findPrevious, getCharacterIndexes } from './utils';

export function singleSelect(char: string, outer: boolean = false, multiline: boolean = false) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const doc = editor.document;
    const selections = editor.selections;
    editor.selections = selections.map(sel => findSingleSelect(sel, doc, char, outer, multiline));
}

export function findSingleSelect(
    sel: vscode.Selection,
    doc: vscode.TextDocument,
    char: string,
    outer?: boolean,
    multiline?: boolean
) {
    const { line, character } = sel.active;
    const matches = getCharacterIndexes(doc, line, char);
    let next = matches.find(a => a > character);
    // If cursor is past last delimiter on the line we still may need multiline scan (for backticks)
    if (next === undefined) {
        if (!multiline) { return sel; }
        // fabricate next_index pointing to last opening if possible so multiline fallback picks up
        next = matches[matches.length - 1];
    }
    let nextIndex = matches.indexOf(next!);
    let offset = outer ? char.length : 0;
    if (matches.length > 1 && matches.length % 2 === 0) {
        // Jump inside the next matching pair
        if (nextIndex % 2 !== 0) {
            nextIndex--;
        }
        // Automatically grow to outer selection
        if (!outer &&
            new vscode.Position(line, matches[nextIndex]).isEqual(sel.anchor) &&
            new vscode.Position(line, matches[nextIndex + 1] - 1).isEqual(sel.end)) {
            offset = char.length;
        }
        return new vscode.Selection(
            new vscode.Position(line, matches[nextIndex] - offset),
            new vscode.Position(line, matches[nextIndex + 1] - 1 + offset)
        );
    } else if (multiline) {
        let startPos = findPrevious(doc, line, char, character) || new vscode.Position(line, matches[nextIndex]);
        if (!startPos) { return sel; }
        let endPos: vscode.Position | undefined = findNext(doc, startPos.line, char, startPos.character + 1);
        // Automatically grow to outer selection
        if (!outer && endPos &&
            startPos.isEqual(sel.anchor) &&
            new vscode.Position(endPos.line, endPos.character - 1).isEqual(sel.end)) {
            offset = char.length;
        }
        if (startPos && endPos) {
            startPos = new vscode.Position(startPos.line, startPos.character - offset);
            endPos = new vscode.Position(endPos.line, endPos.character - 1 + offset);
            return new vscode.Selection(startPos, endPos);
        }
    }
    return sel;
}
