'use client';

import React, { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Select, Button, Card, Alert, Segmented } from 'antd';
import { DatabaseOutlined, LinkOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { DatabaseConfig, DatabaseType } from '@/types/database';

export default function ConnectionForm() {
    const { connect, isConnecting, connectionError, isConnected } = useAppStore();
    const [mode, setMode] = useState<'manual' | 'connectionString'>('manual');
    const [form] = Form.useForm();

    // Auto-load config from localStorage on mount
    useEffect(() => {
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

        await connect(config);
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
        </div>
    );
}
