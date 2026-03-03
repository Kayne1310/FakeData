import React, { useEffect, useState, useCallback } from 'react';
import { Typography, Tag, Tooltip, Badge, Progress, Button, Tabs, Modal, Table, Input } from 'antd';
import {
    DashboardOutlined,
    ApiOutlined,
    HistoryOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    SyncOutlined,
    ClockCircleOutlined,
    DisconnectOutlined,
    UnorderedListOutlined,
    SearchOutlined,
    ReloadOutlined,
    CloudServerOutlined,
    InfoCircleOutlined,
    ExpandAltOutlined,
    LoadingOutlined,
} from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { QueryLog } from '@/types/database';
import { useRouter } from 'next/navigation';

const { Text, Title } = Typography;

export default function DashboardSidebar() {
    const { isConnected, connectionConfig, monitorData, loadMonitor, sidebarCollapsed, setSidebarCollapsed, disconnectDb } = useAppStore();
    const [isQueryModalOpen, setIsQueryModalOpen] = useState(false);
    const router = useRouter();

    useEffect(() => {
        if (isConnected) {
            loadMonitor();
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

    return (
        <div className="sidebar">
            <div className="sidebar-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Title level={5} style={{ margin: 0, color: '#fff', display: 'flex', alignItems: 'center' }}>
                    <DashboardOutlined style={{ marginRight: 8 }} />
                    Bảng điều khiển
                </Title>
                <div style={{ display: 'flex', gap: 8 }}>
                    <Button
                        type="text"
                        icon={<ReloadOutlined style={{ color: '#fff' }} />}
                        onClick={() => loadMonitor()}
                        title="Làm mới trạng thái"
                        size="small"
                    />
                    <button className="sidebar-toggle" onClick={() => setSidebarCollapsed(true)}>
                        ◀
                    </button>
                </div>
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
                                router.push('/');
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

            {/* Dashboard Tabs for Tasks & Queries */}
            {isConnected && (
                <div style={{ padding: '0 16px', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <Tabs
                        defaultActiveKey="tasks"
                        className="sidebar-tabs"
                        items={[
                            {
                                key: 'tasks',
                                label: <span><SyncOutlined spin={pendingTasks.some(t => t.status === 'running')} /> Tác vụ</span>,
                                children: (
                                    <div className="tab-scroll-area">
                                        {pendingTasks.length === 0 ? (
                                            <Text style={{ color: '#777', fontSize: 12 }}>Không có tác vụ</Text>
                                        ) : (
                                            pendingTasks.slice(0, 10).map(task => (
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
                                )
                            },
                            {
                                key: 'queries',
                                label: <span><HistoryOutlined /> Truy vấn</span>,
                                children: (
                                    <div className="tab-scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center', justifyContent: 'center', padding: '20px 0' }}>
                                        <HistoryOutlined style={{ fontSize: 32, color: '#434343', marginBottom: 8 }} />
                                        <Text style={{ color: '#888', fontSize: 13, marginBottom: 12, textAlign: 'center' }}>
                                            Xem lại toàn bộ lịch sử truy vấn SQL đã chạy
                                        </Text>
                                        <Button
                                            type="primary"
                                            icon={<UnorderedListOutlined />}
                                            onClick={() => setIsQueryModalOpen(true)}
                                            style={{ minWidth: 200 }}
                                        >
                                            Mở bảng truy vấn
                                        </Button>
                                    </div>
                                )
                            }
                        ]}
                    />
                </div>
            )}

            {/* Queries Modal - Full CRUD Table */}
            <QueryHistoryModal
                open={isQueryModalOpen}
                onClose={() => setIsQueryModalOpen(false)}
            />
        </div>
    );
}

// Separate component for Query History to manage its own fetch state
function QueryHistoryModal({ open, onClose }: { open: boolean, onClose: () => void }) {
    const [data, setData] = useState<QueryLog[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchText, setSearchText] = useState('');

    // SQL detail modal state
    const [sqlDetailOpen, setSqlDetailOpen] = useState(false);
    const [sqlDetailContent, setSqlDetailContent] = useState('');
    const [sqlDetailLoading, setSqlDetailLoading] = useState(false);
    const [sqlDetailId, setSqlDetailId] = useState('');

    const openSqlDetail = useCallback(async (id: string, fallbackSql: string) => {
        setSqlDetailId(id);
        setSqlDetailContent(fallbackSql);
        setSqlDetailOpen(true);
        setSqlDetailLoading(true);
        try {
            const res = await fetch(`/api/db/query/${id}`);
            const json = await res.json();
            if (json.success) {
                setSqlDetailContent(json.data.sql);
            }
        } catch {
            // giữ fallback nếu lỗi
        } finally {
            setSqlDetailLoading(false);
        }
    }, []);

    const fetchQueries = useCallback(async (p: number, ps: number, search: string) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/db/query?page=${p}&pageSize=${ps}&search=${encodeURIComponent(search)}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data.items);
                setTotal(json.data.total);
            }
        } catch (error) {
            console.error('Failed to fetch query history', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch when modal opens or params change
    useEffect(() => {
        if (open) {
            fetchQueries(page, pageSize, searchText);
        }
    }, [open, page, pageSize, searchText, fetchQueries]);

    return (
        <>
        <Modal
            title={<span><HistoryOutlined style={{ marginRight: 8 }} /> Lịch sử truy vấn</span>}
            open={open}
            onCancel={onClose}
            footer={null}
            width={1000}
            className="queries-modal"
        >
            <div style={{ marginBottom: 16 }}>
                <Input
                    placeholder="Tìm kiếm theo bảng hoặc ID/câu lệnh SQL..."
                    prefix={<SearchOutlined />}
                    allowClear
                    onChange={(e) => {
                        setSearchText(e.target.value);
                        setPage(1); // Reset to page 1 on search
                    }}
                    style={{ width: 400 }}
                />
            </div>
            <Table
                dataSource={data}
                rowKey="id"
                size="small"
                loading={loading}
                pagination={{
                    current: page,
                    pageSize: pageSize,
                    total: total,
                    showSizeChanger: true,
                    showTotal: (total) => `Tổng cộng ${total} truy vấn`,
                    onChange: (p, ps) => {
                        setPage(p);
                        setPageSize(ps);
                    }
                }}
                columns={[
                    {
                        title: 'Thời gian',
                        dataIndex: 'executedAt',
                        key: 'time',
                        width: 150,
                        render: (val: string) => <Text style={{ fontSize: 12 }}>{new Date(val).toLocaleTimeString()}</Text>,
                    },
                    {
                        title: 'Bảng',
                        dataIndex: 'tableName',
                        key: 'table',
                        width: 150,
                        render: (val: string) => <Tag color="blue">{val}</Tag>,
                    },
                    {
                        title: 'Câu lệnh SQL',
                        dataIndex: 'sql',
                        key: 'sql',
                        render: (val: string, record: QueryLog) => (
                            <Text
                                copyable
                                style={{
                                    fontFamily: 'monospace',
                                    fontSize: 12,
                                    color: '#a5d6a7',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-all',
                                }}
                            >
                                {val.length > 200 ? val.substring(0, 200) + '...' : val}
                                <Tooltip title="Xem full câu SQL">
                                    <ExpandAltOutlined
                                        style={{ marginLeft: 8, color: '#1890ff', cursor: 'pointer', flexShrink: 0 }}
                                        onClick={() => openSqlDetail(record.id, val)}
                                    />
                                </Tooltip>
                            </Text>
                        ),
                    },
                    {
                        title: 'Trạng thái',
                        dataIndex: 'status',
                        key: 'status',
                        width: 100,
                        render: (val: string) => (
                            val === 'success' ? <Tag color="success" icon={<CheckCircleOutlined />}>Thành công</Tag> :
                                <Tag color="error" icon={<CloseCircleOutlined />}>Lỗi</Tag>
                        ),
                    },
                    {
                        title: 'Thời gian chạy',
                        dataIndex: 'duration',
                        key: 'duration',
                        width: 120,
                        align: 'right',
                        render: (val: number) => <Text style={{ fontSize: 12 }}>{val} ms</Text>,
                    },
                ]}
            />
        </Modal>

        {/* SQL Detail Modal */}
        <Modal
            title={
                <span>
                    <InfoCircleOutlined style={{ marginRight: 8, color: '#1890ff' }} />
                    Full SQL — ID #{sqlDetailId}
                    {sqlDetailLoading && <LoadingOutlined style={{ marginLeft: 10 }} />}
                </span>
            }
            open={sqlDetailOpen}
            onCancel={() => setSqlDetailOpen(false)}
            footer={
                <Button
                    type="primary"
                    onClick={() => navigator.clipboard.writeText(sqlDetailContent)}
                >
                    Copy SQL
                </Button>
            }
            width={860}
        >
            <div style={{
                background: '#1a1a1a',
                borderRadius: 6,
                padding: '12px 16px',
                maxHeight: 520,
                overflowY: 'auto',
            }}>
                <pre style={{
                    margin: 0,
                    fontFamily: 'monospace',
                    fontSize: 12,
                    color: '#a5d6a7',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                }}>
                    {sqlDetailLoading ? 'Đang tải...' : sqlDetailContent}
                </pre>
            </div>
        </Modal>
    </>);
}
