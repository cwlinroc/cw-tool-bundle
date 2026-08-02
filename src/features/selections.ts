import * as vscode from 'vscode';

export function registerSelectionFeatures(context: vscode.ExtensionContext) {

    const { subscriptions } = context;

    subscriptions.push(vscode.commands.registerCommand('extension.selectDoubleQuote', () => singleSelect('"')));
    subscriptions.push(vscode.commands.registerCommand('extension.selectSingleQuote', () => singleSelect("'")));
    subscriptions.push(vscode.commands.registerCommand('extension.autoSelectQuote', autoSelectQuote));
    subscriptions.push(vscode.commands.registerCommand('extension.autoSelectDelimiter', autoSelectDelimiter));
    subscriptions.push(vscode.commands.registerCommand('extension.selectEitherQuote', selectEitherQuote));
    subscriptions.push(vscode.commands.registerCommand('extension.switchQuotes', switchQuotes));
    subscriptions.push(vscode.commands.registerCommand('extension.selectBackTick', () => singleSelect("`", false, true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectParenthesis', () => matchingSelect("(", ")", false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectSquareBrackets', () => matchingSelect("[", "]", false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectCurlyBrackets', () => matchingSelect("{", "}", false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectParenthesisOuter', () => matchingSelect("(", ")", true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectSquareBracketsOuter', () => matchingSelect("[", "]", true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectCurlyBracketsOuter', () => matchingSelect("{", "}", true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectAngleBrackets', () => matchingSelect("<", ">", false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectInTag', () => matchingSelect(">", "<", false)));
}



function _createPosition(line: number, character: number): vscode.Position {
    return new vscode.Position(line, Math.max(0, character));
}

function _createSelection(start: vscode.Position, end: vscode.Position): vscode.Selection {
    return new vscode.Selection(start, end);
}

 function singleSelect(char: string, outer: boolean = false, multiline: boolean = false) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; };
    const doc = editor.document;
    const selections = editor.selections;
    editor.selections = selections.map(sel => _findSingleSelect(sel, doc, char, outer, multiline));
}

function _findSingleSelect(sel: vscode.Selection
    , doc: vscode.TextDocument
    , char: string
    , outer?: boolean
    , multiline?: boolean) {
    const { line, character } = sel.active;
    const matches = _getCharacterIndexes(doc, line, char);
    let next = matches.find(a => a > character);
    // If cursor is past last delimiter on the line we still may need multiline scan (for backticks)
    if (next === undefined) {
        if (!multiline) { return sel; }
        // fabricate next_index pointing to last opening if possible so multiline fallback picks up
        next = matches[matches.length - 1];
    }
    let next_index = matches.indexOf(next!);
    let offset = outer ? char.length : 0;
    if (matches.length > 1 && matches.length % 2 === 0) {
        // Jump inside the next matching pair
        if (next_index % 2 !== 0) {
            next_index--;
        }
        //Automatically grow to outer selection
        if (!outer &&
            new vscode.Position(line, matches[next_index]).isEqual(sel.anchor) &&
            new vscode.Position(line, matches[next_index + 1] - 1).isEqual(sel.end)) {
            offset = char.length;
        }
        return new vscode.Selection(
            new vscode.Position(line, matches[next_index] - offset),
            new vscode.Position(line, matches[next_index + 1] - 1 + offset)
        );
    } else if (multiline) {
        let start_pos = _findPrevious(doc, line, char, character) || new vscode.Position(line, matches[next_index]);
        if (!start_pos) { return sel; };
        let end_pos: vscode.Position | undefined = _findNext(doc, start_pos.line, char, start_pos.character + 1);
        //Automatically grow to outer selection
        if (!outer && end_pos &&
            start_pos.isEqual(sel.anchor) &&
            new vscode.Position(end_pos.line, end_pos.character - 1).isEqual(sel.end)) {
            offset = char.length;
        }
        if (start_pos && end_pos) {
            start_pos = new vscode.Position(start_pos.line, start_pos.character - offset);
            end_pos = new vscode.Position(end_pos.line, end_pos.character - 1 + offset);
            return new vscode.Selection(start_pos, end_pos);
        }
    }
    return sel;
}

function _getSwitchables() {
    const includeBackTicks = vscode.workspace.getConfiguration('quick-select').get<boolean>('includeBackticks');
    return ['"', "'"].concat(includeBackTicks ? ['`'] : []);
}

 function selectEitherQuote() {
    const switchables = _getSwitchables();
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; };
    const doc = editor.document;
    const sel = editor.selections;
    editor.selections = sel.map((s: vscode.Selection) => {
        const selections = switchables.map(char => _findSingleSelect(s, doc, char, false, false))
            .filter(sel => sel !== s)
            .filter(sel => sel.start.isBeforeOrEqual(s.start) && sel.end.isAfterOrEqual(s.end))
            .sort((a, b) => a.start.isBefore(b.start) ? 1 : -1);
        if (selections.length > 0) {
            return selections[0];
        }
        return s;
    });
}


function _charRange(p: vscode.Position) {
    const end_pos = _createPosition(p.line, p.character + 1);
    return _createSelection(p, end_pos);
}

 function switchQuotes() {
    const switchables = _getSwitchables();
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; };
    const original_sel = editor.selections; // preserve original selection for UX
    selectEitherQuote();
    if (!editor) { return; };
    const doc = editor.document;
    const sel = editor.selections;
    const batchEdit = new vscode.WorkspaceEdit();

    for (const sOriginal of sel) {
        if (sOriginal.start.isEqual(sOriginal.end)) { continue; }
        // Expand selection to include quotes if the selection omitted them
        const expandStart = switchables.indexOf(doc.getText(_charRange(sOriginal.start))) === -1 ? 1 : 0;
        const expandEnd = switchables.indexOf(doc.getText(_charRange(sOriginal.end))) === -1 ? 1 : 0;
        const startPos = new vscode.Position(sOriginal.start.line, sOriginal.start.character - expandStart);
        const endPos = new vscode.Position(sOriginal.end.line, sOriginal.end.character - expandEnd);
        const s = new vscode.Selection(startPos, endPos);

        const currentQuote = doc.getText(_charRange(s.start));
        const idx = switchables.indexOf(currentQuote);
        if (idx === -1) { continue; }
        const nextQuote = switchables[(idx + 1) % switchables.length];
        batchEdit.replace(doc.uri, _charRange(s.start), nextQuote);
        batchEdit.replace(doc.uri, _charRange(s.end), nextQuote);
    }

    if (batchEdit.size > 0) {
        vscode.workspace.applyEdit(batchEdit);
    }
    // restore original selection range(s)
    editor.selections = original_sel;
}

 function matchingSelect(start_char: string, end_char: string, outer: boolean = false) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; };
    const doc = editor.document;
    const selections = editor.selections;
    let success = false;

    editor.selections = selections.map(sel => {
        // Copy outer flag per selection to avoid cross-selection mutation
        let selectionOuter = outer;
        const { line, character } = sel.active;
        const currentLineCharIndex = _getCharacterIndexes(doc, line, start_char);

        let start_pos: vscode.Position | undefined = _findPrevious(doc, line, start_char, character - 1, end_char);

        // If findPrevious failed, find the closest start bracket before cursor (same line)
        if (!start_pos && currentLineCharIndex.length > 0) {
            const startBeforeCursor = currentLineCharIndex.reverse().find(pos => pos <= character);
            if (startBeforeCursor !== undefined) {
                start_pos = new vscode.Position(line, startBeforeCursor);
            }
        }
        if (!start_pos) { return sel; };

        let end_pos: vscode.Position | undefined = _findNext(doc, start_pos.line, end_char, start_pos.character + 1, start_char);

        if (start_pos && end_pos) {
            success = true;
            //Automatically grow to outer selection
            if (!selectionOuter && end_pos &&
                start_pos.isEqual(sel.anchor) &&
                new vscode.Position(end_pos.line, end_pos.character - 1).isEqual(sel.end)) {
                selectionOuter = true;
            }
            const offset = selectionOuter ? 1 : 0;
            start_pos = new vscode.Position(start_pos.line, start_pos.character - offset);
            end_pos = new vscode.Position(end_pos.line, end_pos.character - 1 + offset);
            return new vscode.Selection(start_pos, end_pos);
        }
        return sel;
    });
    if (success && start_char === "<") {
        vscode.commands.executeCommand("editor.action.addSelectionToNextFindMatch");
    }
}

function _getCharacterIndexes(doc: vscode.TextDocument,
    line: number,
    char: string)
    : Array<number> {
    const text = doc.lineAt(line).text;
    const indexes: number[] = [];
    for (let i = 0; i < text.length; i++) {
        if (text[i] === char) {
            indexes.push(i + 1);
        }
    }
    return indexes;
}

function _findPrevious(doc: vscode.TextDocument,
    line: number,
    char: string,
    start_index?: number,
    nest_char?: string,
    nested: number = 0)
    : vscode.Position | undefined {
    if (line === -1) { return undefined; };
    if (start_index === undefined) { start_index = doc.lineAt(line).text.length; }

    let nestedCounter = nested;
    const text = doc.lineAt(line).text;

    for (let i = start_index; i > -1; i--) {
        const c = text[i];
        if (nest_char && c === nest_char) {
            nestedCounter++;
        }
        else if (c === char) {
            nestedCounter--;
            if (nestedCounter < 0) {
                return new vscode.Position(line, i + 1);
            }
        }
    }

    return _findPrevious(doc, line - 1, char, undefined, nest_char, nestedCounter);
}


function _findNext(doc: vscode.TextDocument,
    line: number,
    char: string,
    start_index: number = 0,
    nest_char?: string,
    nested: number = 0)
    : vscode.Position | undefined {
    if (line === doc.lineCount) { return undefined; };

    let nestedCounter = nested;
    const text = doc.lineAt(line).text;

    for (let i = start_index; i < text.length; i++) {
        const c = text[i];
        if (nest_char && c === nest_char) {
            nestedCounter++;
        }
        else if (c === char) {
            nestedCounter--;
            if (nestedCounter < 0) {
                return new vscode.Position(line, i + 1);
            }
        }
    }

    return _findNext(doc, line + 1, char, 0, nest_char, nestedCounter);
}



//=================================================


interface delimiter {
    openChar: string,
    openLine: number,
    openIndex: number,
    openNested: number
    closeChar: string,
    closeLine: number,
    closeIndex: number,
    closeNested: number
}

 function autoSelectQuote() {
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
                    const nextSelection = _selectNextQuote(doc, line, sel.end.character + 1, quoteChars);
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
            const nextSelection = _selectNextQuote(doc, line, character, quoteChars);
            if (nextSelection) { return nextSelection; }
        }

        return sel;
    });

    editor.revealRange(editor.selections[0]);
}

function _selectNextQuote(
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




 function autoSelectDelimiter() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }
    const doc = editor.document;
    const selections = editor.selections;

    editor.selections = selections.map(sel => {
        const { line, character } = sel.active;

        // select outside delimiter if delimiter is selected
        {
            const delimiters = _getDelimiterMap(true);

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
            let delimiters = _getDelimiterMap(true);
            const text = doc.lineAt(line).text;

            for (; searchUpCharacter > -1; searchUpCharacter--) {
                const c = text[searchUpCharacter];
                let removeDelimiter = false;

                for (const deli of delimiters) {
                    if (c === deli.closeChar) {
                        deli.openNested++;
                    }
                    else if (c === deli.openChar) {
                        deli.openNested--;
                        if (deli.openNested < 0) {
                            deli.openLine = line;
                            deli.openIndex = searchUpCharacter;
                            const result = _findCloseDelimiter(doc, line, character, deli);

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
            let delimiters = _getDelimiterMap(true);
            const text = doc.lineAt(line).text;

            for (; searchDownCharacter < text.length; searchDownCharacter++) {
                const c = text[searchDownCharacter];
                let removeDelimiter = false;

                for (const deli of delimiters) {
                    if (c === deli.closeChar) {
                        deli.openNested++;
                    }
                    else if (c === deli.openChar) {
                        deli.openNested--;
                        if (deli.openNested < 0) {
                            deli.openLine = line;
                            deli.openIndex = searchDownCharacter;
                            const result = _findCloseDelimiter(doc, line, searchDownCharacter + 1, deli);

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
            let delimiters = _getDelimiterMap();

            while (searchUpLine > 0) {
                const text = doc.lineAt(searchUpLine).text;
                if (searchUpCharacter === -99) { searchUpCharacter = text.length - 1; }

                for (; searchUpCharacter > -1; searchUpCharacter--) {
                    const c = text[searchUpCharacter];
                    let removeDelimiter = false;

                    for (const deli of delimiters) {
                        if (c === deli.closeChar) {
                            deli.openNested++;
                        }
                        else if (c === deli.openChar) {
                            deli.openNested--;
                            if (deli.openNested === -1) {
                                deli.openLine = searchUpLine;
                                deli.openIndex = searchUpCharacter;
                                const result = _findCloseDelimiter(doc, line, character, deli, true);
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

function _getDelimiterMap(hasAngleBrackets: boolean = false): delimiter[] {

    const delimiters = [
        { openChar: "{", closeChar: "}" },
        { openChar: "[", closeChar: "]" },
        { openChar: "(", closeChar: ")" }
    ];

    if (hasAngleBrackets) {
        delimiters.push({ openChar: "<", closeChar: ">" });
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

function _findCloseDelimiter(
    doc: vscode.TextDocument,
    line: number,
    position: number,
    delimiter: delimiter,
    multiline: boolean = false
): delimiter | undefined {

    do {
        if (line === doc.lineCount) { return undefined; }

        const text = doc.lineAt(line).text;

        for (; position < text.length; position++) {
            const c = text[position];
            if (c === delimiter.openChar) {
                delimiter.closeNested++;
            }
            else if (c === delimiter.closeChar) {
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

