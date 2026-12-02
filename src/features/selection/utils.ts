import * as vscode from 'vscode';

export function createPosition(line: number, character: number): vscode.Position {
    return new vscode.Position(line, Math.max(0, character));
}

export function createSelection(start: vscode.Position, end: vscode.Position): vscode.Selection {
    return new vscode.Selection(start, end);
}

export function charRange(p: vscode.Position): vscode.Selection {
    const endPos = createPosition(p.line, p.character + 1);
    return createSelection(p, endPos);
}

export function getCharacterIndexes(
    doc: vscode.TextDocument,
    line: number,
    char: string
): Array<number> {
    const text = doc.lineAt(line).text;
    const indexes: number[] = [];
    for (let i = 0; i < text.length; i++) {
        if (text[i] === char) {
            indexes.push(i + 1);
        }
    }
    return indexes;
}

export function findPrevious(
    doc: vscode.TextDocument,
    line: number,
    char: string,
    startIndex?: number,
    nestChar?: string,
    nested: number = 0
): vscode.Position | undefined {
    if (line === -1) { return undefined; }
    if (startIndex === undefined) { startIndex = doc.lineAt(line).text.length; }

    let nestedCounter = nested;
    const text = doc.lineAt(line).text;

    for (let i = startIndex; i > -1; i--) {
        const c = text[i];
        if (nestChar && c === nestChar) {
            nestedCounter++;
        } else if (c === char) {
            nestedCounter--;
            if (nestedCounter < 0) {
                return new vscode.Position(line, i + 1);
            }
        }
    }

    return findPrevious(doc, line - 1, char, undefined, nestChar, nestedCounter);
}

export function findNext(
    doc: vscode.TextDocument,
    line: number,
    char: string,
    startIndex: number = 0,
    nestChar?: string,
    nested: number = 0
): vscode.Position | undefined {
    if (line === doc.lineCount) { return undefined; }

    let nestedCounter = nested;
    const text = doc.lineAt(line).text;

    for (let i = startIndex; i < text.length; i++) {
        const c = text[i];
        if (nestChar && c === nestChar) {
            nestedCounter++;
        } else if (c === char) {
            nestedCounter--;
            if (nestedCounter < 0) {
                return new vscode.Position(line, i + 1);
            }
        }
    }

    return findNext(doc, line + 1, char, 0, nestChar, nestedCounter);
}
