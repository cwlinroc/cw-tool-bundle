import * as vscode from 'vscode';

interface Delimiter {
    openChar: string;
    openLine: number;
    openIndex: number;
    openNested: number;
    closeChar: string;
    closeLine: number;
    closeIndex: number;
    closeNested: number;
}

export function autoSelectDelimiter() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const doc = editor.document;
    const selections = editor.selections;

    editor.selections = selections.map(sel => {
        const { line, character } = sel.active;

        // select outside delimiter if delimiter is selected
        {
            const delimiters = getDelimiterMap(true);

            const prevChar = doc.lineAt(sel.anchor.line).text[Math.max(sel.anchor.character - 1, 0)];
            const nextChar = doc.lineAt(sel.end.line).text[Math.min(sel.end.character, doc.lineAt(sel.end.line).text.length - 1)];

            for (const deli of delimiters) {
                if (deli.openChar === prevChar && deli.closeChar === nextChar) {
                    return new vscode.Selection(
                        new vscode.Position(sel.anchor.line, Math.max(sel.anchor.character - 1, 0)),
                        new vscode.Position(sel.end.line, Math.min(sel.end.character + 1, doc.lineAt(sel.end.line).text.length))
                    );
                }
            }
        }

        // select inside delimiter if inside delimiter (same line)
        {
            let searchUpCharacter = character - 1;
            let delimiters = getDelimiterMap(true);
            const text = doc.lineAt(line).text;

            for (; searchUpCharacter > -1; searchUpCharacter--) {
                const c = text[searchUpCharacter];
                let removeDelimiter = false;

                for (const deli of delimiters) {
                    if (c === deli.closeChar) {
                        deli.openNested++;
                    } else if (c === deli.openChar) {
                        deli.openNested--;
                        if (deli.openNested < 0) {
                            deli.openLine = line;
                            deli.openIndex = searchUpCharacter;
                            const result = findCloseDelimiter(doc, line, character, deli);

                            if (result) {
                                const startPos = new vscode.Position(result.openLine, result.openIndex + 1);
                                const endPos = new vscode.Position(result.closeLine, result.closeIndex);
                                return new vscode.Selection(startPos, endPos);
                            }
                            removeDelimiter = true;
                        }
                    }
                }

                if (removeDelimiter) {
                    delimiters = delimiters.filter(m => m.openLine === -1 && m.openIndex === -1);
                }
            }
        }

        // select next delimiter (same line)
        {
            let searchDownCharacter = character;
            let delimiters = getDelimiterMap(true);
            const text = doc.lineAt(line).text;

            for (; searchDownCharacter < text.length; searchDownCharacter++) {
                const c = text[searchDownCharacter];
                let removeDelimiter = false;

                for (const deli of delimiters) {
                    if (c === deli.closeChar) {
                        deli.openNested++;
                    } else if (c === deli.openChar) {
                        deli.openNested--;
                        if (deli.openNested < 0) {
                            deli.openLine = line;
                            deli.openIndex = searchDownCharacter;
                            const result = findCloseDelimiter(doc, line, searchDownCharacter + 1, deli);

                            if (result) {
                                const startPos = new vscode.Position(result.openLine, result.openIndex + 1);
                                const endPos = new vscode.Position(result.closeLine, result.closeIndex);
                                return new vscode.Selection(startPos, endPos);
                            }
                            removeDelimiter = true;
                        }
                    }
                }

                if (removeDelimiter) {
                    delimiters = delimiters.filter(m => m.openLine === -1 && m.openIndex === -1);
                }
            }
        }

        // select inside delimiter if inside delimiter (multi line)
        {
            let searchUpLine = line;
            let searchUpCharacter = character - 1;
            let delimiters = getDelimiterMap();

            while (searchUpLine > 0) {
                const text = doc.lineAt(searchUpLine).text;
                if (searchUpCharacter === -99) { searchUpCharacter = text.length - 1; }

                for (; searchUpCharacter > -1; searchUpCharacter--) {
                    const c = text[searchUpCharacter];
                    let removeDelimiter = false;

                    for (const deli of delimiters) {
                        if (c === deli.closeChar) {
                            deli.openNested++;
                        } else if (c === deli.openChar) {
                            deli.openNested--;
                            if (deli.openNested === -1) {
                                deli.openLine = searchUpLine;
                                deli.openIndex = searchUpCharacter;
                                const result = findCloseDelimiter(doc, line, character, deli, true);
                                if (result) {
                                    deli.closeLine = result.closeLine;
                                    deli.closeIndex = result.closeIndex;
                                    return new vscode.Selection(
                                        new vscode.Position(deli.openLine, deli.openIndex + 1),
                                        new vscode.Position(deli.closeLine, deli.closeIndex)
                                    );
                                }
                                removeDelimiter = true;
                            }
                        }
                    }

                    if (removeDelimiter) {
                        delimiters = delimiters.filter(m => m.openLine === -1 && m.openIndex === -1);
                    }
                }

                searchUpLine--;
                searchUpCharacter = -99;
            }
        }

        return sel;
    });
}

function getDelimiterMap(hasAngleBrackets: boolean = false): Delimiter[] {
    const delimiters = [
        { openChar: '{', closeChar: '}' },
        { openChar: '[', closeChar: ']' },
        { openChar: '(', closeChar: ')' }
    ];

    if (hasAngleBrackets) {
        delimiters.push({ openChar: '<', closeChar: '>' });
    }

    return delimiters.map(d => ({
        ...d,
        openLine: -1,
        openIndex: -1,
        closeLine: -1,
        closeIndex: -1,
        openNested: 0,
        closeNested: 0
    }));
}

function findCloseDelimiter(
    doc: vscode.TextDocument,
    line: number,
    position: number,
    delimiter: Delimiter,
    multiline: boolean = false
): Delimiter | undefined {
    do {
        if (line === doc.lineCount) { return undefined; }

        const text = doc.lineAt(line).text;

        for (; position < text.length; position++) {
            const c = text[position];
            if (c === delimiter.openChar) {
                delimiter.closeNested++;
            } else if (c === delimiter.closeChar) {
                delimiter.closeNested--;
                if (delimiter.closeNested < 0) {
                    delimiter.closeLine = line;
                    delimiter.closeIndex = position;
                    return delimiter;
                }
            }
        }

        line++;
        position = 0;
    } while (multiline);

    return undefined;
}
