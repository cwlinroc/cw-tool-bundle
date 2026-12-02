import * as vscode from 'vscode';
import { findSingleSelect } from './singleSelect';
import { charRange } from './utils';

export function getSwitchables() {
    const includeBackTicks = vscode.workspace.getConfiguration('quick-select').get<boolean>('includeBackticks');
    return ['"', "'"].concat(includeBackTicks ? ['`'] : []);
}

export function selectEitherQuote() {
    const switchables = getSwitchables();
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const doc = editor.document;
    const sel = editor.selections;
    editor.selections = sel.map((s: vscode.Selection) => {
        const selections = switchables.map(char => findSingleSelect(s, doc, char, false, false))
            .filter(selected => selected !== s)
            .filter(selected => selected.start.isBeforeOrEqual(s.start) && selected.end.isAfterOrEqual(s.end))
            .sort((a, b) => a.start.isBefore(b.start) ? 1 : -1);
        if (selections.length > 0) {
            return selections[0];
        }
        return s;
    });
}

export function switchQuotes() {
    const switchables = getSwitchables();
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const originalSel = editor.selections; // preserve original selection for UX
    selectEitherQuote();
    if (!editor) { return; }
    const doc = editor.document;
    const sel = editor.selections;
    const batchEdit = new vscode.WorkspaceEdit();

    for (const sOriginal of sel) {
        if (sOriginal.start.isEqual(sOriginal.end)) { continue; }
        // Expand selection to include quotes if the selection omitted them
        const expandStart = switchables.indexOf(doc.getText(charRange(sOriginal.start))) === -1 ? 1 : 0;
        const expandEnd = switchables.indexOf(doc.getText(charRange(sOriginal.end))) === -1 ? 1 : 0;
        const startPos = new vscode.Position(sOriginal.start.line, sOriginal.start.character - expandStart);
        const endPos = new vscode.Position(sOriginal.end.line, sOriginal.end.character - expandEnd);
        const s = new vscode.Selection(startPos, endPos);

        const currentQuote = doc.getText(charRange(s.start));
        const idx = switchables.indexOf(currentQuote);
        if (idx === -1) { continue; }
        const nextQuote = switchables[(idx + 1) % switchables.length];
        batchEdit.replace(doc.uri, charRange(s.start), nextQuote);
        batchEdit.replace(doc.uri, charRange(s.end), nextQuote);
    }

    if (batchEdit.size > 0) {
        vscode.workspace.applyEdit(batchEdit);
    }
    // restore original selection range(s)
    editor.selections = originalSel;
}
