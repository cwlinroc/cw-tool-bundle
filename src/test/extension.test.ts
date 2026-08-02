import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
    vscode.window.showInformationMessage('Start all tests.');

    test('Extension activation', async () => {
        const extensionId = 'undefined_publisher.cw-tool-bundle';
        const extension = vscode.extensions.getExtension(extensionId);
        
        if (extension) {
            await extension.activate();
            assert.ok(extension.isActive, 'Extension should be activated');
        } else {
            console.log('Extension not found during test');
        }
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
            'extension.selectInTag',
            'extension.autoSelectQuote',
            'extension.autoSelectDelimiter'
        ];

        for (const command of extensionCommands) {
            assert.ok(commands.includes(command), `Command ${command} should be registered`);
        }
    });
});