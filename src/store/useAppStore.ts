import { create } from 'zustand';
import { DatabaseConfig, SchemaInfo, TableInfo, JoinDefinition, TableGenerateConfig, ColumnConfig, MonitorData } from '@/types/database';
import { suggestFakerType } from '@/lib/faker-types';

interface AppState {
    // Connection
    connectionConfig: DatabaseConfig | null;
    isConnected: boolean;
    isConnecting: boolean;
    connectionError: string | null;

    // Schema
    schema: SchemaInfo | null;
    isLoadingSchema: boolean;

    // Selected tables & config
    selectedTables: string[];
    tableConfigs: Map<string, TableGenerateConfig>;
    joinDefinitions: JoinDefinition[];

    // Generation
    isGenerating: boolean;
    generationError: string | null;
    previewData: Record<string, Record<string, unknown>[]> | null;

    // Cache
    tableDataCache: Map<string, Record<string, unknown>[]>;

    // Monitor
    monitorData: MonitorData | null;

    // Sidebar
    sidebarCollapsed: boolean;
    activeTab: 'connection' | 'generator';

    // Actions
    connect: (config: DatabaseConfig) => Promise<void>;
    disconnectDb: () => Promise<void>;
    loadSchema: () => Promise<void>;
    toggleTable: (tableName: string, schema: string) => void;
    updateTableConfig: (tableName: string, config: Partial<TableGenerateConfig>) => void;
    updateColumnConfig: (tableName: string, columnName: string, config: Partial<ColumnConfig>) => void;
    addJoinDefinition: (join: JoinDefinition) => void;
    removeJoinDefinition: (id: string) => void;
    updateJoinDefinition: (id: string, updates: Partial<JoinDefinition>) => void;
    generatePreview: () => Promise<void>;
    executeGeneration: () => Promise<void>;
    loadMonitor: () => Promise<void>;
    setSidebarCollapsed: (collapsed: boolean) => void;
    setActiveTab: (tab: 'connection' | 'generator') => void;
    fetchTableData: (tableName: string, columns?: string[]) => Promise<Record<string, unknown>[]>;
}

export const useAppStore = create<AppState>((set, get) => ({
    // Initial state
    connectionConfig: null,
    isConnected: false,
    isConnecting: false,
    connectionError: null,
    schema: null,
    isLoadingSchema: false,
    selectedTables: [],
    tableConfigs: new Map(),
    joinDefinitions: [],
    isGenerating: false,
    generationError: null,
    previewData: null,
    tableDataCache: new Map(),
    monitorData: null,
    sidebarCollapsed: false,
    activeTab: 'connection',

    // === Connection ===
    connect: async (config) => {
        set({ isConnecting: true, connectionError: null });
        try {
            const res = await fetch('/api/db/connect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error);
            set({ isConnected: true, connectionConfig: config, isConnecting: false, activeTab: 'generator' });
            // Auto-load schema
            get().loadSchema();
        } catch (error) {
            set({ isConnecting: false, connectionError: error instanceof Error ? error.message : 'Connection failed' });
        }
    },

    disconnectDb: async () => {
        try {
            await fetch('/api/db/connect', { method: 'DELETE' });
        } catch { /* ignore */ }
        set({
            isConnected: false, connectionConfig: null, schema: null,
            selectedTables: [], tableConfigs: new Map(), joinDefinitions: [],
            previewData: null, tableDataCache: new Map(), activeTab: 'connection',
        });
    },

    // === Schema ===
    loadSchema: async () => {
        set({ isLoadingSchema: true });
        try {
            const res = await fetch('/api/db/schema');
            const data = await res.json();
            if (!data.success) throw new Error(data.error);
            set({ schema: data.data, isLoadingSchema: false });
        } catch (error) {
            console.error('Failed to load schema:', error);
            set({ isLoadingSchema: false });
        }
    },

    // === Table Selection ===
    toggleTable: (tableName, schemaName) => {
        const { selectedTables, tableConfigs, schema } = get();
        const newSelected = [...selectedTables];
        const newConfigs = new Map(tableConfigs);

        const idx = newSelected.indexOf(tableName);
        if (idx >= 0) {
            newSelected.splice(idx, 1);
            newConfigs.delete(tableName);
        } else {
            newSelected.push(tableName);
            // Auto-create config with suggested faker types
            const tableInfo = schema?.tables.find(t => t.name === tableName);
            if (tableInfo) {
                const columns: ColumnConfig[] = tableInfo.columns.map(col => ({
                    columnName: col.name,
                    fakerType: suggestFakerType(col.name, col.dataType),
                    skip: col.isAutoIncrement,
                }));
                newConfigs.set(tableName, {
                    tableName,
                    schemaName: schemaName || tableInfo.schema,
                    rowCount: 10,
                    columns,
                });
            }
        }

        set({ selectedTables: newSelected, tableConfigs: newConfigs });
    },

    updateTableConfig: (tableName, config) => {
        const newConfigs = new Map(get().tableConfigs);
        const existing = newConfigs.get(tableName);
        if (existing) {
            newConfigs.set(tableName, { ...existing, ...config });
        }
        set({ tableConfigs: newConfigs });
    },

    updateColumnConfig: (tableName, columnName, config) => {
        const newConfigs = new Map(get().tableConfigs);
        const existing = newConfigs.get(tableName);
        if (existing) {
            const columns = existing.columns.map(c =>
                c.columnName === columnName ? { ...c, ...config } : c
            );
            newConfigs.set(tableName, { ...existing, columns });
        }
        set({ tableConfigs: newConfigs });
    },

    // === JOIN Definitions ===
    addJoinDefinition: (join) => {
        set({ joinDefinitions: [...get().joinDefinitions, join] });
    },

    removeJoinDefinition: (id) => {
        set({ joinDefinitions: get().joinDefinitions.filter(j => j.id !== id) });
    },

    updateJoinDefinition: (id, updates) => {
        set({
            joinDefinitions: get().joinDefinitions.map(j =>
                j.id === id ? { ...j, ...updates } : j
            ),
        });
    },

    // === Generation ===
    generatePreview: async () => {
        const { tableConfigs, joinDefinitions, selectedTables } = get();
        const tables = selectedTables.map(t => tableConfigs.get(t)!).filter(Boolean);
        set({ isGenerating: true, generationError: null });
        try {
            const res = await fetch('/api/db/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tables, joinDefinitions, preview: true }),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error);
            set({ previewData: data.data, isGenerating: false });
        } catch (error) {
            set({ isGenerating: false, generationError: error instanceof Error ? error.message : 'Preview failed' });
        }
    },

    executeGeneration: async () => {
        const { tableConfigs, joinDefinitions, selectedTables } = get();
        const tables = selectedTables.map(t => tableConfigs.get(t)!).filter(Boolean);
        set({ isGenerating: true, generationError: null });
        try {
            const res = await fetch('/api/db/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tables, joinDefinitions }),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error);
            set({ isGenerating: false });
            // Refresh monitor
            get().loadMonitor();
        } catch (error) {
            set({ isGenerating: false, generationError: error instanceof Error ? error.message : 'Generation failed' });
        }
    },

    // === Monitor ===
    loadMonitor: async () => {
        try {
            const res = await fetch('/api/db/monitor');
            const data = await res.json();
            if (data.success) {
                set({ monitorData: data.data });
            }
        } catch { /* ignore */ }
    },

    setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
    setActiveTab: (tab) => set({ activeTab: tab }),

    fetchTableData: async (tableName, columns) => {
        // Cache key based on table + columns
        const cacheKey = `${tableName}:${(columns || []).sort().join(',')}`;
        const cached = get().tableDataCache.get(cacheKey);
        if (cached) return cached;

        const res = await fetch('/api/db/table-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tableName, columns, limit: 100 }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);

        // Store in cache
        const newCache = new Map(get().tableDataCache);
        newCache.set(cacheKey, data.data);
        set({ tableDataCache: newCache });

        return data.data;
    },
}));
