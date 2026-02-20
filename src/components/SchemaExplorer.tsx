'use client';

import React from 'react';
import { Tree, Spin, Tag, Empty, Input, Badge, Tooltip } from 'antd';
import { TableOutlined, KeyOutlined, FieldNumberOutlined, SearchOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';

export default function SchemaExplorer() {
    const { schema, isLoadingSchema, selectedTables, toggleTable } = useAppStore();
    const [searchText, setSearchText] = useState('');

    if (isLoadingSchema) {
        return <div className="schema-loading"><Spin size="large" tip="Đang tải schema..." /></div>;
    }

    if (!schema || schema.tables.length === 0) {
        return <Empty description="Không tìm thấy bảng nào" />;
    }

    const filteredTables = schema.tables.filter(t =>
        t.name.toLowerCase().includes(searchText.toLowerCase())
    );

    const treeData = filteredTables.map(table => ({
        title: (
            <span className="tree-table-title">
                <TableOutlined style={{ marginRight: 6, color: '#1890ff' }} />
                <span>{table.schema ? `${table.schema}.` : ''}{table.name}</span>
                <Badge
                    count={table.columns.length}
                    style={{ backgroundColor: '#52c41a', marginLeft: 8, fontSize: 10 }}
                    size="small"
                />
            </span>
        ),
        key: table.name,
        children: table.columns.map(col => ({
            title: (
                <span className="tree-column-title">
                    {col.isPrimaryKey ? (
                        <Tooltip title="Khóa chính"><KeyOutlined style={{ color: '#faad14', marginRight: 4 }} /></Tooltip>
                    ) : col.isAutoIncrement ? (
                        <Tooltip title="Tự tăng"><FieldNumberOutlined style={{ color: '#722ed1', marginRight: 4 }} /></Tooltip>
                    ) : null}
                    <span className="col-name">{col.name}</span>
                    <Tag color="blue" style={{ marginLeft: 8, fontSize: 11 }}>{col.dataType}</Tag>
                    {col.nullable && <Tag color="orange" style={{ fontSize: 10 }}>NULL</Tag>}
                    {col.maxLength && <Tag color="default" style={{ fontSize: 10 }}>({col.maxLength})</Tag>}
                </span>
            ),
            key: `${table.name}.${col.name}`,
            isLeaf: true,
            checkable: false,
            selectable: false,
        })),
    }));

    return (
        <div className="schema-explorer">
            <Input
                placeholder="Tìm bảng..."
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{ marginBottom: 12 }}
                allowClear
            />
            <div className="schema-tree-wrapper">
                <Tree
                    checkable
                    checkedKeys={selectedTables}
                    onCheck={(checked) => {
                        const checkedKeys = Array.isArray(checked) ? checked : checked.checked;
                        const current = selectedTables;
                        const newKeys = checkedKeys as string[];

                        const added = newKeys.filter(k => !current.includes(k) && !k.includes('.'));
                        const removed = current.filter(k => !newKeys.includes(k));

                        added.forEach(tableName => {
                            const table = schema?.tables.find(t => t.name === tableName);
                            if (table) toggleTable(tableName, table.schema);
                        });
                        removed.forEach(tableName => {
                            const table = schema?.tables.find(t => t.name === tableName);
                            if (table) toggleTable(tableName, table.schema);
                        });
                    }}
                    treeData={treeData}
                    defaultExpandAll={false}
                    className="schema-tree"
                    selectable={false}
                />
            </div>
        </div>
    );
}
