'use client';

import React, { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Select, Button, Card, Alert, Segmented, Typography, Popconfirm } from 'antd';
import { DatabaseOutlined, LinkOutlined, ThunderboltOutlined, HistoryOutlined, DeleteOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { DatabaseConfig, DatabaseType } from '@/types/database';

const { Text } = Typography;

export default function ConnectionForm() {
    const { connect, isConnecting, connectionError, isConnected } = useAppStore();
    const [mode, setMode] = useState<'manual' | 'connectionString'>('manual');
    const [history, setHistory] = useState<DatabaseConfig[]>([]);
    const [form] = Form.useForm();

    // Auto-load config and history from localStorage on mount
    useEffect(() => {
        const savedHistory = localStorage.getItem('db_connection_history');
        if (savedHistory) {
            try {
                const parsedHistory: DatabaseConfig[] = JSON.parse(savedHistory);
                setHistory(parsedHistory);
            } catch (error) {
                console.error('Failed to parse history', error);
            }
        }

        const savedConfig = localStorage.getItem('db_connection_config');
        if (savedConfig) {
            try {
                const config: DatabaseConfig = JSON.parse(savedConfig);
                form.setFieldsValue({
                    type: config.type,
                    host: config.host,
                    port: config.port,
                    user: config.user,
                    password: config.password,
                    database: config.database,
                    connectionString: config.connectionString,
                });
                if (config.useConnectionString) {
                    setMode('connectionString');
                }
            } catch (error) {
                console.error('Failed to parse saved connection config', error);
            }
        }
    }, [form]);

    const handleConnect = async (values: Record<string, string | number>) => {
        const config: DatabaseConfig = {
            type: values.type as DatabaseType,
            host: String(values.host || ''),
            port: Number(values.port || 1433),
            user: String(values.user || ''),
            password: String(values.password || ''),
            database: String(values.database || ''),
            connectionString: String(values.connectionString || ''),
            useConnectionString: mode === 'connectionString',
        };

        // Save to localStorage
        localStorage.setItem('db_connection_config', JSON.stringify(config));

        // Update history
        setHistory(prev => {
            // Remove exact duplicates
            const filtered = prev.filter(h => h.database !== config.database || h.host !== config.host);
            const nextHistory = [config, ...filtered].slice(0, 5); // Keep last 5
            localStorage.setItem('db_connection_history', JSON.stringify(nextHistory));
            return nextHistory;
        });

        await connect(config);
    };

    const handleQuickLogin = (config: DatabaseConfig) => {
        form.setFieldsValue(config);
        setMode(config.useConnectionString ? 'connectionString' : 'manual');
        handleConnect(config as unknown as Record<string, string | number>); // Auto trigger submit
    };

    const defaultPorts: Record<string, number> = { mssql: 1433, postgresql: 5432, mysql: 3306 };

    return (
        <div className="connection-form-wrapper">
            <Card className="connection-card" bordered={false}>
                <div className="connection-header">
                    <DatabaseOutlined className="connection-icon" />
                    <h2>Kết nối Cơ sở dữ liệu</h2>
                    <p>Nhập thông tin kết nối để bắt đầu tạo dữ liệu giả</p>
                </div>

                {connectionError && (
                    <Alert message="Lỗi kết nối" description={connectionError} type="error" showIcon closable style={{ marginBottom: 24 }} />
                )}

                {isConnected && (
                    <Alert message="Đã kết nối thành công!" type="success" showIcon style={{ marginBottom: 24 }} />
                )}

                <Segmented
                    value={mode}
                    onChange={(v) => setMode(v as 'manual' | 'connectionString')}
                    options={[
                        { label: 'Nhập thủ công', value: 'manual', icon: <DatabaseOutlined /> },
                        { label: 'Connection String', value: 'connectionString', icon: <LinkOutlined /> },
                    ]}
                    block
                    style={{ marginBottom: 24 }}
                />

                <Form form={form} layout="vertical" onFinish={handleConnect} initialValues={{ type: 'mssql', host: 'localhost', port: 1433 }}>
                    <Form.Item name="type" label="Loại CSDL" rules={[{ required: true, message: 'Vui lòng chọn loại CSDL' }]}>
                        <Select
                            options={[
                                { label: '🟦 SQL Server', value: 'mssql' },
                                { label: '🐘 PostgreSQL', value: 'postgresql' },
                                { label: '🐬 MySQL', value: 'mysql' },
                            ]}
                            onChange={(v) => form.setFieldValue('port', defaultPorts[v] || 1433)}
                        />
                    </Form.Item>

                    {mode === 'connectionString' ? (
                        <Form.Item name="connectionString" label="Chuỗi kết nối" rules={[{ required: true, message: 'Vui lòng nhập chuỗi kết nối' }]}>
                            <Input.TextArea rows={3} placeholder="Server=localhost;Database=mydb;User Id=sa;Password=xxx;" />
                        </Form.Item>
                    ) : (
                        <>
                            <div className="form-row">
                                <Form.Item name="host" label="Máy chủ" rules={[{ required: true, message: 'Nhập địa chỉ máy chủ' }]} style={{ flex: 2 }}>
                                    <Input placeholder="localhost" />
                                </Form.Item>
                                <Form.Item name="port" label="Cổng" rules={[{ required: true }]} style={{ flex: 1 }}>
                                    <InputNumber style={{ width: '100%' }} />
                                </Form.Item>
                            </div>
                            <div className="form-row">
                                <Form.Item name="user" label="Tên đăng nhập" rules={[{ required: true, message: 'Nhập tên đăng nhập' }]} style={{ flex: 1 }}>
                                    <Input placeholder="sa" />
                                </Form.Item>
                                <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Nhập mật khẩu' }]} style={{ flex: 1 }}>
                                    <Input.Password placeholder="••••••" />
                                </Form.Item>
                            </div>
                            <Form.Item name="database" label="Tên CSDL" rules={[{ required: true, message: 'Nhập tên cơ sở dữ liệu' }]}>
                                <Input placeholder="MyDatabase" />
                            </Form.Item>
                        </>
                    )}

                    <Button type="primary" htmlType="submit" loading={isConnecting} icon={<ThunderboltOutlined />} block size="large" className="connect-btn">
                        {isConnecting ? 'Đang kết nối...' : 'Kết nối'}
                    </Button>
                </Form>
            </Card>

            {history.length > 0 && (
                <Card className="connection-card" bordered={false} style={{ marginTop: 24, padding: '8px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <Text strong style={{ color: '#ccc' }}>
                            <HistoryOutlined style={{ marginRight: 8 }} />
                            Đăng nhập nhanh (Lịch sử)
                        </Text>
                        <Popconfirm
                            title="Xoá lịch sử?"
                            description="Bạn có muốn xoá tất cả lịch sử kết nối?"
                            onConfirm={() => {
                                setHistory([]);
                                localStorage.removeItem('db_connection_history');
                            }}
                            okText="Xoá"
                            cancelText="Huỷ"
                        >
                            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {history.map((h, i) => (
                            <div
                                key={i}
                                className="history-item"
                                onClick={() => handleQuickLogin(h)}
                                style={{
                                    padding: '8px 12px',
                                    background: 'rgba(255,255,255,0.05)',
                                    borderRadius: 8,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <DatabaseOutlined style={{ color: '#6366f1' }} />
                                    <div>
                                        <div style={{ fontSize: 13, fontWeight: 500, color: '#e0e0e0' }}>{h.database || 'Connection String'}</div>
                                        <div style={{ fontSize: 11, color: '#888' }}>{h.host && h.user ? `${h.user}@${h.host}` : 'Saved connection'}</div>
                                    </div>
                                </div>
                                <ThunderboltOutlined style={{ color: '#a5d6a7', fontSize: 12 }} />
                            </div>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
}
