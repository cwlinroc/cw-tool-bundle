import * as vscode from 'vscode';
import { autoSelectDelimiter } from './autoSelectDelimiter';
import { autoSelectQuote } from './autoSelectQuote';
import { matchingSelect } from './matchingSelect';
import { selectEitherQuote, switchQuotes } from './quoteActions';
import { singleSelect } from './singleSelect';

export function registerSelectionFeatures(context: vscode.ExtensionContext) {
    const { subscriptions } = context;

    subscriptions.push(vscode.commands.registerCommand('extension.selectDoubleQuote', () => singleSelect('"')));
    subscriptions.push(vscode.commands.registerCommand('extension.selectSingleQuote', () => singleSelect("'")));
    subscriptions.push(vscode.commands.registerCommand('extension.autoSelectQuote', autoSelectQuote));
    subscriptions.push(vscode.commands.registerCommand('extension.autoSelectDelimiter', autoSelectDelimiter));
    subscriptions.push(vscode.commands.registerCommand('extension.selectEitherQuote', selectEitherQuote));
    subscriptions.push(vscode.commands.registerCommand('extension.switchQuotes', switchQuotes));
    subscriptions.push(vscode.commands.registerCommand('extension.selectBackTick', () => singleSelect('`', false, true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectParenthesis', () => matchingSelect('(', ')', false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectSquareBrackets', () => matchingSelect('[', ']', false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectCurlyBrackets', () => matchingSelect('{', '}', false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectParenthesisOuter', () => matchingSelect('(', ')', true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectSquareBracketsOuter', () => matchingSelect('[', ']', true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectCurlyBracketsOuter', () => matchingSelect('{', '}', true)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectAngleBrackets', () => matchingSelect('<', '>', false)));
    subscriptions.push(vscode.commands.registerCommand('extension.selectInTag', () => matchingSelect('>', '<', false)));
}
