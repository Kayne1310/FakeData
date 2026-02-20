'use client';

import React from 'react';
import { Modal, Table, Tag, Tabs, Typography, Empty, Spin, Alert } from 'antd';
import { EyeOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface DataPreviewProps {
    open: boolean;
    onClose: () => void;
    data: Record<string, Record<string, unknown>[]> | null;
    loading: boolean;
    joinColumns: string[];
}

export default function DataPreview({ open, onClose, data, loading, joinColumns }: DataPreviewProps) {
    if (!data && !loading) return null;

    const tableNames = data ? Object.keys(data) : [];

    const items = tableNames.map(tableName => {
        const rows = data![tableName];
        if (!rows || rows.length === 0) return {
            key: tableName,
            label: tableName,
            children: <Empty description="Không có dữ liệu xem trước" />,
        };

        const columns = Object.keys(rows[0]).map(key => ({
            title: (
                <span>
                    {key}
                    {joinColumns.includes(key) && <Tag color="purple" style={{ marginLeft: 4, fontSize: 9 }}>JOIN</Tag>}
                </span>
            ),
            dataIndex: key,
            key,
            render: (val: unknown) => {
                const strVal = val === null || val === undefined ? 'NULL' : String(val);
                const isJoined = joinColumns.includes(key);
                return (
                    <Text style={isJoined ? { color: '#b39ddb', fontWeight: 600 } : undefined}>
                        {strVal.length > 50 ? strVal.substring(0, 50) + '...' : strVal}
                    </Text>
                );
            },
        }));

        return {
            key: tableName,
            label: (
                <span>
                    {tableName}
                    <Tag style={{ marginLeft: 6 }}>{rows.length} dòng</Tag>
                </span>
            ),
            children: (
                <Table
                    dataSource={rows.map((r, i) => ({ ...r, __key: i }))}
                    columns={columns}
                    rowKey="__key"
                    pagination={false}
                    size="small"
                    scroll={{ x: 'max-content' }}
                />
            ),
        };
    });

    return (
        <Modal
            title={<><EyeOutlined style={{ marginRight: 8 }} />Xem trước dữ liệu</>}
            open={open}
            onCancel={onClose}
            width={900}
            footer={null}
            className="preview-modal"
        >
            {loading ? (
                <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" tip="Đang tạo dữ liệu xem trước..." /></div>
            ) : (
                <>
                    <Alert
                        message="Xem trước: Hiển thị tối đa 10 dòng mỗi bảng. Cột JOIN được đánh dấu màu tím."
                        type="info"
                        showIcon
                        style={{ marginBottom: 16 }}
                    />
                    <Tabs items={items} />
                </>
            )}
        </Modal>
    );
}
