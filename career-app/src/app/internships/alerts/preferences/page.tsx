import { Suspense } from 'react';
import type { Metadata } from 'next';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PreferencesClient from './PreferencesClient';

export const metadata: Metadata = {
  title: 'Alert Preferences',
  description: 'Manage your Daily Job Digest preferences on careerstart.in.',
  robots: { index: false, follow: false },
};

export default function AlertPreferencesPage() {
  return (
    <>
      <Header />
      <main style={{ background: 'var(--background)', minHeight: '75vh', padding: '48px 16px 80px' }}>
        <Suspense fallback={<div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading preferences...</div>}>
          <PreferencesClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
