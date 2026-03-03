// ============================================
// Database Connection Types
// ============================================
export type DatabaseType = 'mssql' | 'postgresql' | 'mysql';

export interface DatabaseConfig {
    type: DatabaseType;
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
    connectionString?: string;
    useConnectionString?: boolean;
}

// ============================================
// Schema Types
// ============================================
export interface ColumnInfo {
    name: string;
    dataType: string;
    nullable: boolean;
    maxLength: number | null;
    isPrimaryKey: boolean;
    isAutoIncrement: boolean;
    defaultValue: string | null;
}

export interface TableInfo {
    name: string;
    schema: string;
    columns: ColumnInfo[];
    primaryKeys: string[];
    rowCount?: number;
}

export interface SchemaInfo {
    tables: TableInfo[];
}

// ============================================
// JOIN Definition (User-Defined, no FK needed)
// ============================================
export interface JoinDefinition {
    id: string; // unique id
    fromTable: string;
    fromColumn: string;
    toTable: string;
    toColumn: string;
    selectedValues: (string | number)[]; // User picks e.g. [1,2,3,4] to random from
    mode: 'existing' | 'select' | 'generate';
    // existing = random lấy từ data có sẵn trong bảng target
    // select = user chọn specific values
    // generate = sinh data mới cho bảng target trước
}

// ============================================
// Generation Config
// ============================================
export interface ColumnConfig {
    columnName: string;
    fakerType: string; // e.g. "person.firstName", "internet.email"
    customValues?: (string | number | boolean)[];
    uniqueCustomValues?: boolean; // mỗi bản ghi không trùng giá trị trong danh sách
    joinDefinitionId?: string; // reference to JoinDefinition
    skip?: boolean; // skip nếu auto-increment
    characterLimit?: number; // character limit for text generation
}

export interface TableGenerateConfig {
    tableName: string;
    schemaName: string;
    rowCount: number;
    columns: ColumnConfig[];
    multiplier?: number; // ratio for dependent tables (e.g. 10 children per 1 parent)
}

export interface GenerateRequest {
    tables: TableGenerateConfig[];
    joinDefinitions: JoinDefinition[];
}

// ============================================
// Monitor Types
// ============================================
export interface QueryLog {
    id: string;
    sql: string;
    tableName: string;
    duration: number;
    rowsAffected: number;
    status: 'success' | 'error';
    error?: string;
    executedAt: string;
}

export interface TaskStatus {
    id: string;
    tableName: string;
    status: 'pending' | 'running' | 'done' | 'error';
    progress: number; // 0..100
    rowsInserted: number;
    totalRows: number;
    startedAt: string;
    completedAt?: string;
    error?: string;
}

export interface PoolStats {
    active: number;
    idle: number;
    total: number;
    waiting: number;
}

export interface MonitorData {
    pool: PoolStats;
    pendingTasks: TaskStatus[];
    recentQueries: {
        items: QueryLog[];
        total: number;
        page: number;
        pageSize: number;
    };
}

// ============================================
// API Response Types
// ============================================
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
}
