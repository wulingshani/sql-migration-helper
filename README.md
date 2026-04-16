# SQL Migration Helper

> 右键快速创建带时间戳的 SQL 迁移文件，支持 5 种主流数据库方言模板。

[![Version](https://img.shields.io/visual-studio-marketplace/v/wulingshan.sql-migration-helper)](https://marketplace.visualstudio.com/items?itemName=wulingshan.sql-migration-helper)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/wulingshan.sql-migration-helper)](https://marketplace.visualstudio.com/items?itemName=wulingshan.sql-migration-helper)
[![Rating](https://img.shields.io/visual-studio-marketplace/r/wulingshan.sql-migration-helper)](https://marketplace.visualstudio.com/items?itemName=wulingshan.sql-migration-helper)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**不再手敲时间戳、不再记各方言语法差异** —— 类似 Flyway / Liquibase 的文件命名约定，零配置集成到任何项目的 migration 目录。

## ✨ 功能亮点

- 📁 **一键创建** — 右键任意文件夹，弹出菜单选方言和类型
- ⏱️ **自动时间戳** — 文件名格式 `YYYYMMDDHHmmss__description.sql`，避免多人开发版本号冲突
- 🗂️ **三级菜单** — 新建 Migration ▸ 数据库方言 ▸ SQL 操作类型
- 🎯 **5 种方言专属模板**，严格遵循对应 SQL 规范：
  - **MySQL / MariaDB** — `INSERT IGNORE` / `ENGINE=InnoDB` / 内联 `COMMENT`
  - **PostgreSQL** — `ON CONFLICT` / `BIGSERIAL` / 独立 `COMMENT ON`
  - **SQLite** — 改字段使用"重建表"标准流程 / `INSERT OR IGNORE`
  - **SQL Server** — `IF NOT EXISTS` 幂等包裹 / T-SQL `GO` 批处理
  - **Oracle** — PL/SQL 块 / `MERGE INTO` 幂等插入
- 🔧 **Snippet 占位符** — 按 `Tab` 跳转填空，快速完成 SQL
- 📝 **自定义空白** — 只生成头部注释，SQL 自己写
- 🌐 **完整中文支持** — 菜单、命令、注释均为中文

## 📦 安装

**方式一：VS Code 扩展市场**

1. 打开 VS Code
2. `Ctrl+Shift+X` 打开扩展面板
3. 搜索 `SQL Migration Helper`
4. 点击 Install

**方式二：命令行**

```bash
code --install-extension wulingshan.sql-migration-helper
```

**方式三：手动安装 VSIX**

从 [Releases](https://github.com/wulingshani/sql-migration-helper/releases) 下载 `.vsix` 文件后：

```bash
code --install-extension sql-migration-helper-x.x.x.vsix
```

## 📖 使用

### 基本流程

1. 在 VS Code 资源管理器中**右键任意文件夹**
2. 选择 **新建 Migration (SQL)** → **数据库方言** → **SQL 类型**
3. 输入描述（默认值已预填时间戳 + 建议名称）
4. 回车 → 自动创建并打开 `.sql` 文件，光标停在第一个占位符

### 菜单结构

```
右键文件夹
└─ 新建 Migration (SQL) ▸
   ├─ MySQL / MariaDB  ▸
   │  ├─ 建表 (CREATE TABLE)
   │  ├─ 加字段 (ADD COLUMN)
   │  ├─ 改字段 (MODIFY COLUMN)
   │  ├─ 加索引 (CREATE INDEX)
   │  └─ 插数据 (INSERT)
   ├─ PostgreSQL  ▸
   ├─ SQLite  ▸
   ├─ SQL Server  ▸
   ├─ Oracle  ▸
   └─ 自定义 (空白)
```

## 🎨 生成示例

### MySQL 建表

右键 → MySQL → 建表，输入 `create_user_table`：

**文件**：`20260416103000__create_user_table.sql`

```sql
-- Migration: 20260416103000__create_user_table.sql
-- 类型: CREATE TABLE
-- 方言: MySQL / MariaDB
-- 创建时间: 2026/4/16 10:30:00

CREATE TABLE IF NOT EXISTS `table_name` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  `column_name` VARCHAR(255) NOT NULL COMMENT '列说明',
  `createTime` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updateTime` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='表说明';
```

所有尖括号内的字段都是 Tab 跳转的占位符，快速填入你的 `table_name`、`column_name` 等。

### SQLite 改字段（自动生成"重建表"流程）

SQLite 不支持直接修改列定义，插件自动生成标准迁移流程：

```sql
PRAGMA foreign_keys=off;
BEGIN TRANSACTION;

CREATE TABLE table_name_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  column_name TEXT NOT NULL
);

INSERT INTO table_name_new SELECT * FROM table_name;
DROP TABLE table_name;
ALTER TABLE table_name_new RENAME TO table_name;

COMMIT;
PRAGMA foreign_keys=on;
```

### PostgreSQL 改字段（自动拆成多条语句）

```sql
ALTER TABLE "table_name" ALTER COLUMN "column_name" TYPE VARCHAR(500);
ALTER TABLE "table_name" ALTER COLUMN "column_name" SET NOT NULL;
```

### Oracle 加字段（自动生成 PL/SQL 幂等块）

```sql
DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM user_tab_columns
    WHERE table_name = UPPER('table_name') AND column_name = UPPER('column_name');
  IF v_count = 0 THEN
    EXECUTE IMMEDIATE 'ALTER TABLE table_name ADD column_name VARCHAR2(255) DEFAULT NULL';
  END IF;
END;
/
```

## 🛠️ 命令列表

按 `Ctrl+Shift+P` 打开命令面板，搜 `Migration`：

| 命令 | 作用 |
|------|------|
| `Migration (MySQL): 建表` | 生成 MySQL 建表模板 |
| `Migration (MySQL): 加字段` | 生成 MySQL ALTER ADD COLUMN |
| `Migration (MySQL): 改字段` | 生成 MySQL ALTER MODIFY COLUMN |
| `Migration (MySQL): 加索引` | 生成 MySQL CREATE INDEX |
| `Migration (MySQL): 插数据` | 生成 MySQL INSERT IGNORE |
| `Migration (PostgreSQL): ...` | PostgreSQL 对应命令 |
| `Migration (SQLite): ...` | SQLite 对应命令 |
| `Migration (SQL Server): ...` | SQL Server 对应命令 |
| `Migration (Oracle): ...` | Oracle 对应命令 |
| `Migration: 自定义 (空白)` | 只生成头部注释 |

## 💡 最佳实践：目录结构

建议按数据源和迭代版本分目录：

```
src/migrations/
├── default/                          # 主库
│   ├── v1.0.0/
│   │   ├── 20260416080000__init_schema.sql
│   │   └── 20260416090000__seed_users.sql
│   └── v1.1.0/
│       └── 20260417100000__add_avatar.sql
└── secondary/                        # 其他数据源
    └── v1.0.0/
        └── 20260416080000__init_config.sql
```

配合自己的 migration runner（Flyway / Liquibase / 自建），文件名按时间戳自然排序，执行顺序天然正确。

## 🐛 反馈与贡献

- 问题报告：[GitHub Issues](https://github.com/wulingshani/sql-migration-helper/issues)
- 源代码：[GitHub Repo](https://github.com/wulingshani/sql-migration-helper)
- Pull Request 欢迎！

## 🔗 相关工具

- [Flyway](https://flywaydb.org/) — Java/多语言 migration runner
- [Liquibase](https://www.liquibase.org/) — 支持 XML/YAML/SQL 的 migration 工具
- [TypeORM Migrations](https://typeorm.io/migrations) — TypeScript ORM 自带
- [Prisma Migrate](https://www.prisma.io/docs/concepts/components/prisma-migrate) — 现代 ORM

本插件**只负责创建文件和模板**，不绑定任何 runner，适配所有上述工具。

## 📝 许可证

[MIT](./LICENSE) © 2026 wulingshan
