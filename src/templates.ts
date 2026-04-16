/**
 * SQL 方言与模板定义
 *
 * 严格遵循各数据库的官方语法规范。
 * 占位符使用 VS Code SnippetString 语法：
 *   ${1:default}     - 占位符 + 默认值
 *   ${1|a,b,c|}      - 选择列表
 *   $0               - 最终光标位置
 */

export type SqlDialect = 'mysql' | 'postgres' | 'sqlite' | 'mssql' | 'oracle';

export type TemplateType =
  | 'createTable'
  | 'addColumn'
  | 'modifyColumn'
  | 'addIndex'
  | 'insert'
  | 'blank';

export interface TemplateMeta {
  type: TemplateType;
  label: string;
  description: string;
  detail: string;
  /** 文件名描述部分的建议（snake_case） */
  nameSuggestion: (input?: string) => string;
}

export const TEMPLATE_TYPES: TemplateMeta[] = [
  {
    type: 'createTable',
    label: '$(table) 建表',
    description: 'CREATE TABLE',
    detail: '创建新表，含主键和时间戳字段',
    nameSuggestion: (n = 'xxx') => `create_${n}_table`,
  },
  {
    type: 'addColumn',
    label: '$(add) 加字段',
    description: 'ALTER TABLE ADD COLUMN',
    detail: '向已有表添加列',
    nameSuggestion: (n = 'xxx') => `add_${n}_to_yyy`,
  },
  {
    type: 'modifyColumn',
    label: '$(edit) 改字段',
    description: 'ALTER TABLE MODIFY/ALTER COLUMN',
    detail: '修改列类型或约束（SQLite 需重建表）',
    nameSuggestion: (n = 'xxx') => `modify_${n}_in_yyy`,
  },
  {
    type: 'addIndex',
    label: '$(symbol-key) 加索引',
    description: 'CREATE INDEX',
    detail: '创建普通索引或唯一索引',
    nameSuggestion: (n = 'xxx') => `add_index_on_${n}`,
  },
  {
    type: 'insert',
    label: '$(database) 插数据',
    description: 'INSERT (含幂等处理)',
    detail: '插入种子数据，自动避免重复',
    nameSuggestion: (n = 'xxx') => `seed_${n}_data`,
  },
  {
    type: 'blank',
    label: '$(file) 空白',
    description: 'No template',
    detail: '只生成头部注释，不带 SQL 模板',
    nameSuggestion: (n = 'xxx') => n,
  },
];

/**
 * 模板映射：[dialect][type] => snippet body
 */
const TEMPLATES: Record<SqlDialect, Partial<Record<TemplateType, string>>> = {
  // ============================================================
  // MySQL / MariaDB
  // ============================================================
  mysql: {
    createTable: `CREATE TABLE IF NOT EXISTS \`\${1:table_name}\` (
  \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  \`\${2:column_name}\` \${3:VARCHAR(255)} \${4:NOT NULL} COMMENT '\${5:列说明}',
  \`createTime\` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  \`updateTime\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='\${6:表说明}';
$0
`,

    addColumn: `ALTER TABLE \`\${1:table_name}\`
  ADD COLUMN \`\${2:column_name}\` \${3:VARCHAR(255)} \${4:DEFAULT NULL} COMMENT '\${5:列说明}'\${6: AFTER \`existing_column\`};
$0
`,

    modifyColumn: `ALTER TABLE \`\${1:table_name}\`
  MODIFY COLUMN \`\${2:column_name}\` \${3:VARCHAR(500)} \${4:NOT NULL} COMMENT '\${5:新说明}';
$0
`,

    addIndex: `CREATE \${1|INDEX,UNIQUE INDEX|} \`\${2:idx_table_column}\` ON \`\${3:table_name}\` (\`\${4:column_name}\`);
$0
`,

    insert: `INSERT IGNORE INTO \`\${1:table_name}\` (\`\${2:col1}\`, \`\${3:col2}\`) VALUES
  (\${4:'value1'}, \${5:'value2'});
$0
`,
  },

  // ============================================================
  // PostgreSQL
  // ============================================================
  postgres: {
    createTable: `CREATE TABLE IF NOT EXISTS "\${1:table_name}" (
  id BIGSERIAL PRIMARY KEY,
  "\${2:column_name}" \${3:VARCHAR(255)} \${4:NOT NULL},
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE "\${1:table_name}" IS '\${5:表说明}';
COMMENT ON COLUMN "\${1:table_name}"."\${2:column_name}" IS '\${6:列说明}';
$0
`,

    addColumn: `ALTER TABLE "\${1:table_name}"
  ADD COLUMN IF NOT EXISTS "\${2:column_name}" \${3:VARCHAR(255)} \${4:DEFAULT NULL};

COMMENT ON COLUMN "\${1:table_name}"."\${2:column_name}" IS '\${5:列说明}';
$0
`,

    modifyColumn: `-- PostgreSQL 修改列需多条独立语句
ALTER TABLE "\${1:table_name}" ALTER COLUMN "\${2:column_name}" TYPE \${3:VARCHAR(500)};
ALTER TABLE "\${1:table_name}" ALTER COLUMN "\${2:column_name}" \${4|SET NOT NULL,DROP NOT NULL|};
-- ALTER TABLE "\${1:table_name}" ALTER COLUMN "\${2:column_name}" SET DEFAULT '\${5:default_value}';
$0
`,

    addIndex: `CREATE \${1|INDEX,UNIQUE INDEX|} IF NOT EXISTS "\${2:idx_table_column}" ON "\${3:table_name}" ("\${4:column_name}");
$0
`,

    insert: `INSERT INTO "\${1:table_name}" ("\${2:col1}", "\${3:col2}") VALUES
  (\${4:'value1'}, \${5:'value2'})
ON CONFLICT ("\${2:col1}") DO NOTHING;
$0
`,
  },

  // ============================================================
  // SQLite
  // ============================================================
  sqlite: {
    createTable: `CREATE TABLE IF NOT EXISTS \${1:table_name} (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  \${2:column_name} \${3:TEXT} \${4:NOT NULL},
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
$0
`,

    // SQLite 不支持 IF NOT EXISTS for column
    addColumn: `-- SQLite: 不支持 ADD COLUMN IF NOT EXISTS（重复执行会报错）
ALTER TABLE \${1:table_name} ADD COLUMN \${2:column_name} \${3:TEXT} \${4:DEFAULT NULL};
$0
`,

    // SQLite 限制：无法直接修改列定义，必须重建表
    modifyColumn: `-- SQLite 不支持直接修改列定义，必须采用"重建表"的标准流程：
PRAGMA foreign_keys=off;
BEGIN TRANSACTION;

-- 1. 创建新表（写入新的列定义）
CREATE TABLE \${1:table_name}_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  \${2:column_name} \${3:TEXT} \${4:NOT NULL}
  -- TODO: 复制其他列定义
);

-- 2. 复制数据
INSERT INTO \${1:table_name}_new SELECT * FROM \${1:table_name};

-- 3. 删除旧表
DROP TABLE \${1:table_name};

-- 4. 重命名新表
ALTER TABLE \${1:table_name}_new RENAME TO \${1:table_name};

COMMIT;
PRAGMA foreign_keys=on;
$0
`,

    addIndex: `CREATE \${1|INDEX,UNIQUE INDEX|} IF NOT EXISTS \${2:idx_table_column} ON \${3:table_name} (\${4:column_name});
$0
`,

    insert: `INSERT OR IGNORE INTO \${1:table_name} (\${2:col1}, \${3:col2}) VALUES
  (\${4:'value1'}, \${5:'value2'});
$0
`,
  },

  // ============================================================
  // SQL Server (T-SQL)
  // ============================================================
  mssql: {
    createTable: `CREATE TABLE [\${1:table_name}] (
  [id] BIGINT IDENTITY(1,1) PRIMARY KEY,
  [\${2:column_name}] \${3:NVARCHAR(255)} \${4:NOT NULL},
  [created_at] DATETIME2 DEFAULT GETDATE(),
  [updated_at] DATETIME2 DEFAULT GETDATE()
);
GO

EXEC sp_addextendedproperty
  @name = N'MS_Description', @value = N'\${5:表说明}',
  @level0type = N'SCHEMA', @level0name = N'dbo',
  @level1type = N'TABLE',  @level1name = N'\${1:table_name}';
GO
$0
`,

    // SQL Server 没有 ADD COLUMN IF NOT EXISTS，需手动检查
    addColumn: `IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID(N'[\${1:table_name}]') AND name = '\${2:column_name}'
)
BEGIN
  ALTER TABLE [\${1:table_name}] ADD [\${2:column_name}] \${3:NVARCHAR(255)} \${4:NULL};
END
GO
$0
`,

    modifyColumn: `ALTER TABLE [\${1:table_name}] ALTER COLUMN [\${2:column_name}] \${3:NVARCHAR(500)} \${4:NOT NULL};
GO
$0
`,

    addIndex: `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = '\${2:idx_table_column}')
BEGIN
  CREATE \${1|NONCLUSTERED INDEX,UNIQUE NONCLUSTERED INDEX,CLUSTERED INDEX|} [\${2:idx_table_column}]
    ON [\${3:table_name}] ([\${4:column_name}]);
END
GO
$0
`,

    // SQL Server 没有 INSERT IGNORE，用 NOT EXISTS 模式
    insert: `IF NOT EXISTS (SELECT 1 FROM [\${1:table_name}] WHERE [\${2:col1}] = \${3:'value1'})
BEGIN
  INSERT INTO [\${1:table_name}] ([\${2:col1}], [\${4:col2}])
    VALUES (\${3:'value1'}, \${5:'value2'});
END
GO
$0
`,
  },

  // ============================================================
  // Oracle (PL/SQL)
  // ============================================================
  oracle: {
    createTable: `CREATE TABLE \${1:table_name} (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  \${2:column_name} \${3:VARCHAR2(255)} \${4:NOT NULL},
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE \${1:table_name} IS '\${5:表说明}';
COMMENT ON COLUMN \${1:table_name}.\${2:column_name} IS '\${6:列说明}';
$0
`,

    // Oracle 12c+ 支持 IF NOT EXISTS（部分），通用做法是 PL/SQL 块
    addColumn: `DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM user_tab_columns
    WHERE table_name = UPPER('\${1:table_name}') AND column_name = UPPER('\${2:column_name}');
  IF v_count = 0 THEN
    EXECUTE IMMEDIATE 'ALTER TABLE \${1:table_name} ADD \${2:column_name} \${3:VARCHAR2(255)} \${4:DEFAULT NULL}';
    EXECUTE IMMEDIATE 'COMMENT ON COLUMN \${1:table_name}.\${2:column_name} IS ''\${5:列说明}''';
  END IF;
END;
/
$0
`,

    modifyColumn: `ALTER TABLE \${1:table_name} MODIFY \${2:column_name} \${3:VARCHAR2(500)} \${4:NOT NULL};
$0
`,

    addIndex: `DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM user_indexes WHERE index_name = UPPER('\${2:idx_table_column}');
  IF v_count = 0 THEN
    EXECUTE IMMEDIATE 'CREATE \${1|INDEX,UNIQUE INDEX|} \${2:idx_table_column} ON \${3:table_name} (\${4:column_name})';
  END IF;
END;
/
$0
`,

    // Oracle 用 MERGE 实现幂等插入
    insert: `MERGE INTO \${1:table_name} t
USING (SELECT \${3:'value1'} AS \${2:col1}, \${5:'value2'} AS \${4:col2} FROM dual) s
ON (t.\${2:col1} = s.\${2:col1})
WHEN NOT MATCHED THEN INSERT (\${2:col1}, \${4:col2}) VALUES (s.\${2:col1}, s.\${4:col2});
$0
`,
  },
};

/**
 * 获取指定方言+类型的模板（snippet 格式）
 * 找不到时回退到空字符串（即空白模板）
 */
export function getTemplateBody(type: TemplateType, dialect: SqlDialect): string {
  if (type === 'blank') return '$0';
  return TEMPLATES[dialect]?.[type] ?? TEMPLATES.mysql[type] ?? '$0';
}

/**
 * 方言可读名称
 */
export function getDialectLabel(dialect: SqlDialect): string {
  const labels: Record<SqlDialect, string> = {
    mysql: 'MySQL / MariaDB',
    postgres: 'PostgreSQL',
    sqlite: 'SQLite',
    mssql: 'SQL Server',
    oracle: 'Oracle',
  };
  return labels[dialect] ?? dialect;
}
