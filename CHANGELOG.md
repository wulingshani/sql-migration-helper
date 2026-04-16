# Changelog

所有版本的重要变更都会记录在此文件中。

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.2.0] - 2026-04-16

### 新增

- **三级右键菜单**：新建 Migration ▸ 数据库方言 ▸ SQL 类型
- 支持 **5 种数据库方言**：MySQL / MariaDB、PostgreSQL、SQLite、SQL Server、Oracle
- **5 种 SQL 类型模板**：建表 / 加字段 / 改字段 / 加索引 / 插数据
- **自定义空白模板**（二级菜单直达）
- **Snippet 占位符**：按 Tab 跳转填空
- 每种方言的模板严格遵循对应 SQL 规范：
  - MySQL: `INSERT IGNORE` / `ENGINE=InnoDB` / 内联 `COMMENT`
  - PostgreSQL: `ON CONFLICT` / `BIGSERIAL` / 独立 `COMMENT ON`
  - SQLite: 改字段用"重建表"流程 / `INSERT OR IGNORE`
  - SQL Server: `IF NOT EXISTS` 幂等包裹 / T-SQL `GO` 批处理
  - Oracle: PL/SQL 块 / `MERGE INTO`
- 命令面板 (`Ctrl+Shift+P`) 中所有命令按方言分组

### 变更

- 插件正式更名为 **SQL Migration Helper**
- 命令 ID 前缀统一为 `sqlMigration.*`

## [0.1.0] - 2026-04-16

### 新增

- 初始版本
- 右键文件夹创建带时间戳的 SQL 迁移文件
- 自动追加 `.sql` 后缀
- 同名文件覆盖提示
