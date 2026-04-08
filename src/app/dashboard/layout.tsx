
'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { DataProvider, useData } from '@/contexts/data-context';

import AppSidebar from '@/components/layout/sidebar';
import Header from '@/components/layout/header';
import QuickTransactionDialog from '@/components/dashboard/quick-transaction-dialog';
import { Loader2 } from 'lucide-react';
import GuidedTour from '@/components/tour/guided-tour';

function DashboardContent({ children }: { children: ReactNode }) {
  const { loadingData } = useData();

  return (
    <GuidedTour>
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <AppSidebar />
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
          <Header />
          <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
            {loadingData ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-4 text-muted-foreground">Cargando tu universo financiero...</p>
              </div>
            ) : (
              children
            )}
          </main>
        </div>
        {!loadingData && (
          <>
            <QuickTransactionDialog />
          </>
        )}
      </div>
    </GuidedTour>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Sin sesión de Firebase no se carga el dashboard (datos por usuario en Firestore).

  if (loading || !user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-muted/40">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DataProvider>
      <DashboardContent>{children}</DashboardContent>
    </DataProvider>
  );
}
