'use client';

import React, { useEffect, useState } from 'react';
import { Modal, Table, Button, Popconfirm, message } from 'antd';
import { DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';

interface HistoryModalProps {
    open: boolean;
    onClose: () => void;
}

export default function HistoryModal({ open, onClose }: HistoryModalProps) {
    const { connectionConfig, loadHistory, checkHistory } = useAppStore();
    const [historyList, setHistoryList] = useState<any[]>([]);

    const fetchHistory = () => {
        if (!connectionConfig) return;
        const dbKey = connectionConfig.host + '_' + connectionConfig.database;
        const historyKey = `fake_data_history_${dbKey}`;
        const str = localStorage.getItem(historyKey);
        if (str) {
            try {
                const arr = JSON.parse(str);
                if (Array.isArray(arr)) {
                    setHistoryList(arr.reverse()); // Show newest first
                }
            } catch (e) {
                console.error('Failed to parse history', e);
            }
        } else {
            setHistoryList([]);
        }
    };

    useEffect(() => {
        if (open) {
            fetchHistory();
        }
    }, [open, connectionConfig]);

    const handleDelete = (id: string) => {
        if (!connectionConfig) return;
        const dbKey = connectionConfig.host + '_' + connectionConfig.database;
        const historyKey = `fake_data_history_${dbKey}`;

        const newList = historyList.filter(h => h.id !== id);
        localStorage.setItem(historyKey, JSON.stringify(newList.reverse())); // REverse back to correct order
        setHistoryList(newList);
        checkHistory(); // Update store state
        message.success('Đã xoá lịch sử cấu hình');
    };

    const handleRestore = (id: string) => {
        loadHistory(id);
        message.success('Đã tải lại cấu hình thành công!');
        onClose();
    };

    const columns = [
        {
            title: 'Tên / Thời gian',
            dataIndex: 'name',
            key: 'name',
            render: (text: string) => <strong>{text}</strong>
        },
        {
            title: 'Bảng đã chọn',
            dataIndex: 'selectedTables',
            key: 'selectedTables',
            render: (tables: string[]) => tables?.length > 0 ? tables.join(', ') : 'Không có'
        },
        {
            title: 'Hành động',
            key: 'actions',
            width: 150,
            render: (_: any, record: any) => (
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button
                        type="primary"
                        size="small"
                        icon={<ReloadOutlined />}
                        onClick={() => handleRestore(record.id)}
                    >
                        Khôi phục
                    </Button>
                    <Popconfirm
                        title="Bạn có chắc chắn muốn xoá lịch sử này?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Xoá"
                        cancelText="Huỷ"
                    >
                        <Button danger size="small" icon={<DeleteOutlined />} />
                    </Popconfirm>
                </div>
            )
        }
    ];

    return (
        <Modal
            title="Lịch sử các lần tạo dữ liệu"
            open={open}
            onCancel={onClose}
            footer={null}
            width={700}
        >
            <Table
                columns={columns}
                dataSource={historyList}
                rowKey="id"
                pagination={{ pageSize: 5 }}
            />
        </Modal>
    );
}
