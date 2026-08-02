import * as vscode from 'vscode';

let statusItem: vscode.StatusBarItem | undefined;
let interval: NodeJS.Timeout | undefined;

function formatNow(): string {
    const now = new Date();
    const hh = now.getHours().toString().padStart(2, '0');
    const mm = now.getMinutes().toString().padStart(2, '0');
    return `${hh}:${mm}`;
}

function scheduleUpdate() {
    if (!statusItem) { return; }
    statusItem.text = formatNow();
    statusItem.tooltip = 'Current time';
    statusItem.show();
}

export function registerStatusBarTime(context: vscode.ExtensionContext) {
    statusItem = vscode.window.createStatusBarItem('cw-tool-bundle.statusBarTime', vscode.StatusBarAlignment.Right, -100);
    context.subscriptions.push(statusItem);

    scheduleUpdate();

    // Clear existing interval if reloaded (dev watch) to prevent stacking
    if (interval) { clearInterval(interval); }

    // Update exactly at the start of next minute, then every minute
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    const timeout = setTimeout(() => {
        scheduleUpdate();
        interval = setInterval(scheduleUpdate, 60 * 1000);
    }, Math.max(0, msUntilNextMinute));
    context.subscriptions.push({ dispose: () => clearTimeout(timeout) });

    context.subscriptions.push({
        dispose: () => {
            if (interval) {
                clearInterval(interval);
                interval = undefined;
            }
        }
    });
}

