# A vscode extension tool set for personal use

for more customization and self-learning purposes.

## Toggle surrounding quotes

Run **Quick Select: Toggle surrounding quotes** (`extension.toggleQuotes`) with
a single selection covering exactly the contents of a matched pair of single
quotes, double quotes, or backticks. A caret between an empty pair also works.
The command removes only the delimiters and keeps the content selected. Run it
again to put the original delimiters back, as long as you haven't moved the
selection, edited that document, switched editors, or left the VS Code window.
Backticks can span lines and respect `quick-select.includeBackticks`.
Like the quote selection commands, this matches literal delimiters rather than
parsing the document's programming language.

## inspired or forked from these extensions

- [vscode-toggle-explorer-gitignore](https://github.com/timgthomas/vscode-toggle-explorer-gitignore)
- [vscode-quick-select](https://github.com/dbankier/vscode-quick-select)
- [DateTime](https://github.com/rid9/DateTime)

## todo list

- [multi-command](https://github.com/ryuta46/vscode-multi-command)
- [center-editor-window](https://github.com/kaiwood/vscode-center-editor-window/blob/master/src/extension.ts)
