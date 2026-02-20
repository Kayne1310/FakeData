'use client';

import React, { useEffect } from 'react';
import { Typography, Tag, Tooltip, Badge, Progress, Spin, Button } from 'antd';
import {
    DashboardOutlined,
    ApiOutlined,
    CloudServerOutlined,
    HistoryOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    SyncOutlined,
    ClockCircleOutlined,
    DisconnectOutlined,
} from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';

const { Text, Title } = Typography;

export default function DashboardSidebar() {
    const { isConnected, connectionConfig, monitorData, loadMonitor, sidebarCollapsed, setSidebarCollapsed, disconnectDb } = useAppStore();

    useEffect(() => {
        if (isConnected) {
            loadMonitor();
            const interval = setInterval(loadMonitor, 5000);
            return () => clearInterval(interval);
        }
    }, [isConnected, loadMonitor]);

    if (sidebarCollapsed) {
        return (
            <div className="sidebar sidebar-collapsed" onClick={() => setSidebarCollapsed(false)}>
                <DashboardOutlined style={{ fontSize: 20, color: '#fff' }} />
            </div>
        );
    }

    const pool = monitorData?.pool;
    const pendingTasks = monitorData?.pendingTasks || [];
    const recentQueries = monitorData?.recentQueries;

    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <Title level={5} style={{ margin: 0, color: '#fff' }}>
                    <DashboardOutlined style={{ marginRight: 8 }} />
                    Bảng điều khiển
                </Title>
                <button className="sidebar-toggle" onClick={() => setSidebarCollapsed(true)}>
                    ◀
                </button>
            </div>

            {/* Thông tin kết nối */}
            <div className="sidebar-section">
                <div className="section-title">
                    <CloudServerOutlined /> Kết nối
                </div>
                {isConnected && connectionConfig ? (
                    <div className="connection-info">
                        <Badge status="success" text={<Text style={{ color: '#a5d6a7' }}>Đã kết nối</Text>} />
                        <div className="info-row">
                            <Text type="secondary" style={{ color: '#aaa' }}>Loại:</Text>
                            <Tag color="blue">{connectionConfig.type}</Tag>
                        </div>
                        <div className="info-row">
                            <Text type="secondary" style={{ color: '#aaa' }}>Máy chủ:</Text>
                            <Text style={{ color: '#ddd' }}>{connectionConfig.host}</Text>
                        </div>
                        <div className="info-row">
                            <Text type="secondary" style={{ color: '#aaa' }}>CSDL:</Text>
                            <Text style={{ color: '#ddd' }}>{connectionConfig.database}</Text>
                        </div>
                        <Button
                            type="primary"
                            danger
                            size="small"
                            icon={<DisconnectOutlined />}
                            style={{ marginTop: 12, width: '100%' }}
                            onClick={() => {
                                disconnectDb();
                                localStorage.removeItem('db_connection_config');
                            }}
                        >
                            Ngắt kết nối
                        </Button>
                    </div>
                ) : (
                    <Badge status="error" text={<Text style={{ color: '#ef5350' }}><DisconnectOutlined /> Chưa kết nối</Text>} />
                )}
            </div>

            {/* Thống kê Pool */}
            {isConnected && pool && (
                <div className="sidebar-section">
                    <div className="section-title">
                        <ApiOutlined /> Pool kết nối
                    </div>
                    <div className="pool-stats">
                        <div className="stat-item">
                            <Text style={{ color: '#aaa' }}>Đang dùng</Text>
                            <Tag color="green">{pool.active}</Tag>
                        </div>
                        <div className="stat-item">
                            <Text style={{ color: '#aaa' }}>Rảnh</Text>
                            <Tag color="orange">{pool.idle}</Tag>
                        </div>
                        <div className="stat-item">
                            <Text style={{ color: '#aaa' }}>Tổng</Text>
                            <Tag color="blue">{pool.total}</Tag>
                        </div>
                        <div className="stat-item">
                            <Text style={{ color: '#aaa' }}>Chờ</Text>
                            <Tag color="red">{pool.waiting}</Tag>
                        </div>
                    </div>
                </div>
            )}

            {/* Tác vụ đang chạy */}
            {isConnected && (
                <div className="sidebar-section">
                    <div className="section-title">
                        <SyncOutlined spin={pendingTasks.some(t => t.status === 'running')} /> Tác vụ
                    </div>
                    {pendingTasks.length === 0 ? (
                        <Text style={{ color: '#777', fontSize: 12 }}>Không có tác vụ</Text>
                    ) : (
                        pendingTasks.slice(0, 5).map(task => (
                            <div key={task.id} className="task-item">
                                <div className="task-header">
                                    {task.status === 'running' ? <SyncOutlined spin style={{ color: '#1890ff' }} /> :
                                        task.status === 'done' ? <CheckCircleOutlined style={{ color: '#52c41a' }} /> :
                                            task.status === 'error' ? <CloseCircleOutlined style={{ color: '#f5222d' }} /> :
                                                <ClockCircleOutlined style={{ color: '#faad14' }} />}
                                    <Text style={{ color: '#ddd', marginLeft: 6, fontSize: 12 }}>{task.tableName}</Text>
                                </div>
                                <Progress
                                    percent={task.progress}
                                    size="small"
                                    status={task.status === 'error' ? 'exception' : task.status === 'done' ? 'success' : 'active'}
                                    strokeColor={task.status === 'running' ? '#1890ff' : undefined}
                                />
                                <Text style={{ color: '#888', fontSize: 11 }}>
                                    {task.rowsInserted}/{task.totalRows} dòng
                                </Text>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Truy vấn gần đây */}
            {isConnected && recentQueries && (
                <div className="sidebar-section">
                    <div className="section-title">
                        <HistoryOutlined /> Truy vấn gần đây
                    </div>
                    {recentQueries.items.length === 0 ? (
                        <Text style={{ color: '#777', fontSize: 12 }}>Chưa có truy vấn</Text>
                    ) : (
                        <>
                            {recentQueries.items.map(q => (
                                <Tooltip key={q.id} title={q.sql} placement="right">
                                    <div className="query-item">
                                        {q.status === 'success' ?
                                            <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 11 }} /> :
                                            <CloseCircleOutlined style={{ color: '#f5222d', fontSize: 11 }} />
                                        }
                                        <Text style={{ color: '#ccc', fontSize: 11, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {q.tableName}
                                        </Text>
                                        <Text style={{ color: '#888', fontSize: 10 }}>{q.duration}ms</Text>
                                    </div>
                                </Tooltip>
                            ))}
                            {recentQueries.total > recentQueries.pageSize && (
                                <Text style={{ color: '#666', fontSize: 11, textAlign: 'center', display: 'block', marginTop: 4 }}>
                                    Tổng {recentQueries.total} truy vấn
                                </Text>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
