import * as vscode from 'vscode';

const NAMESPACE = 'explorer-gitignore';
const CONFIG_SECTION = 'explorer';
const CONFIG_KEY = 'excludeGitIgnore';

export function registerToggleGitFeatures(context: vscode.ExtensionContext) {
    const { subscriptions } = context;

    const setContext = (state: boolean | undefined) => {
        vscode.commands.executeCommand('setContext', `${NAMESPACE}.hidden`, state);
    };

    const toggleCommand = vscode.commands.registerCommand(`${NAMESPACE}.toggle`, (explicitValue?: boolean) => {
        const config = vscode.workspace.getConfiguration(CONFIG_SECTION);

        const inspected = config.inspect<boolean>(CONFIG_KEY);
        const isGlobal = inspected?.workspaceValue === undefined;

        let newValue: boolean | undefined = explicitValue;

        if (newValue === undefined) {
            const current = config.get<boolean>(CONFIG_KEY);
            newValue = current ? false : true;
        }

        if (!newValue && isGlobal) {
            newValue = undefined;
        }

        config.update(CONFIG_KEY, newValue, isGlobal).then(() => {
            setContext(newValue);
        });
    });

    const hideCommand = vscode.commands.registerCommand(`${NAMESPACE}.hide`, () => {
        vscode.commands.executeCommand(`${NAMESPACE}.toggle`, true);
    });

    const showCommand = vscode.commands.registerCommand(`${NAMESPACE}.show`, () => {
        vscode.commands.executeCommand(`${NAMESPACE}.toggle`, false);
    });

    const initialConfig = vscode.workspace.getConfiguration(CONFIG_SECTION);
    setContext(initialConfig.get<boolean>(CONFIG_KEY));

    const configListener = vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration(`${CONFIG_SECTION}.${CONFIG_KEY}`)) {
            const latest = vscode.workspace.getConfiguration(CONFIG_SECTION).get<boolean>(CONFIG_KEY);
            setContext(latest);
        }
    });

    subscriptions.push(toggleCommand, hideCommand, showCommand, configListener);
}

