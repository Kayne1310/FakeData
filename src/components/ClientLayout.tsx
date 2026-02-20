'use client';

import React from 'react';
import { ConfigProvider, theme } from 'antd';
import DashboardSidebar from '@/components/DashboardSidebar';
import { useAppStore } from '@/store/useAppStore';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const { sidebarCollapsed, isConnected } = useAppStore();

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
