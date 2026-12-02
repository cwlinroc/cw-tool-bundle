import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
    vscode.window.showInformationMessage('Start all tests.');

    test('Extension activation', async () => {
        const extensionId = 'cwlinroc.cw-tool-bundle';
        const extension = vscode.extensions.getExtension(extensionId);

        assert.ok(extension, 'Extension should be found');
        await extension.activate();
        assert.ok(extension.isActive, 'Extension should be activated');
    });

    test('Extension commands are registered', async () => {
        const commands = await vscode.commands.getCommands(true);
        const extensionCommands = [
            'extension.selectSingleQuote',
            'extension.selectDoubleQuote',
            'extension.selectBackTick',
            'extension.selectEitherQuote',
            'extension.selectParenthesis',
            'extension.selectSquareBrackets',
            'extension.selectCurlyBrackets',
            'extension.selectAngleBrackets',
            'extension.selectParenthesisOuter',
            'extension.selectSquareBracketsOuter',
            'extension.selectCurlyBracketsOuter',
            'extension.switchQuotes',
            'extension.toggleQuotes',
            'extension.selectInTag',
            'extension.autoSelectQuote',
            'extension.autoSelectDelimiter'
        ];

        for (const command of extensionCommands) {
            assert.ok(commands.includes(command), `Command ${command} should be registered`);
        }
    });
});
