'use client';

import React, { useState, useEffect } from 'react';
import { Card, Select, Button, Tag, Modal, Table, InputNumber, Space, Typography, Divider, Alert, Empty } from 'antd';
import { PlusOutlined, DeleteOutlined, SwapRightOutlined, LinkOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { JoinDefinition } from '@/types/database';

const { Text, Title } = Typography;

export default function JoinConfig() {
    const { schema, selectedTables, joinDefinitions, addJoinDefinition, removeJoinDefinition, updateJoinDefinition, fetchTableData } = useAppStore();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newJoin, setNewJoin] = useState<Partial<JoinDefinition>>({});
    const [targetData, setTargetData] = useState<Record<string, unknown>[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

    // Load target table data when target table + column changes
    useEffect(() => {
        if (newJoin.toTable && newJoin.toColumn) {
            loadTargetData(newJoin.toTable, newJoin.toColumn);
        }
    }, [newJoin.toTable, newJoin.toColumn]);

    const loadTargetData = async (table: string, column: string) => {
        try {
            setLoadingData(true);
            const data = await fetchTableData(table, [column]);
            setTargetData(data);
        } catch (e) {
            console.error('Failed to load target data:', e);
            setTargetData([]);
        } finally {
            setLoadingData(false);
        }
    };

    const allTables = schema?.tables || [];

    const handleAddJoin = () => {
        if (!newJoin.fromTable || !newJoin.fromColumn || !newJoin.toTable || !newJoin.toColumn) return;

        const join: JoinDefinition = {
            id: `join_${Date.now()}`,
            fromTable: newJoin.fromTable,
            fromColumn: newJoin.fromColumn,
            toTable: newJoin.toTable,
            toColumn: newJoin.toColumn,
            selectedValues: selectedIds,
            mode: selectedIds.length > 0 ? 'select' : 'existing',
        };

        addJoinDefinition(join);
        setIsModalOpen(false);
        setNewJoin({});
        setSelectedIds([]);
        setTargetData([]);
    };

    const fromTableColumns = allTables.find(t => t.name === newJoin.fromTable)?.columns || [];
    const toTableColumns = allTables.find(t => t.name === newJoin.toTable)?.columns || [];

    return (
        <div className="join-config">
            <div className="join-header">
                <Title level={5} style={{ margin: 0 }}>
                    <LinkOutlined style={{ marginRight: 8 }} />
                    JOIN Definitions
                </Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setIsModalOpen(true)}
                    size="small"
                    disabled={selectedTables.length < 1}
                >
                    Add JOIN
                </Button>
            </div>

            {joinDefinitions.length === 0 ? (
                <Empty description="No JOIN definitions yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
                <div className="join-list">
                    {joinDefinitions.map(join => (
                        <Card key={join.id} size="small" className="join-item" bordered={false}>
                            <div className="join-item-content">
                                <Tag color="cyan">{join.fromTable}</Tag>
                                <Text type="secondary">.{join.fromColumn}</Text>
                                <SwapRightOutlined style={{ margin: '0 8px', color: '#faad14' }} />
                                <Tag color="green">{join.toTable}</Tag>
                                <Text type="secondary">.{join.toColumn}</Text>
                                {join.selectedValues.length > 0 && (
                                    <Tag color="purple" style={{ marginLeft: 8 }}>
                                        Random from: [{join.selectedValues.join(', ')}]
                                    </Tag>
                                )}
                                <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    size="small"
                                    onClick={() => removeJoinDefinition(join.id)}
                                    style={{ marginLeft: 'auto' }}
                                />
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Modal
                title="Add JOIN Definition"
                open={isModalOpen}
                onOk={handleAddJoin}
                onCancel={() => { setIsModalOpen(false); setNewJoin({}); setSelectedIds([]); setTargetData([]); }}
                width={700}
                okText="Add JOIN"
                className="join-modal"
            >
                <Alert
                    message="Thiết lập JOIN: Cột ở bảng nguồn sẽ reference tới cột ở bảng đích. Chọn các ID cụ thể để random, hoặc để trống để lấy từ data có sẵn."
                    type="info"
                    showIcon
                    style={{ marginBottom: 16 }}
                />

                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                <Divider orientation={"left" as any}>Source (Bảng chứa FK)</Divider>
                <Space style={{ width: '100%', marginBottom: 16 }} direction="vertical">
                    <Select
                        placeholder="Chọn bảng nguồn"
                        value={newJoin.fromTable}
                        onChange={(v) => setNewJoin({ ...newJoin, fromTable: v, fromColumn: undefined })}
                        options={allTables.map(t => ({ label: `${t.schema}.${t.name}`, value: t.name }))}
                        showSearch
                        style={{ width: '100%' }}
                        filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                    />
                    <Select
                        placeholder="Chọn cột"
                        value={newJoin.fromColumn}
                        onChange={(v) => setNewJoin({ ...newJoin, fromColumn: v })}
                        options={fromTableColumns.map(c => ({ label: `${c.name} (${c.dataType})`, value: c.name }))}
                        showSearch
                        style={{ width: '100%' }}
                        disabled={!newJoin.fromTable}
                        filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                    />
                </Space>

                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                <Divider orientation={"left" as any}>Target (Bảng chứa ID gốc)</Divider>
                <Space style={{ width: '100%', marginBottom: 16 }} direction="vertical">
                    <Select
                        placeholder="Chọn bảng đích"
                        value={newJoin.toTable}
                        onChange={(v) => setNewJoin({ ...newJoin, toTable: v, toColumn: undefined })}
                        options={allTables.map(t => ({ label: `${t.schema}.${t.name}`, value: t.name }))}
                        showSearch
                        style={{ width: '100%' }}
                        filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                    />
                    <Select
                        placeholder="Chọn cột ID"
                        value={newJoin.toColumn}
                        onChange={(v) => setNewJoin({ ...newJoin, toColumn: v })}
                        options={toTableColumns.map(c => ({ label: `${c.name} (${c.dataType})`, value: c.name }))}
                        showSearch
                        style={{ width: '100%' }}
                        disabled={!newJoin.toTable}
                        filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                    />
                </Space>

                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                <Divider orientation={"left" as any}>Chọn giá trị để Random (tùy chọn)</Divider>
                {newJoin.toTable && newJoin.toColumn ? (
                    <>
                        <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
                            Chọn các ID muốn random. Ví dụ chọn 1, 2, 3, 4 thì khi fake sẽ random trong 4 ID đó.
                            Nếu không chọn → lấy random từ data có sẵn trong bảng.
                        </Text>
                        {targetData.length > 0 ? (
                            <Table
                                dataSource={targetData.map((row, idx) => ({ key: idx, value: row[newJoin.toColumn!] }))}
                                columns={[
                                    {
                                        title: newJoin.toColumn,
                                        dataIndex: 'value',
                                        render: (v: unknown) => String(v),
                                    },
                                ]}
                                rowSelection={{
                                    type: 'checkbox',
                                    selectedRowKeys: selectedIds.map(id => targetData.findIndex(r => r[newJoin.toColumn!] === id)),
                                    onChange: (_, rows) => {
                                        setSelectedIds(rows.map(r => r.value as string | number));
                                    },
                                }}
                                loading={loadingData}
                                size="small"
                                pagination={{ pageSize: 10, size: 'small' }}
                                scroll={{ y: 300 }}
                            />
                        ) : (
                            <div style={{ textAlign: 'center', padding: '16px' }}>
                                <Text type="secondary">{loadingData ? 'Loading...' : 'Không có data trong bảng đích. Nhập ID thủ công:'}</Text>
                                <InputNumber
                                    placeholder="Nhập ID"
                                    style={{ width: '100%', marginTop: 8 }}
                                    onPressEnter={(e) => {
                                        const val = Number((e.target as HTMLInputElement).value);
                                        if (val && !selectedIds.includes(val)) {
                                            setSelectedIds([...selectedIds, val]);
                                        }
                                    }}
                                />
                                <div style={{ marginTop: 8 }}>
                                    {selectedIds.map(id => (
                                        <Tag
                                            key={String(id)}
                                            closable
                                            onClose={() => setSelectedIds(selectedIds.filter(i => i !== id))}
                                            color="purple"
                                        >
                                            {String(id)}
                                        </Tag>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <Text type="secondary">Chọn bảng đích và cột trước</Text>
                )}
            </Modal>
        </div>
    );
}
