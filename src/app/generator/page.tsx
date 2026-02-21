'use client';

import React, { useState, useMemo } from 'react';
import { Button, Alert, Space, Typography, Divider, message } from 'antd';
import { ThunderboltOutlined, EyeOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import SchemaExplorer from '@/components/SchemaExplorer';
import TableConfig from '@/components/TableConfig';
import DataPreview from '@/components/DataPreview';
import HistoryModal from '@/components/HistoryModal';

const { Title, Text } = Typography;

export default function GeneratorPage() {
    const { selectedTables, isGenerating, generationError, previewData, generatePreview, executeGeneration, joinDefinitions, isConnected, hasHistory } = useAppStore();
    const [showPreview, setShowPreview] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [messageApi, contextHolder] = message.useMessage();

    const joinColumns = useMemo(() => {
        return joinDefinitions.map(j => j.fromColumn);
    }, [joinDefinitions]);

    const handlePreview = async () => {
        await generatePreview();
        setShowPreview(true);
    };

    const handleGenerate = async () => {
        await executeGeneration();
        messageApi.success('Đã tạo dữ liệu giả thành công!');
    };

    if (!isConnected) {
        return (
            <div className="generator-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
                <Alert message="Vui lòng kết nối cơ sở dữ liệu trước" type="warning" showIcon />
            </div>
        );
    }

    return (
        <div className="generator-page">
            {contextHolder}
            <div className="generator-layout">
                {/* Bên trái: Schema Explorer */}
                <div className="generator-left">
                    <Card title="Danh sách bảng" className="schema-panel">
                        <SchemaExplorer />
                    </Card>
                </div>

                {/* Bên phải: Cấu hình */}
                <div className="generator-right">
                    {selectedTables.length === 0 ? (
                        <div className="empty-state">
                            <Title level={4} style={{ color: '#888', marginTop: 16 }}>Chọn bảng để cấu hình</Title>
                            <Text type="secondary">Tick chọn bảng từ Danh sách bảng bên trái để bắt đầu cấu hình dữ liệu giả</Text>
                            {hasHistory && (
                                <div style={{ marginTop: 24 }}>
                                    <Button
                                        type="dashed"
                                        onClick={() => setShowHistory(true)}
                                    >
                                        Mở lịch sử cấu hình
                                    </Button>
                                    <div style={{ marginTop: 8 }}>
                                        <Text type="secondary" style={{ fontSize: 12 }}>Tải lại thiết lập bảng và JOIN của lần chạy thành công gần nhất.</Text>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Cấu hình từng bảng + JOIN inline */}
                            <div className="table-configs">
                                {selectedTables.map(table => (
                                    <TableConfig key={table} tableName={table} />
                                ))}
                            </div>

                            <Divider />

                            {/* Hành động */}
                            {generationError && (
                                <Alert message="Lỗi" description={generationError} type="error" showIcon closable style={{ marginBottom: 16 }} />
                            )}

                            {joinDefinitions.length > 0 && (
                                <Alert
                                    message={`Đã cấu hình ${joinDefinitions.length} JOIN`}
                                    description={joinDefinitions.map(j => `${j.fromTable}.${j.fromColumn} → ${j.toTable}.${j.toColumn}${j.selectedValues.length > 0 ? ` (random từ ${j.selectedValues.length} ID)` : ''}`).join(' | ')}
                                    type="info"
                                    showIcon
                                    style={{ marginBottom: 16 }}
                                />
                            )}

                            <Space size="middle" style={{ width: '100%', justifyContent: 'center' }}>
                                <Button
                                    type="default"
                                    icon={<EyeOutlined />}
                                    onClick={handlePreview}
                                    loading={isGenerating}
                                    size="large"
                                >
                                    Xem trước
                                </Button>
                                <Button
                                    type="primary"
                                    icon={<PlayCircleOutlined />}
                                    onClick={handleGenerate}
                                    loading={isGenerating}
                                    size="large"
                                    className="generate-btn"
                                >
                                    Tạo dữ liệu & Insert
                                </Button>
                            </Space>

                            {hasHistory && (
                                <div style={{ textAlign: 'center', marginTop: 16 }}>
                                    <Button type="link" onClick={() => setShowHistory(true)}>
                                        Xem lịch sử cấu hình trước đó
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <DataPreview
                open={showPreview}
                onClose={() => setShowPreview(false)}
                data={previewData}
                loading={isGenerating}
                joinColumns={joinColumns}
            />

            <HistoryModal
                open={showHistory}
                onClose={() => setShowHistory(false)}
            />
        </div>
    );
}

// Simple Card wrapper
function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
    return (
        <div className={`custom-card ${className || ''}`}>
            <div className="custom-card-header">{title}</div>
            <div className="custom-card-body">{children}</div>
        </div>
    );
}
