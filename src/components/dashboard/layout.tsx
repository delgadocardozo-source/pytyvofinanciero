
'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect, useContext } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { DataProvider } from '@/contexts/data-context';

import AppSidebar from '@/components/layout/sidebar';
import Header from '@/components/layout/header';
import FinancialAssistantWidget from '@/components/assistant/financial-assistant-widget';
import QuickTransactionDialog from '@/components/dashboard/quick-transaction-dialog';
import { Loader2 } from 'lucide-react';
import GuidedTour from '@/components/tour/guided-tour';
import { ShepherdTourContext } from 'react-shepherd';
import { Button } from '@/components/ui/button';


export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-muted/40">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DataProvider>
      <GuidedTour>
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
          <AppSidebar />
          <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
            <Header />
            <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
              {children}
            </main>
          </div>
          <FinancialAssistantWidget />
          <QuickTransactionDialog />
        </div>
      </GuidedTour>
    </DataProvider>
  );
}
