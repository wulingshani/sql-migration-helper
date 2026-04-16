import * as vscode from 'vscode';
import * as path from 'path';
import {
  SqlDialect,
  TemplateType,
  TEMPLATE_TYPES,
  getTemplateBody,
  getDialectLabel,
} from './templates';

/**
 * 所有数据库方言
 */
const DIALECTS: SqlDialect[] = ['mysql', 'postgres', 'sqlite', 'mssql', 'oracle'];

/**
 * 需要按方言区分的模板类型（不含 blank）
 */
const DIALECT_TYPES: TemplateType[] = [
  'createTable',
  'addColumn',
  'modifyColumn',
  'addIndex',
  'insert',
];

/**
 * 生成当前时间戳：YYYYMMDDHHmmss
 */
function getTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return (
    now.getFullYear().toString() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
}

/**
 * 校验文件名是否合法
 */
function validateFilename(input: string): string | undefined {
  if (!input || input.trim().length === 0) {
    return '文件名不能为空';
  }
  // eslint-disable-next-line no-control-regex
  const invalidChars = /[<>:"|?*\x00-\x1F]/;
  if (invalidChars.test(input)) {
    return '文件名包含非法字符';
  }
  if (input.includes('/') || input.includes('\\')) {
    return '文件名不能包含路径分隔符';
  }
  return undefined;
}

/**
 * 生成 SQL 文件头部注释
 * dialect 为空时（如自定义空白模板）不输出方言行
 */
function buildHeader(
  filename: string,
  templateDesc: string,
  dialect?: SqlDialect
): string {
  const dialectLine = dialect ? `-- 方言: ${getDialectLabel(dialect)}\n` : '';
  return `-- Migration: ${filename}
-- 类型: ${templateDesc}
${dialectLine}-- 创建时间: ${new Date().toLocaleString('zh-CN')}

`;
}

/**
 * 主逻辑：创建 Migration 文件
 * - dialect 提供时插入对应方言的 snippet 模板
 * - dialect 为空时只生成头部注释（自定义空白模板）
 */
async function createMigration(
  uri: vscode.Uri | undefined,
  type: TemplateType,
  dialect?: SqlDialect
): Promise<void> {
  if (!uri || !uri.fsPath) {
    vscode.window.showErrorMessage('请在资源管理器中右键某个目录后使用此命令');
    return;
  }
  const targetDir = uri.fsPath;

  const meta = TEMPLATE_TYPES.find(t => t.type === type);
  if (!meta) {
    vscode.window.showErrorMessage(`未知的模板类型: ${type}`);
    return;
  }

  // 构造默认文件名：时间戳__建议
  const timestamp = getTimestamp();
  const suggestion = meta.nameSuggestion();
  const defaultValue = `${timestamp}__${suggestion}`;
  const selectStart = `${timestamp}__`.length;
  const selectEnd = defaultValue.length;

  const titleParts = ['新建 Migration'];
  if (dialect) titleParts.push(getDialectLabel(dialect));
  titleParts.push(meta.description);

  const input = await vscode.window.showInputBox({
    title: titleParts.join(' - '),
    prompt: `将在 ${path.basename(targetDir)}/ 下创建（自动追加 .sql）`,
    value: defaultValue,
    valueSelection: [selectStart, selectEnd],
    placeHolder: `例如: ${suggestion}`,
    validateInput: (value: string) => {
      const name = value.endsWith('.sql') ? value.slice(0, -4) : value;
      return validateFilename(name);
    },
  });

  if (input === undefined) return;

  let filename = input.trim();
  if (!filename.endsWith('.sql')) filename += '.sql';

  const targetPath = path.join(targetDir, filename);
  const targetUri = vscode.Uri.file(targetPath);

  // 同名检查
  try {
    await vscode.workspace.fs.stat(targetUri);
    const overwrite = await vscode.window.showWarningMessage(
      `文件 ${filename} 已存在，是否覆盖？`,
      { modal: true },
      '覆盖'
    );
    if (overwrite !== '覆盖') return;
  } catch {
    // 不存在 → 正常继续
  }

  // 写入头部
  const header = buildHeader(filename, meta.description, dialect);
  await vscode.workspace.fs.writeFile(targetUri, Buffer.from(header, 'utf-8'));

  // 打开并插入 snippet（自定义空白时跳过）
  const doc = await vscode.workspace.openTextDocument(targetUri);
  const editor = await vscode.window.showTextDocument(doc);

  if (dialect) {
    const body = getTemplateBody(type, dialect);
    if (body && body !== '$0') {
      const lastLine = doc.lineAt(doc.lineCount - 1);
      await editor.insertSnippet(new vscode.SnippetString(body), lastLine.range.end);
    }
  }

  const dialectTag = dialect ? ` (${getDialectLabel(dialect)})` : '';
  vscode.window.setStatusBarMessage(`✓ 已创建 ${filename}${dialectTag}`, 4000);
}

export function activate(context: vscode.ExtensionContext): void {
  // 批量注册所有「方言 × 类型」组合的命令（不含 blank）
  for (const dialect of DIALECTS) {
    for (const type of DIALECT_TYPES) {
      const cmdId = `sqlMigration.new.${dialect}.${type}`;
      context.subscriptions.push(
        vscode.commands.registerCommand(cmdId, (uri: vscode.Uri) =>
          createMigration(uri, type, dialect)
        )
      );
    }
  }

  // 自定义空白模板：不绑定方言
  context.subscriptions.push(
    vscode.commands.registerCommand('sqlMigration.new.blank', (uri: vscode.Uri) =>
      createMigration(uri, 'blank')
    )
  );
}

export function deactivate(): void {
  // no-op
}
