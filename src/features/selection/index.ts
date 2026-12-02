import * as vscode from 'vscode';
import { autoSelectDelimiter } from './autoSelectDelimiter';
import { autoSelectQuote } from './autoSelectQuote';
import { matchingSelect } from './matchingSelect';
import { selectEitherQuote, switchQuotes } from './quoteActions';
import { singleSelect } from './singleSelect';
import { createToggleQuotes } from './toggleQuotes';

export function registerSelectionFeatures(context: vscode.ExtensionContext) {
    const toggleQuotes = createToggleQuotes();

    const commands: ReadonlyArray<readonly [string, () => unknown]> = [
        ['extension.selectDoubleQuote', () => singleSelect('"')],
        ['extension.selectSingleQuote', () => singleSelect("'")],
        ['extension.autoSelectQuote', autoSelectQuote],
        ['extension.autoSelectDelimiter', autoSelectDelimiter],
        ['extension.selectEitherQuote', selectEitherQuote],
        ['extension.switchQuotes', switchQuotes],
        ['extension.toggleQuotes', toggleQuotes.execute],
        ['extension.selectBackTick', () => singleSelect('`', false, true)],
        ['extension.selectParenthesis', () => matchingSelect('(', ')', false)],
        ['extension.selectSquareBrackets', () => matchingSelect('[', ']', false)],
        ['extension.selectCurlyBrackets', () => matchingSelect('{', '}', false)],
        ['extension.selectParenthesisOuter', () => matchingSelect('(', ')', true)],
        ['extension.selectSquareBracketsOuter', () => matchingSelect('[', ']', true)],
        ['extension.selectCurlyBracketsOuter', () => matchingSelect('{', '}', true)],
        ['extension.selectAngleBrackets', () => matchingSelect('<', '>', false)],
        ['extension.selectInTag', () => matchingSelect('>', '<', false)],
    ];

    context.subscriptions.push(
        toggleQuotes,
        ...commands.map(([id, handler]) => vscode.commands.registerCommand(id, handler)),
    );
}
