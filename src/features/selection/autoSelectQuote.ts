import * as vscode from 'vscode';

export function autoSelectQuote() {
    const quoteChars = ["'", '"', '`'];

    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const doc = editor.document;
    const selections = editor.selections;

    editor.selections = selections.map(sel => {
        const { line, character } = sel.active;

        // select next quote if quote is selected
        {
            const prevChar = doc.lineAt(sel.anchor.line).text[Math.max(sel.anchor.character - 1, 0)];
            const nextChar = doc.lineAt(sel.end.line).text[Math.min(sel.end.character, doc.lineAt(sel.end.line).text.length - 1)];

            for (const quoteChar of quoteChars) {
                if (prevChar === quoteChar && nextChar === quoteChar) {
                    const nextSelection = selectNextQuote(doc, line, sel.end.character + 1, quoteChars);
                    if (nextSelection) { return nextSelection; }
                    break;
                }
            }
        }

        // select inside quote if inside quote
        {
            const text = doc.lineAt(line).text;
            let quoteMaps = quoteChars.map(char => {
                return { char, beforeCount: 0, start: -1, end: -1 };
            });

            for (let i = character - 1; i > -1; i--) {
                const c = text[i];
                for (const m of quoteMaps) {
                    if (c !== m.char) { continue; }
                    m.beforeCount++;
                    if (m.start === -1) { m.start = i; }
                }
            }

            quoteMaps = quoteMaps.filter(m => m.beforeCount % 2 === 1);

            for (let i = character; i < text.length; i++) {
                const c = text[i];
                let matched = false;
                for (const m of quoteMaps) {
                    if (c !== m.char) { continue; }
                    m.end = i;
                    matched = true;
                }
                if (matched) { break; }
            }

            const quoteMatch = quoteMaps.sort((a, b) => b.start - a.start)
                .find(m => m.start !== -1 && m.end !== -1);

            if (quoteMatch) {
                const startPos = new vscode.Position(line, quoteMatch.start + 1);
                const endPos = new vscode.Position(line, quoteMatch.end);
                return new vscode.Selection(startPos, endPos);
            }
        }

        // select next quote
        {
            const nextSelection = selectNextQuote(doc, line, character, quoteChars);
            if (nextSelection) { return nextSelection; }
        }

        return sel;
    });

    editor.revealRange(editor.selections[0]);
}

function selectNextQuote(
    doc: vscode.TextDocument,
    line: number,
    position: number,
    quoteChars: string[]
): vscode.Selection | undefined {

    let currentLine = line;
    let searchDownCharacter = position;

    do {
        const currentText = doc.lineAt(currentLine).text;

        for (; searchDownCharacter < currentText.length; searchDownCharacter++) {
            const c = currentText[searchDownCharacter];

            for (const quoteChar of quoteChars) {
                if (c !== quoteChar) { continue; }

                for (let i = searchDownCharacter + 1; i < currentText.length; i++) {
                    if (currentText[i] === quoteChar) {
                        const startPos = new vscode.Position(currentLine, searchDownCharacter + 1);
                        const endPos = new vscode.Position(currentLine, i);
                        return new vscode.Selection(startPos, endPos);
                    }
                }
            }
        }
        currentLine++;
        searchDownCharacter = 0;
    }
    while (currentLine < doc.lineCount);

    return undefined;
}
