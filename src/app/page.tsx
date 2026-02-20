'use client';

import React, { useEffect, useState } from 'react';
import ConnectionForm from '@/components/ConnectionForm';
import { useAppStore } from '@/store/useAppStore';
import { useRouter } from 'next/navigation';
import { Spin } from 'antd';

export default function HomePage() {
  const { isConnected } = useAppStore();
  const router = useRouter();

  useEffect(() => {
    if (isConnected) {
      router.push('/generator');
    }
  }, [isConnected, router]);

  if (isConnected) {
    return null; // Will redirect
  }

  return (
    <div className="home-page">
      <div className="hero-section">
        <div className="hero-glow"></div>
        <h1 className="hero-title">
          <span className="gradient-text">Fake Data</span> Generator
        </h1>
        <p className="hero-subtitle">
          Kết nối cơ sở dữ liệu, cấu hình bảng & JOIN, tạo dữ liệu giả thông minh chỉ trong vài giây.
        </p>
        <ConnectionForm />
      </div>
    </div>
  );
}
