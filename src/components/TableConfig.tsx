'use client';

import React, { useState, useEffect, useMemo, useCallback, memo, useRef } from 'react';
import { Card, InputNumber, Select, Switch, Table, Tag, Tooltip, Typography, Button, Modal, Space, Alert, Radio, message } from 'antd';
import { SettingOutlined, LinkOutlined, DeleteOutlined, EditOutlined, PlusOutlined, ThunderboltOutlined, FileExcelOutlined, TableOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { FAKER_TYPE_GROUPED_OPTIONS } from '@/lib/faker-types';
import { JoinDefinition } from '@/types/database';
import * as XLSX from 'xlsx';

const { Text } = Typography;

// Memoized faker options — computed once at module level
const MEMOIZED_FAKER_OPTIONS = FAKER_TYPE_GROUPED_OPTIONS;

// Custom Debounced Input to prevent store updates on every keystroke
function DebouncedInputNumber({
    value: initialValue,
    onChange,
    ...props
}: {
    value?: number;
    onChange: (value: number | null) => void;
    [key: string]: unknown
}) {
    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue]);

    return (
        <InputNumber
            {...props}
            value={value}
            onChange={(v) => setValue(v as number | undefined)}
            onBlur={() => {
                if (value !== initialValue) {
                    onChange(value ?? null);
                }
            }}
            onPressEnter={() => {
                if (value !== initialValue) {
                    onChange(value ?? null);
                }
            }}
        />
    );
}

function DebouncedSwitch({
    checked: initialChecked,
    onChange,
    ...props
}: {
    checked?: boolean;
    onChange: (checked: boolean) => void;
    [key: string]: unknown
}) {
    const [checked, setChecked] = useState(initialChecked);

    useEffect(() => {
        setChecked(initialChecked);
    }, [initialChecked]);

    const handleChange = (newChecked: boolean) => {
        setChecked(newChecked);
        // Dispatch to store asynchronously to let UI switch immediately
        setTimeout(() => onChange(newChecked), 50);
    };

    return <Switch {...props} checked={checked} onChange={handleChange} />;
}

function DebouncedSelect({
    value: initialValue,
    onChange,
    ...props
}: {
    value?: string;
    onChange: (value: string) => void;
    [key: string]: unknown
}) {
    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue]);

    const handleChange = (newValue: string) => {
        setValue(newValue);
        setTimeout(() => onChange(newValue), 50);
    };

    return <Select {...props} value={value} onChange={handleChange} />;
}

interface TableConfigProps {
    tableName: string;
}

function TableConfig({ tableName }: TableConfigProps) {
    // Individual selectors — only re-render when this specific data changes
    const config = useAppStore(useCallback(
        (s) => s.tableConfigs.get(tableName),
        [tableName]
    ));
    const schema = useAppStore((s) => s.schema);
    const joinDefinitions = useAppStore((s) => s.joinDefinitions);
    const updateTableConfig = useAppStore((s) => s.updateTableConfig);
    const updateColumnConfig = useAppStore((s) => s.updateColumnConfig);
    const addJoinDefinition = useAppStore((s) => s.addJoinDefinition);
    const removeJoinDefinition = useAppStore((s) => s.removeJoinDefinition);
    const fetchTableData = useAppStore((s) => s.fetchTableData);

    const hasGenerateJoin = useMemo(() => {
        return joinDefinitions.some(jd => jd.fromTable === tableName && jd.mode === 'generate');
    }, [joinDefinitions, tableName]);

    const tableInfo = useMemo(
        () => schema?.tables.find((t: { name: string }) => t.name === tableName),
        [schema, tableName]
    );

    // JOIN modal state
    const [joinModalOpen, setJoinModalOpen] = useState(false);
    const [joinColumn, setJoinColumn] = useState<string>('');
    const [targetTable, setTargetTable] = useState<string>('');
    const [targetColumn, setTargetColumn] = useState<string>('');
    const [targetData, setTargetData] = useState<Record<string, unknown>[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
    const [joinMode, setJoinMode] = useState<'existing' | 'select' | 'generate'>('existing');

    // Custom values modal state
    const [customModalOpen, setCustomModalOpen] = useState(false);
    const [customColumn, setCustomColumn] = useState<string>('');
    const [customValues, setCustomValues] = useState<string[]>([]);
    const [customUnique, setCustomUnique] = useState(false);
    const [loadingDbValues, setLoadingDbValues] = useState(false);
    const excelInputRef = useRef<HTMLInputElement>(null);

    const handleLoadFromDb = useCallback(async () => {
        if (!customColumn) return;
        setLoadingDbValues(true);
        try {
            const rows = await fetchTableData(tableName, [customColumn]);
            const values = rows
                .map(r => r[customColumn])
                .filter(v => v !== null && v !== undefined && String(v).trim() !== '')
                .map(v => String(v).trim());
            const distinct = Array.from(new Set(values));
            if (distinct.length === 0) {
                message.warning(`Cột "${customColumn}" trong bảng "${tableName}" chưa có dữ liệu.`);
            } else {
                setCustomValues(prev => Array.from(new Set([...prev, ...distinct])));
                message.success(`Đã tải ${distinct.length} giá trị duy nhất từ bảng.`);
            }
        } catch {
            message.error('Không thể tải dữ liệu từ bảng.');
        } finally {
            setLoadingDbValues(false);
        }
    }, [customColumn, tableName, fetchTableData]);

    const handleExcelImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const data = evt.target?.result;
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, { header: 1 });
                const values = rows
                    .map((row) => row[0])
                    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
                    .map((v) => String(v).trim());
                if (values.length === 0) {
                    message.warning('Không tìm thấy dữ liệu ở cột đầu tiên của Sheet 1.');
                } else {
                    setCustomValues((prev) => {
                        const merged = Array.from(new Set([...prev, ...values]));
                        return merged;
                    });
                    message.success(`Đã import ${values.length} giá trị từ Excel.`);
                }
            } catch {
                message.error('Không thể đọc file Excel. Vui lòng kiểm tra định dạng file.');
            } finally {
                // Reset input để có thể chọn lại cùng file
                if (excelInputRef.current) excelInputRef.current.value = '';
            }
        };
        reader.readAsArrayBuffer(file);
    }, []);

    const allTables = useMemo(() => schema?.tables || [], [schema]);

    const loadTargetData = useCallback(async (table: string, column: string) => {
        try {
            setLoadingData(true);
            const data = await fetchTableData(table, [column]);
            setTargetData(data);
        } catch {
            setTargetData([]);
        } finally {
            setLoadingData(false);
        }
    }, [fetchTableData]);

    // Load target data when target table + column changes
    useEffect(() => {
        if (targetTable && targetColumn && joinMode !== 'generate') {
            loadTargetData(targetTable, targetColumn);
        }
    }, [targetTable, targetColumn, joinMode, loadTargetData]);

    // ======= JOIN =======
    const openJoinModal = useCallback((columnName: string) => {
        setJoinColumn(columnName);
        setTargetTable('');
        setTargetColumn('');
        setTargetData([]);
        setSelectedIds([]);
        setJoinMode('existing');
        setJoinModalOpen(true);
    }, []);

    const handleSaveJoin = useCallback(() => {
        if (!joinColumn || !targetTable || !targetColumn) return;

        const join: JoinDefinition = {
            id: `join_${Date.now()}`,
            fromTable: tableName,
            fromColumn: joinColumn,
            toTable: targetTable,
            toColumn: targetColumn,
            selectedValues: joinMode === 'select' ? selectedIds : [],
            mode: joinMode,
        };

        addJoinDefinition(join);
        updateColumnConfig(tableName, joinColumn, { fakerType: '__join__', joinDefinitionId: join.id, customValues: undefined });
        setJoinModalOpen(false);
    }, [joinColumn, targetTable, targetColumn, selectedIds, joinMode, tableName, addJoinDefinition, updateColumnConfig]);

    const getJoinForColumn = useCallback((columnName: string): JoinDefinition | undefined => {
        return joinDefinitions.find((j: JoinDefinition) => j.fromTable === tableName && j.fromColumn === columnName);
    }, [joinDefinitions, tableName]);

    const handleRemoveJoin = useCallback((columnName: string) => {
        const join = getJoinForColumn(columnName);
        if (join) {
            removeJoinDefinition(join.id);
            updateColumnConfig(tableName, columnName, { joinDefinitionId: undefined, fakerType: 'lorem.word' });
        }
    }, [getJoinForColumn, removeJoinDefinition, updateColumnConfig, tableName]);

    // ======= Custom Values =======
    const openCustomModal = useCallback((columnName: string) => {
        const currentConfig = useAppStore.getState().tableConfigs.get(tableName);
        const colConfig = currentConfig?.columns.find(c => c.columnName === columnName);
        const existing = colConfig?.customValues?.map(v => String(v)) || [];
        setCustomColumn(columnName);
        setCustomValues(existing);
        setCustomUnique(colConfig?.uniqueCustomValues ?? false);
        setCustomModalOpen(true);
    }, [tableName]);

    const handleSaveCustom = useCallback(() => {
        if (!customColumn) return;
        if (customValues.length > 0) {
            updateColumnConfig(tableName, customColumn, {
                fakerType: '__custom__',
                customValues: customValues.map(v => {
                    const num = Number(v);
                    return isNaN(num) ? v : num;
                }),
                uniqueCustomValues: customUnique,
                joinDefinitionId: undefined,
            });
        } else {
            updateColumnConfig(tableName, customColumn, {
                fakerType: 'lorem.word',
                customValues: undefined,
                uniqueCustomValues: false,
            });
        }
        setCustomModalOpen(false);
    }, [customColumn, customValues, customUnique, updateColumnConfig, tableName]);

    const handleRemoveCustom = useCallback((columnName: string) => {
        updateColumnConfig(tableName, columnName, {
            fakerType: 'lorem.word',
            customValues: undefined,
            uniqueCustomValues: false,
        });
    }, [updateColumnConfig, tableName]);

    const targetTableColumns = useMemo(
        () => allTables.find((t: { name: string }) => t.name === targetTable)?.columns || [],
        [allTables, targetTable]
    );

    const columns = useMemo(() => [
        {
            title: 'Cột',
            dataIndex: 'columnName',
            key: 'columnName',
            width: 170,
            render: (name: string) => {
                const col = tableInfo?.columns.find((c: { name: string }) => c.name === name);
                return (
                    <span>
                        <Text strong>{name}</Text>
                        {col && <Tag color="blue" style={{ marginLeft: 6, fontSize: 10 }}>{col.dataType}</Tag>}
                    </span>
                );
            },
        },
        {
            title: 'Giới hạn',
            dataIndex: 'characterLimit',
            key: 'characterLimit',
            width: 90,
            render: (val: number | undefined, record: { columnName: string; skip?: boolean; customValues?: (string | number | boolean)[], fakerType?: string }) => {
                const isStringOrText = record.fakerType?.includes('lorem') || record.fakerType?.includes('string') || record.fakerType?.includes('person') || record.fakerType?.includes('company');
                const hasJoin = getJoinForColumn(record.columnName);
                const hasCustom = record.customValues && record.customValues.length > 0;

                if (record.skip || hasJoin || hasCustom || !isStringOrText) return null;

                return (
                    <Tooltip title="Giới hạn số ký tự random (ví dụ nhập 6 sẽ random text tối đa 6 ký tự)">
                        <DebouncedInputNumber
                            min={1}
                            max={10000}
                            value={val}
                            onChange={(v) => updateColumnConfig(tableName, record.columnName, { characterLimit: v || undefined })}
                            size="small"
                            placeholder="Ký tự"
                            style={{ width: '100%' }}
                        />
                    </Tooltip>
                );
            }
        },
        {
            title: 'Kiểu dữ liệu giả',
            dataIndex: 'fakerType',
            key: 'fakerType',
            width: 220,
            render: (val: string, record: { columnName: string; skip?: boolean; customValues?: (string | number | boolean)[] }) => {
                // Nếu có JOIN
                const join = getJoinForColumn(record.columnName);
                if (join) {
                    const modeLabel = join.mode === 'generate' ? 'Tạo mới' :
                        join.selectedValues.length > 0 ? `${join.selectedValues.length} giá trị` : 'Data có sẵn';
                    return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                            <Tag color="purple" style={{ margin: 0 }}>
                                <LinkOutlined /> {join.toTable}.{join.toColumn}
                            </Tag>
                            <Tooltip title={
                                join.mode === 'generate'
                                    ? 'Dùng ID vừa tạo trong bảng này'
                                    : join.selectedValues.length > 0
                                        ? `Random từ: [${join.selectedValues.join(', ')}]`
                                        : 'Random từ data có sẵn'
                            }>
                                <Tag color={join.mode === 'generate' ? 'green' : 'gold'} style={{ margin: 0, fontSize: 10 }}>
                                    {join.mode === 'generate' && <ThunderboltOutlined />} {modeLabel}
                                </Tag>
                            </Tooltip>
                        </div>
                    );
                }

                // Nếu có custom values
                if (record.customValues && record.customValues.length > 0) {
                    return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                            <Tag color="cyan" style={{ margin: 0 }}>
                                <EditOutlined /> Tự điền
                            </Tag>
                            <Tooltip title={`Random từ: [${record.customValues.join(', ')}]`}>
                                <Tag color="gold" style={{ margin: 0, fontSize: 10 }}>
                                    {record.customValues.length} giá trị
                                </Tag>
                            </Tooltip>
                        </div>
                    );
                }

                // Mặc định: faker dropdown
                return (
                    <DebouncedSelect
                        value={val}
                        onChange={(v: string) => updateColumnConfig(tableName, record.columnName, { fakerType: v, customValues: undefined })}
                        options={MEMOIZED_FAKER_OPTIONS}
                        showSearch
                        style={{ width: '100%' }}
                        disabled={record.skip}
                        filterOption={(input: string, option: { label?: string, value?: string } | undefined) =>
                            (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())
                        }
                        size="small"
                        placeholder="Chọn kiểu dữ liệu"
                        virtual
                    />
                );
            },
        },
        {
            title: '',
            key: 'actions',
            width: 140,
            render: (_: unknown, record: { columnName: string; skip?: boolean; customValues?: (string | number | boolean)[] }) => {
                const join = getJoinForColumn(record.columnName);
                const hasCustom = record.customValues && record.customValues.length > 0;

                if (join) {
                    return (
                        <Tooltip title="Xóa JOIN">
                            <Button type="text" danger icon={<DeleteOutlined />} size="small" onClick={() => handleRemoveJoin(record.columnName)} />
                        </Tooltip>
                    );
                }

                if (hasCustom) {
                    return (
                        <Space size={2}>
                            <Tooltip title="Sửa giá trị tự điền">
                                <Button type="link" icon={<EditOutlined />} size="small" onClick={() => openCustomModal(record.columnName)} />
                            </Tooltip>
                            <Tooltip title="Xóa giá trị tự điền">
                                <Button type="text" danger icon={<DeleteOutlined />} size="small" onClick={() => handleRemoveCustom(record.columnName)} />
                            </Tooltip>
                        </Space>
                    );
                }

                return (
                    <Space size={2}>
                        <Tooltip title="Lấy dữ liệu từ bảng khác (JOIN)">
                            <Button type="link" icon={<LinkOutlined />} size="small" onClick={() => openJoinModal(record.columnName)} disabled={record.skip}>
                                JOIN
                            </Button>
                        </Tooltip>
                        <Tooltip title="Tự điền giá trị → random từ danh sách">
                            <Button type="link" icon={<PlusOutlined />} size="small" onClick={() => openCustomModal(record.columnName)} disabled={record.skip}>
                                Tự điền
                            </Button>
                        </Tooltip>
                    </Space>
                );
            },
        },
        {
            title: 'Bỏ qua',
            dataIndex: 'skip',
            key: 'skip',
            width: 70,
            render: (val: boolean, record: { columnName: string }) => (
                <DebouncedSwitch
                    checked={val}
                    size="small"
                    onChange={(checked: boolean) => updateColumnConfig(tableName, record.columnName, { skip: checked })}
                />
            ),
        },
    ], [
        tableInfo,
        tableName,
        getJoinForColumn,
        updateColumnConfig,
        handleRemoveJoin,
        openCustomModal,
        handleRemoveCustom,
        openJoinModal
    ]);

    if (!config || !tableInfo) return null;

    return (
        <>
            <Card
                className="table-config-card"
                title={
                    <span>
                        <SettingOutlined style={{ marginRight: 8 }} />
                        {tableName}
                    </span>
                }
                extra={
                    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                        {hasGenerateJoin && (
                            <span className="multiplier-config">
                                <Tooltip title="Mỗi Row của bảng Parent sẽ sinh ra tương ứng N Row ở bảng này.">
                                    <Text type="secondary" style={{ marginRight: 8 }}>Hệ số nhân:</Text>
                                </Tooltip>
                                <DebouncedInputNumber
                                    min={1}
                                    max={1000}
                                    value={config.multiplier}
                                    onChange={(v) => updateTableConfig(tableName, { multiplier: v || undefined })}
                                    size="small"
                                    placeholder="Tùy chọn"
                                    style={{ width: 100 }}
                                />
                            </span>
                        )}
                        <span className="row-count-config">
                            <Tooltip title={hasGenerateJoin && config.multiplier ? "Số dòng sẽ được tính tự động: [Dòng bảng cha] x [Hệ số nhân]" : ""}>
                                <Text type="secondary" style={{ marginRight: 8 }}>Số dòng Base:</Text>
                                <DebouncedInputNumber
                                    min={1}
                                    max={10000}
                                    value={config.rowCount}
                                    onChange={(v) => updateTableConfig(tableName, { rowCount: v || 10 })}
                                    size="small"
                                    style={{ width: 100 }}
                                    disabled={hasGenerateJoin && config.multiplier !== undefined && config.multiplier > 0}
                                />
                            </Tooltip>
                        </span>
                    </div>
                }
                size="small"
                bordered={false}
            >
                <Table
                    dataSource={config.columns}
                    columns={columns}
                    rowKey="columnName"
                    pagination={false}
                    size="small"
                    className="config-table"
                />
            </Card>

            {/* ===== JOIN Modal ===== */}
            <Modal
                title={<><LinkOutlined style={{ marginRight: 8 }} />Cấu hình JOIN cho cột: {joinColumn}</>}
                open={joinModalOpen}
                onOk={handleSaveJoin}
                onCancel={() => setJoinModalOpen(false)}
                width={650}
                okText="Lưu JOIN"
                cancelText="Hủy"
                className="join-modal"
                okButtonProps={{ disabled: !targetTable || !targetColumn }}
            >
                <Alert
                    message={`Cột "${joinColumn}" sẽ được điền dữ liệu từ bảng khác thay vì faker.`}
                    description="Chọn bảng đích, cột chứa ID, và chế độ lấy dữ liệu."
                    type="info"
                    showIcon
                    style={{ marginBottom: 16 }}
                />

                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    <div>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>Bảng đích (chứa ID gốc):</Text>
                        <Select
                            placeholder="Chọn bảng..."
                            value={targetTable || undefined}
                            onChange={(v: string) => { setTargetTable(v); setTargetColumn(''); setTargetData([]); setSelectedIds([]); }}
                            options={allTables.map((t: { name: string; schema: string }) => ({ label: `${t.schema}.${t.name}`, value: t.name }))}
                            showSearch
                            style={{ width: '100%' }}
                            filterOption={(input: string, option) => (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())}
                            virtual
                        />
                    </div>

                    <div>
                        <Text strong style={{ display: 'block', marginBottom: 4 }}>Cột chứa ID:</Text>
                        <Select
                            placeholder="Chọn cột..."
                            value={targetColumn || undefined}
                            onChange={(v: string) => { setTargetColumn(v); setSelectedIds([]); }}
                            options={targetTableColumns.map((c: { name: string; dataType: string }) => ({ label: `${c.name} (${c.dataType})`, value: c.name }))}
                            showSearch
                            style={{ width: '100%' }}
                            disabled={!targetTable}
                            filterOption={(input: string, option) => (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())}
                            virtual
                        />
                    </div>

                    {targetTable && targetColumn && (
                        <>
                            {/* === Chế độ JOIN === */}
                            <div>
                                <Text strong style={{ display: 'block', marginBottom: 8 }}>Chế độ lấy dữ liệu:</Text>
                                <Radio.Group
                                    value={joinMode}
                                    onChange={e => { setJoinMode(e.target.value); setSelectedIds([]); }}
                                    style={{ width: '100%' }}
                                >
                                    <Space direction="vertical" style={{ width: '100%' }}>
                                        <Radio value="existing" style={{ fontSize: 13 }}>
                                            <Text strong>Data có sẵn</Text>
                                            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginLeft: 22 }}>
                                                Random từ data đã có trong bảng đích
                                            </Text>
                                        </Radio>
                                        <Radio value="select" style={{ fontSize: 13 }}>
                                            <Text strong>Chọn / Tự nhập giá trị</Text>
                                            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginLeft: 22 }}>
                                                Nhập hoặc chọn danh sách ID cụ thể để random
                                            </Text>
                                        </Radio>
                                        <Radio value="generate" style={{ fontSize: 13 }}>
                                            <Text strong>
                                                Dùng ID vừa tạo (cross-table)
                                            </Text>
                                            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginLeft: 22 }}>
                                                VD: Insert 100 dòng bảng A → bảng B dùng 100 ID vừa tạo ở bảng A
                                            </Text>
                                        </Radio>
                                    </Space>
                                </Radio.Group>
                            </div>

                            {/* === Generate mode info === */}
                            {joinMode === 'generate' && (
                                <Alert
                                    message="Cross-table INSERT"
                                    description={`Khi chạy: Bảng "${targetTable}" sẽ được insert trước → các ID mới tạo sẽ được dùng cho cột "${joinColumn}" trong bảng "${tableName}". Đảm bảo bảng "${targetTable}" cũng được chọn để generate.`}
                                    type="success"
                                    showIcon
                                />
                            )}

                            {/* === Select mode: nhập hoặc chọn ID === */}
                            {joinMode === 'select' && (
                                <div>
                                    <Text strong style={{ display: 'block', marginBottom: 4 }}>
                                        Nhập hoặc chọn ID:
                                    </Text>
                                    <Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: 12 }}>
                                        Gõ giá trị + Enter, hoặc tick chọn từ bảng bên dưới.
                                    </Text>

                                    <Select
                                        mode="tags"
                                        style={{ width: '100%', marginBottom: 12 }}
                                        placeholder="Gõ giá trị + Enter (ví dụ: 1, 2, abc, guid-xxx...)"
                                        value={selectedIds.map(String)}
                                        onChange={(values: string[]) => {
                                            setSelectedIds(values.map(v => {
                                                const num = Number(v);
                                                return isNaN(num) ? v : num;
                                            }));
                                        }}
                                        tokenSeparators={[',']}
                                        open={false}
                                        suffixIcon={null}
                                    />

                                    {loadingData ? (
                                        <div style={{ textAlign: 'center', paddingBlock: 16 }}>
                                            <Text type="secondary">Đang tải data từ bảng đích...</Text>
                                        </div>
                                    ) : targetData.length > 0 && (
                                        <Table
                                            dataSource={targetData.map((row, idx) => ({ key: idx, value: row[targetColumn] }))}
                                            columns={[
                                                {
                                                    title: targetColumn,
                                                    dataIndex: 'value',
                                                    render: (v: unknown) => String(v),
                                                },
                                            ]}
                                            rowSelection={{
                                                type: 'checkbox',
                                                selectedRowKeys: selectedIds.map((id) =>
                                                    targetData.findIndex((r) => String(r[targetColumn]) === String(id))
                                                ).filter(i => i >= 0),
                                                onChange: (_, rows: { value: unknown }[]) => {
                                                    const fromTable = rows.map(r => {
                                                        const v = r.value;
                                                        const num = Number(v);
                                                        return isNaN(num) ? String(v) : num;
                                                    });
                                                    const manualOnly = selectedIds.filter(id => {
                                                        return !targetData.some(r => String(r[targetColumn]) === String(id));
                                                    });
                                                    setSelectedIds([...manualOnly, ...fromTable]);
                                                },
                                            }}
                                            size="small"
                                            pagination={{ pageSize: 8, size: 'small' }}
                                            scroll={{ y: 200 }}
                                        />
                                    )}

                                    {selectedIds.length > 0 && (
                                        <Alert
                                            message={`Đã chọn ${selectedIds.length} giá trị: [${selectedIds.join(', ')}]`}
                                            type="success"
                                            showIcon
                                            style={{ marginTop: 8 }}
                                        />
                                    )}
                                </div>
                            )}

                            {/* === Existing mode: hiển thị data có sẵn === */}
                            {joinMode === 'existing' && (
                                <div>
                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                        {loadingData
                                            ? 'Đang tải data...'
                                            : targetData.length > 0
                                                ? `Bảng đích có ${targetData.length} bản ghi → sẽ random từ đó.`
                                                : 'Bảng đích chưa có data. Cân nhắc dùng chế độ "Dùng ID vừa tạo" nếu bạn generate bảng đích cùng lúc.'
                                        }
                                    </Text>
                                </div>
                            )}
                        </>
                    )}
                </Space>
            </Modal>

            {/* ===== Custom Values Modal ===== */}
            <Modal
                title={<><EditOutlined style={{ marginRight: 8 }} />Tự điền giá trị cho cột: {customColumn}</>}
                open={customModalOpen}
                onOk={handleSaveCustom}
                onCancel={() => setCustomModalOpen(false)}
                width={550}
                okText="Lưu"
                cancelText="Hủy"
                className="custom-modal"
            >
                <Alert
                    message="Nhập danh sách giá trị, khi tạo data sẽ random từ danh sách này."
                    description="Gõ từng giá trị rồi nhấn Enter. Có thể nhập số, chữ, GUID... Dùng dấu phẩy để phân tách nhiều giá trị cùng lúc."
                    type="info"
                    showIcon
                    style={{ marginBottom: 16 }}
                />

                {/* Excel import + Load from DB */}
                <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <input
                        ref={excelInputRef}
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        style={{ display: 'none' }}
                        onChange={handleExcelImport}
                    />
                    <Button
                        icon={<FileExcelOutlined />}
                        onClick={() => excelInputRef.current?.click()}
                        style={{ borderColor: '#52c41a', color: '#52c41a' }}
                        size="small"
                    >
                        Import từ Excel (Sheet 1 · Cột 1)
                    </Button>
                    <Button
                        icon={<TableOutlined />}
                        onClick={handleLoadFromDb}
                        loading={loadingDbValues}
                        style={{ borderColor: '#1890ff', color: '#1890ff' }}
                        size="small"
                    >
                        Lấy từ DB ({tableName}.{customColumn})
                    </Button>
                    <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', width: '100%' }}>
                        Excel: đọc cột đầu tiên Sheet 1 · DB: lấy tất cả giá trị distinct trong cột hiện tại
                    </Typography.Text>
                </div>

                <div style={{ maxHeight: 120, overflowY: 'auto', border: '1px solid #d9d9d9', borderRadius: 6 }}>
                <Select
                    mode="tags"
                    style={{ width: '100%' }}
                    variant="borderless"
                    placeholder="Gõ giá trị + Enter (ví dụ: active, inactive, pending...)"
                    value={customValues}
                    onChange={(values: string[]) => setCustomValues(values)}
                    tokenSeparators={[',']}
                    open={false}
                    suffixIcon={null}
                    onInputKeyDown={(e) => {
                        // If user presses Enter and the input is empty (no pending text to tokenize), save the modal
                        if (e.key === 'Enter' && !(e.target as HTMLInputElement).value) {
                            e.preventDefault();
                            handleSaveCustom();
                        }
                    }}
                />
                </div>

                {/* Unique toggle */}
                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Switch
                        size="small"
                        checked={customUnique}
                        onChange={setCustomUnique}
                    />
                    <Text style={{ fontSize: 13 }}>Unique — mỗi bản ghi không trùng giá trị</Text>
                    <Tooltip title="Khi bật, các dòng được tạo sẽ lần lượt lấy từng giá trị khác nhau (không lặp lại trong mỗi chu kỳ). Nếu số dòng > số giá trị thì bắt đầu chu kỳ mới.">
                        <Text type="secondary" style={{ fontSize: 11, cursor: 'help' }}>(?)</Text>
                    </Tooltip>
                </div>

       
            </Modal>
        </>
    );
}

export default memo(TableConfig);
