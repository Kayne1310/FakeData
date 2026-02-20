import { TableInfo, ColumnInfo, SchemaInfo, DatabaseType } from '@/types/database';
import { executeQuery, getCurrentConfig } from './connection';

// ===== MSSQL Schema Queries =====
const MSSQL_TABLES = `
  SELECT TABLE_SCHEMA as [schema], TABLE_NAME as [name]
  FROM INFORMATION_SCHEMA.TABLES
  WHERE TABLE_TYPE = 'BASE TABLE'
  ORDER BY TABLE_SCHEMA, TABLE_NAME
`;

function getMssqlColumns(schema: string, table: string) {
    return `
    SELECT 
      c.COLUMN_NAME as name,
      c.DATA_TYPE as dataType,
      CASE WHEN c.IS_NULLABLE = 'YES' THEN 1 ELSE 0 END as nullable,
      c.CHARACTER_MAXIMUM_LENGTH as maxLength,
      c.COLUMN_DEFAULT as defaultValue,
      CASE WHEN pk.COLUMN_NAME IS NOT NULL THEN 1 ELSE 0 END as isPrimaryKey,
      COLUMNPROPERTY(OBJECT_ID('${schema}.${table}'), c.COLUMN_NAME, 'IsIdentity') as isAutoIncrement
    FROM INFORMATION_SCHEMA.COLUMNS c
    LEFT JOIN (
      SELECT ku.COLUMN_NAME
      FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
      JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE ku ON tc.CONSTRAINT_NAME = ku.CONSTRAINT_NAME
      WHERE tc.CONSTRAINT_TYPE = 'PRIMARY KEY' AND tc.TABLE_SCHEMA = '${schema}' AND tc.TABLE_NAME = '${table}'
    ) pk ON c.COLUMN_NAME = pk.COLUMN_NAME
    WHERE c.TABLE_SCHEMA = '${schema}' AND c.TABLE_NAME = '${table}'
    ORDER BY c.ORDINAL_POSITION
  `;
}

// ===== PostgreSQL Schema Queries =====
const PG_TABLES = `
  SELECT table_schema as "schema", table_name as "name"
  FROM information_schema.tables
  WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog', 'information_schema')
  ORDER BY table_schema, table_name
`;

function getPgColumns(schema: string, table: string) {
    return `
    SELECT 
      c.column_name as "name",
      c.data_type as "dataType",
      CASE WHEN c.is_nullable = 'YES' THEN true ELSE false END as "nullable",
      c.character_maximum_length as "maxLength",
      c.column_default as "defaultValue",
      CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END as "isPrimaryKey",
      CASE WHEN c.column_default LIKE 'nextval%' THEN true ELSE false END as "isAutoIncrement"
    FROM information_schema.columns c
    LEFT JOIN (
      SELECT ku.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage ku ON tc.constraint_name = ku.constraint_name
      WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = '${schema}' AND tc.table_name = '${table}'
    ) pk ON c.column_name = pk.column_name
    WHERE c.table_schema = '${schema}' AND c.table_name = '${table}'
    ORDER BY c.ordinal_position
  `;
}

// ===== MySQL Schema Queries =====
function getMysqlTables(database: string) {
    return `
    SELECT TABLE_SCHEMA as \`schema\`, TABLE_NAME as name
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_SCHEMA = '${database}'
    ORDER BY TABLE_NAME
  `;
}

function getMysqlColumns(schema: string, table: string) {
    return `
    SELECT 
      COLUMN_NAME as name,
      DATA_TYPE as dataType,
      CASE WHEN IS_NULLABLE = 'YES' THEN 1 ELSE 0 END as nullable,
      CHARACTER_MAXIMUM_LENGTH as maxLength,
      COLUMN_DEFAULT as defaultValue,
      CASE WHEN COLUMN_KEY = 'PRI' THEN 1 ELSE 0 END as isPrimaryKey,
      CASE WHEN EXTRA LIKE '%auto_increment%' THEN 1 ELSE 0 END as isAutoIncrement
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = '${schema}' AND TABLE_NAME = '${table}'
    ORDER BY ORDINAL_POSITION
  `;
}

// ===== Main Schema Reader =====
export async function readSchema(): Promise<SchemaInfo> {
    const config = getCurrentConfig();
    if (!config) throw new Error('Not connected to database');

    const tables = await readTables(config.type, config.database);

    // Read columns for each table
    for (const table of tables) {
        const columns = await readColumns(config.type, table.schema, table.name, config.database);
        table.columns = columns;
        table.primaryKeys = columns.filter(c => c.isPrimaryKey).map(c => c.name);
    }

    return { tables };
}

async function readTables(dbType: DatabaseType, database: string): Promise<TableInfo[]> {
    let queryText: string;

    switch (dbType) {
        case 'mssql':
            queryText = MSSQL_TABLES;
            break;
        case 'postgresql':
            queryText = PG_TABLES;
            break;
        case 'mysql':
            queryText = getMysqlTables(database);
            break;
        default:
            throw new Error(`Unsupported DB type: ${dbType}`);
    }

    const { rows } = await executeQuery(queryText, 'INFORMATION_SCHEMA');
    return rows.map(r => ({
        name: String(r.name),
        schema: String(r.schema),
        columns: [],
        primaryKeys: [],
    }));
}

async function readColumns(dbType: DatabaseType, schema: string, table: string, database: string): Promise<ColumnInfo[]> {
    let queryText: string;

    switch (dbType) {
        case 'mssql':
            queryText = getMssqlColumns(schema, table);
            break;
        case 'postgresql':
            queryText = getPgColumns(schema, table);
            break;
        case 'mysql':
            queryText = getMysqlColumns(database, table);
            break;
        default:
            throw new Error(`Unsupported DB type: ${dbType}`);
    }

    const { rows } = await executeQuery(queryText, table);
    return rows.map(r => ({
        name: String(r.name),
        dataType: String(r.dataType),
        nullable: Boolean(r.nullable),
        maxLength: r.maxLength ? Number(r.maxLength) : null,
        isPrimaryKey: Boolean(r.isPrimaryKey),
        isAutoIncrement: Boolean(r.isAutoIncrement),
        defaultValue: r.defaultValue ? String(r.defaultValue) : null,
    }));
}

export async function getTableData(tableName: string, columns?: string[], limit: number = 100): Promise<Record<string, unknown>[]> {
    const config = getCurrentConfig();
    if (!config) throw new Error('Not connected to database');

    const cols = columns && columns.length > 0 ? columns.join(', ') : '*';

    let queryText: string;
    switch (config.type) {
        case 'mssql':
            queryText = `SELECT TOP ${limit} ${cols} FROM ${tableName}`;
            break;
        case 'postgresql':
        case 'mysql':
            queryText = `SELECT ${cols} FROM ${tableName} LIMIT ${limit}`;
            break;
        default:
            throw new Error(`Unsupported DB type: ${config.type}`);
    }

    const { rows } = await executeQuery(queryText, tableName);
    return rows;
}
