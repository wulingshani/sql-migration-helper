# 贡献指南

感谢你对 SQL Migration Helper 的兴趣！

## 开发环境

### 前置要求

- Node.js >= 18
- VS Code >= 1.75.0
- Git

### 克隆和启动

```bash
git clone https://github.com/wulingshani/sql-migration-helper.git
cd sql-migration-helper
npm install
npm run compile
```

### 调试

1. 用 VS Code 打开项目根目录
2. 按 **F5** 启动扩展开发主机
3. 新窗口中右键任意文件夹测试功能

改了代码后在新窗口按 `Ctrl+R` 重载。

### 项目结构

```
src/
├── extension.ts       # 入口，注册命令和菜单处理
└── templates.ts       # 5 种方言 × 5 种类型的模板
```

## 贡献类型

### 新增模板类型

1. 在 `src/templates.ts` 的 `TemplateType` 增加类型
2. 在 `TEMPLATE_TYPES` 数组中添加 meta 信息
3. 在每种方言的 `TEMPLATES[dialect]` 中添加对应模板
4. 在 `package.json` 中注册新命令 ID 和菜单项
5. 更新 README 和 CHANGELOG

### 新增数据库方言

1. 在 `src/templates.ts` 的 `SqlDialect` 加新方言
2. 添加完整的 `TEMPLATES[newDialect]` 对象
3. 在 `src/extension.ts` 的 `DIALECTS` 数组加入
4. `package.json` 新增该方言的 submenu 和命令
5. 务必遵循**该方言的官方语法规范**，不确定的地方查官方文档

### 修复模板中的语法错误

欢迎！请在 PR 中：
- 注明是哪个方言 + 哪个类型
- 给出官方文档链接作为证据

## 提交规范

使用 [Conventional Commits](https://www.conventionalcommits.org/)：

```
feat: 新增 PostgreSQL 视图模板
fix: 修复 SQLite 改字段模板丢失 COMMIT
docs: 更新 README 使用示例
chore: 升级依赖
```

## 发布流程（仅维护者）

```bash
# 1. 更新 CHANGELOG.md
# 2. 提交代码
git add .
git commit -m "chore: release vX.Y.Z"

# 3. 打包发布
vsce publish patch   # 或 minor / major
# 会自动 bump package.json 的 version 并发布

# 4. 推送 tag
git push && git push --tags
```

## 问题反馈

- **Bug**：[GitHub Issues](https://github.com/wulingshani/sql-migration-helper/issues) 附复现步骤
- **Feature Request**：也在 Issues，用 `enhancement` 标签

## License

贡献的代码将自动按 [MIT License](./LICENSE) 授权。
