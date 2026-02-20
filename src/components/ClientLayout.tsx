'use client';

import React, { useEffect, useState } from 'react';
import { ConfigProvider, theme, Spin } from 'antd';
import DashboardSidebar from '@/components/DashboardSidebar';
import { useAppStore } from '@/store/useAppStore';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const { sidebarCollapsed, isConnected, connect, isConnecting } = useAppStore();
    const [isAutoConnecting, setIsAutoConnecting] = useState(true);

    useEffect(() => {
        const autoConnect = async () => {
            const savedConfig = localStorage.getItem('db_connection_config');
            if (savedConfig && !isConnected) {
                try {
                    const config = JSON.parse(savedConfig);
                    await connect(config);
                } catch (error) {
                    console.error('Auto-connect failed', error);
                }
            }
            setIsAutoConnecting(false);
        };

        autoConnect();
    }, [connect, isConnected]);

    if (isAutoConnecting || isConnecting) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
                <Spin size="large" />
            </div>
        );
    }

    return (
        <ConfigProvider
            theme={{
                algorithm: theme.darkAlgorithm,
                token: {
                    colorPrimary: '#6366f1',
                    borderRadius: 8,
                    colorBgContainer: '#1a1a2e',
                    colorBgElevated: '#16213e',
                    colorBorder: '#2a2a4a',
                    fontFamily: "'Inter', -apple-system, sans-serif",
                },
                components: {
                    Card: { colorBgContainer: '#1a1a2e' },
                    Table: { colorBgContainer: '#1a1a2e', headerBg: '#16213e' },
                    Modal: { contentBg: '#1a1a2e', headerBg: '#16213e' },
                    Select: { colorBgContainer: '#16213e' },
                    Input: { colorBgContainer: '#16213e' },
                },
            }}
        >
            <div className="app-layout">
                {isConnected && <DashboardSidebar />}
                <main className={`app-content ${isConnected && !sidebarCollapsed ? 'with-sidebar' : ''}`}>
                    {children}
                </main>
            </div>
        </ConfigProvider>
    );
}
