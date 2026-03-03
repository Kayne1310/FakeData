import { faker } from '@faker-js/faker';
import { GenerateRequest, JoinDefinition, TableGenerateConfig, TaskStatus } from '@/types/database';
import { executeQuery, getCurrentConfig } from './connection';

// In-memory task tracker — dùng globalThis để tránh HMR reset
const globalGen = global as unknown as {
    __genTasks: Map<string, TaskStatus>;
    __genTaskIdCounter: number;
};
if (!globalGen.__genTasks) globalGen.__genTasks = new Map();
if (!globalGen.__genTaskIdCounter) globalGen.__genTaskIdCounter = 0;

const tasks = globalGen.__genTasks;

export function getTasks(): TaskStatus[] {
    return Array.from(tasks.values()).sort((a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
}

export function getTask(id: string): TaskStatus | undefined {
    return tasks.get(id);
}

// ===== Topological Sort =====
function topologicalSort(
    tables: TableGenerateConfig[],
    joinDefs: JoinDefinition[]
): TableGenerateConfig[] {
    const tableMap = new Map<string, TableGenerateConfig>();
    tables.forEach(t => tableMap.set(t.tableName, t));

    // Build adjacency: fromTable depends on toTable
    const inDegree = new Map<string, number>();
    const adj = new Map<string, Set<string>>(); // toTable -> set of fromTables

    tables.forEach(t => {
        inDegree.set(t.tableName, 0);
        adj.set(t.tableName, new Set());
    });

    for (const jd of joinDefs) {
        // fromTable.fromColumn references toTable.toColumn
        // So toTable must be inserted BEFORE fromTable
        if (tableMap.has(jd.fromTable) && tableMap.has(jd.toTable)) {
            adj.get(jd.toTable)!.add(jd.fromTable);
            inDegree.set(jd.fromTable, (inDegree.get(jd.fromTable) || 0) + 1);
        }
    }

    // BFS / Kahn's algorithm
    const queue: string[] = [];
    inDegree.forEach((deg, name) => {
        if (deg === 0) queue.push(name);
    });

    const sorted: TableGenerateConfig[] = [];
    while (queue.length > 0) {
        const current = queue.shift()!;
        sorted.push(tableMap.get(current)!);
        for (const neighbor of adj.get(current) || []) {
            inDegree.set(neighbor, (inDegree.get(neighbor) || 0) - 1);
            if (inDegree.get(neighbor) === 0) {
                queue.push(neighbor);
            }
        }
    }

    if (sorted.length !== tables.length) {
        throw new Error('Circular dependency detected between tables! Please check your JOIN definitions.');
    }

    return sorted;
}

// ===== Sequential ID counter (per generation session) =====
let sequentialIdCounter = 0;
export function resetSequentialId() { sequentialIdCounter = 0; }

// ===== Generate Fake Value =====
function generateFakeValue(fakerType: string, dataType: string, maxLength: number | null): unknown {
    // Handle custom types first
    if (fakerType.startsWith('custom.')) {
        const customType = fakerType.split('.')[1];
        switch (customType) {
            case 'null': return null;
            case 'emptyString': return '';
            case 'zero': return 0;
            case 'true': return true;
            case 'false': return false;
            case 'now': return new Date().toISOString();
            case 'nowVN': {
                // Return current time in UTC+7 (Vietnam)
                const d = new Date();
                const vnTime = new Date(d.getTime() + (7 * 60 * 60 * 1000));
                return vnTime.toISOString().replace('Z', '+07:00');
            }
            case 'sequentialId': return ++sequentialIdCounter;
            default: return null;
        }
    }

    try {
        const [category, method] = fakerType.split('.');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fakerObj = faker as any;
        if (fakerObj[category] && typeof fakerObj[category][method] === 'function') {
            let value = fakerObj[category][method]();
            // Truncate strings to maxLength
            if (typeof value === 'string' && maxLength && value.length > maxLength) {
                value = value.substring(0, maxLength);
            }
            return value;
        }
    } catch { /* fallback below */ }

    // Fallback based on data type
    const dt = dataType.toLowerCase();
    if (dt.includes('int')) return faker.number.int({ min: 1, max: 10000 });
    if (dt.includes('float') || dt.includes('decimal') || dt.includes('numeric') || dt.includes('double') || dt.includes('money'))
        return faker.number.float({ min: 0, max: 10000, fractionDigits: 2 });
    if (dt.includes('bool') || dt.includes('bit')) return faker.datatype.boolean();
    if (dt.includes('date') || dt.includes('time')) return faker.date.past().toISOString();
    if (dt.includes('uuid') || dt.includes('uniqueidentifier')) return faker.string.uuid();
    return faker.lorem.word();
}

// ===== Build INSERT SQL =====
function buildInsertSQL(
    tableName: string,
    schemaName: string,
    columns: string[],
    rows: unknown[][],
    dbType: string
): string[] {
    const sqls: string[] = [];
    const fullTableName = schemaName ? `${schemaName}.${tableName}` : tableName;
    const colList = columns.map(c => {
        if (dbType === 'mssql') return `[${c}]`;
        if (dbType === 'mysql') return `\`${c}\``;
        return `"${c}"`;
    }).join(', ');

    // Batch inserts (50 rows per statement)
    const batchSize = 50;
    for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const valueStrings = batch.map(row => {
            const vals = row.map(v => {
                if (v === null || v === undefined) return 'NULL';
                if (typeof v === 'number') return String(v);
                if (typeof v === 'boolean') return v ? '1' : '0';
                if (v instanceof Date) return `'${v.toISOString()}'`;
                return `'${String(v).replace(/'/g, "''")}'`;
            });
            return `(${vals.join(', ')})`;
        });

        const insertPrefix = `INSERT INTO ${fullTableName} (${colList})`;
        const valuesPostfix = `VALUES ${valueStrings.join(', ')}`;

        if (dbType === 'mssql') {
            sqls.push(`${insertPrefix} OUTPUT INSERTED.* ${valuesPostfix}`);
        } else if (dbType === 'postgresql') {
            sqls.push(`${insertPrefix} ${valuesPostfix} RETURNING *`);
        } else {
            // MySQL does not support returning full rows easily in batch inserts
            sqls.push(`${insertPrefix} ${valuesPostfix}`);
        }
    }

    return sqls;
}

// ===== Main Generate Function =====
export async function generateFakeData(request: GenerateRequest): Promise<string> {
    const config = getCurrentConfig();
    if (!config) throw new Error('Not connected to database');

    const taskId = String(++globalGen.__genTaskIdCounter);
    const task: TaskStatus = {
        id: taskId,
        tableName: 'All Tables',
        status: 'running',
        progress: 0,
        rowsInserted: 0,
        totalRows: request.tables.reduce((sum, t) => {
            const hasGenerateJoin = request.joinDefinitions.some(jd => jd.fromTable === t.tableName && jd.mode === 'generate');
            if (hasGenerateJoin && t.multiplier) {
                // Approximate total rows based on parent (will calculate exact later)
                const parentJoin = request.joinDefinitions.find(jd => jd.fromTable === t.tableName && jd.mode === 'generate');
                if (parentJoin) {
                    const parentTable = request.tables.find(pt => pt.tableName === parentJoin.toTable);
                    if (parentTable) return sum + (parentTable.rowCount * t.multiplier);
                }
            }
            return sum + t.rowCount;
        }, 0),
        startedAt: new Date().toISOString(),
    };
    tasks.set(taskId, task);

    try {
        // 1. Topological sort
        const sortedTables = topologicalSort(request.tables, request.joinDefinitions);

        // Store generated PK values per table for JOIN reference
        const generatedValues: Map<string, Map<string, unknown[]>> = new Map();

        // 2. Generate and insert per table
        for (let ti = 0; ti < sortedTables.length; ti++) {
            const tableConfig = sortedTables[ti];
            task.tableName = tableConfig.tableName;
            task.progress = Math.round((ti / sortedTables.length) * 100);

            // Find JoinDefinitions for this table
            const tableJoins = request.joinDefinitions.filter(jd => jd.fromTable === tableConfig.tableName);

            // Build columns to insert (skip auto-increment)
            const columnsToInsert = tableConfig.columns.filter(c => !c.skip);
            const columnNames = columnsToInsert.map(c => c.columnName);

            // Calculate actual row count for this table based on multipliers
            let actualRowCount = tableConfig.rowCount;
            let parentDataForMultiplier: unknown[] | null = null;
            const generateJoinDef = tableJoins.find(jd => jd.mode === 'generate');

            if (generateJoinDef && tableConfig.multiplier) {
                // Cross-table insert with multiplier: N rows for each parent ID
                const parentTableValues = generatedValues.get(generateJoinDef.toTable);
                if (parentTableValues) {
                    const parentIds = parentTableValues.get(generateJoinDef.toColumn);
                    if (parentIds && parentIds.length > 0) {
                        actualRowCount = parentIds.length * tableConfig.multiplier;
                        parentDataForMultiplier = parentIds;
                    }
                }
            }

            // Generate rows
            const rows: unknown[][] = [];
            // Build unique-value pools for columns that have uniqueCustomValues enabled
            const uniquePools = new Map<string, { pool: (string | number | boolean)[]; idx: number }>();
            for (const col of columnsToInsert) {
                if (col.uniqueCustomValues && col.customValues && col.customValues.length > 0) {
                    const shuffled = [...col.customValues].sort(() => Math.random() - 0.5);
                    uniquePools.set(col.columnName, { pool: shuffled, idx: 0 });
                }
            }
            for (let ri = 0; ri < actualRowCount; ri++) {
                const row: unknown[] = [];
                for (const col of columnsToInsert) {
                    // Check if this column has a JOIN definition
                    const joinDef = col.joinDefinitionId
                        ? request.joinDefinitions.find(jd => jd.id === col.joinDefinitionId)
                        : tableJoins.find(jd => jd.fromColumn === col.columnName);

                    if (joinDef) {
                        // Get value from JOIN
                        // Special handling for multiplier exact distribution
                        if (joinDef.mode === 'generate' && tableConfig.multiplier && parentDataForMultiplier) {
                            // Assign exact parent ID based on current row index
                            const parentIndex = Math.floor(ri / tableConfig.multiplier);
                            row.push(parentDataForMultiplier[parentIndex]);
                        } else {
                            const value = getJoinValue(joinDef, generatedValues);
                            row.push(value);
                        }
                    } else if (col.customValues && col.customValues.length > 0) {
                        // Random from custom values (unique or normal)
                        if (col.uniqueCustomValues) {
                            const entry = uniquePools.get(col.columnName)!;
                            if (entry.idx >= entry.pool.length) {
                                entry.pool = [...col.customValues].sort(() => Math.random() - 0.5);
                                entry.idx = 0;
                            }
                            row.push(entry.pool[entry.idx++]);
                        } else {
                            const idx = Math.floor(Math.random() * col.customValues.length);
                            row.push(col.customValues[idx]);
                        }
                    } else {
                        // Generate fake value
                        const tableCol = tableConfig.columns.find(tc => tc.columnName === col.columnName);
                        const dataType = (tableCol as unknown as { dataType?: string })?.dataType || 'varchar';

                        // Use user-defined characterLimit if provided, otherwise fallback to DB maxLength
                        let maxLen = col.characterLimit || null;
                        if (!maxLen && tableCol) {
                            maxLen = (tableCol as unknown as { maxLength?: number })?.maxLength || null;
                        }

                        row.push(generateFakeValue(col.fakerType, dataType, maxLen));
                    }
                }
                rows.push(row);
            }

            // Store generated values for this table (for child table JOINs)
            const tableValues = new Map<string, unknown[]>();
            columnNames.forEach((colName, idx) => {
                tableValues.set(colName, rows.map(r => r[idx]));
            });
            generatedValues.set(tableConfig.tableName, tableValues);

            // Build and execute INSERT SQL
            const sqls = buildInsertSQL(tableConfig.tableName, tableConfig.schemaName, columnNames, rows, config.type);

            // Replace the in-memory generatedValues with actual values from the DB where possible
            let allInsertedRows: Record<string, unknown>[] = [];
            const hasIdentityCol = tableConfig.columns.some(c => c.skip === false && columnsToInsert.some(ci => ci.columnName === c.columnName));

            for (const sqlText of sqls) {
                let finalSql = sqlText;
                if (config.type === 'mssql' && hasIdentityCol) {
                    // Wrap with SET IDENTITY_INSERT if applicable
                    const fullName = tableConfig.schemaName ? `${tableConfig.schemaName}.${tableConfig.tableName}` : tableConfig.tableName;
                    finalSql = `SET IDENTITY_INSERT ${fullName} ON; ${sqlText}; SET IDENTITY_INSERT ${fullName} OFF;`;
                }
                const result = await executeQuery(finalSql, tableConfig.tableName);
                if (result && result.rows && result.rows.length > 0) {
                    allInsertedRows = allInsertedRows.concat(result.rows);
                }
            }

            // If the database returned the inserted rows (MSSQL/Postgres), use them to populate generatedValues
            // This ensures auto-increment/default IDs are available for child tables
            if (allInsertedRows.length > 0) {
                const updatedTableValues = new Map<string, unknown[]>();
                // Extract all column names returned by the DB
                const dbColNames = Object.keys(allInsertedRows[0]);
                dbColNames.forEach((colName) => {
                    updatedTableValues.set(colName, allInsertedRows.map(r => r[colName]));
                });
                generatedValues.set(tableConfig.tableName, updatedTableValues);
            }

            task.rowsInserted += actualRowCount;
        }

        task.status = 'done';
        task.progress = 100;
        task.completedAt = new Date().toISOString();
        return taskId;

    } catch (error) {
        task.status = 'error';
        task.error = error instanceof Error ? error.message : String(error);
        task.completedAt = new Date().toISOString();
        throw error;
    }
}

function getJoinValue(
    joinDef: JoinDefinition,
    generatedValues: Map<string, Map<string, unknown[]>>
): unknown {
    if (joinDef.mode === 'select' && joinDef.selectedValues.length > 0) {
        // Random from user-selected values
        const idx = Math.floor(Math.random() * joinDef.selectedValues.length);
        return joinDef.selectedValues[idx];
    }

    // Try to get from generated values (for 'generate' mode)
    const targetTableValues = generatedValues.get(joinDef.toTable);
    if (targetTableValues) {
        const colValues = targetTableValues.get(joinDef.toColumn);
        if (colValues && colValues.length > 0) {
            const idx = Math.floor(Math.random() * colValues.length);
            return colValues[idx];
        }
    }

    // Fallback: return a random int
    return faker.number.int({ min: 1, max: 100 });
}

// ===== Preview (without inserting) =====
export function previewFakeData(request: GenerateRequest): Record<string, Record<string, unknown>[]> {
    const sortedTables = topologicalSort(request.tables, request.joinDefinitions);
    const generatedValues: Map<string, Map<string, unknown[]>> = new Map();
    const result: Record<string, Record<string, unknown>[]> = {};

    for (const tableConfig of sortedTables) {
        const tableJoins = request.joinDefinitions.filter(jd => jd.fromTable === tableConfig.tableName);
        const columnsToInsert = tableConfig.columns.filter(c => !c.skip);
        const rows: Record<string, unknown>[] = [];

        // Calculate actual row count
        let targetRowCount = tableConfig.rowCount;
        let parentDataForMultiplier: unknown[] | null = null;
        const generateJoinDef = tableJoins.find(jd => jd.mode === 'generate');

        if (generateJoinDef && tableConfig.multiplier) {
            const parentTableValues = generatedValues.get(generateJoinDef.toTable);
            if (parentTableValues) {
                const parentIds = parentTableValues.get(generateJoinDef.toColumn);
                if (parentIds && parentIds.length > 0) {
                    targetRowCount = parentIds.length * tableConfig.multiplier;
                    parentDataForMultiplier = parentIds;
                }
            }
        }

        // Preview max 10 rows
        const previewCount = Math.min(targetRowCount, 10);

        // Unique pools for preview
        const previewUniquePools = new Map<string, { pool: (string | number | boolean)[]; idx: number }>();
        for (const col of columnsToInsert) {
            if (col.uniqueCustomValues && col.customValues && col.customValues.length > 0) {
                const shuffled = [...col.customValues].sort(() => Math.random() - 0.5);
                previewUniquePools.set(col.columnName, { pool: shuffled, idx: 0 });
            }
        }

        for (let ri = 0; ri < previewCount; ri++) {
            const row: Record<string, unknown> = {};
            for (const col of columnsToInsert) {
                const joinDef = col.joinDefinitionId
                    ? request.joinDefinitions.find(jd => jd.id === col.joinDefinitionId)
                    : tableJoins.find(jd => jd.fromColumn === col.columnName);

                if (joinDef) {
                    if (joinDef.mode === 'generate' && tableConfig.multiplier && parentDataForMultiplier) {
                        const parentIndex = Math.floor(ri / tableConfig.multiplier);
                        row[col.columnName] = parentDataForMultiplier[parentIndex];
                    } else {
                        row[col.columnName] = getJoinValue(joinDef, generatedValues);
                    }
                } else if (col.customValues && col.customValues.length > 0) {
                    if (col.uniqueCustomValues) {
                        const entry = previewUniquePools.get(col.columnName)!;
                        if (entry.idx >= entry.pool.length) {
                            entry.pool = [...col.customValues].sort(() => Math.random() - 0.5);
                            entry.idx = 0;
                        }
                        row[col.columnName] = entry.pool[entry.idx++];
                    } else {
                        row[col.columnName] = col.customValues[Math.floor(Math.random() * col.customValues.length)];
                    }
                } else {
                    const dataType = 'varchar';
                    const maxLen = col.characterLimit || null;
                    row[col.columnName] = generateFakeValue(col.fakerType, dataType, maxLen);
                }
            }
            rows.push(row);
        }

        // Store generated values
        const tableValues = new Map<string, unknown[]>();
        for (const col of columnsToInsert) {
            tableValues.set(col.columnName, rows.map(r => r[col.columnName]));
        }
        generatedValues.set(tableConfig.tableName, tableValues);

        result[tableConfig.tableName] = rows;
    }

    return result;
}
