
'use client';

import { useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { isWithinInterval, startOfMonth, endOfMonth, getDate, isAfter, subDays } from 'date-fns';
import { useData } from '@/contexts/data-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

import AccountSummary from '@/components/dashboard/account-summary';
import BudgetProgress from '@/components/dashboard/budget-progress';
import SavingsGoalsSummary from '@/components/dashboard/savings-goals-summary';
import RecentTransactions from '@/components/dashboard/recent-transactions';
import AlertsAndMotivationWidget from '@/components/dashboard/alerts-and-motivation-widget';
import DashboardHeader from '@/components/dashboard/dashboard-header';

function DashboardChunkFallback() {
  return (
    <div className="flex min-h-[140px] items-center justify-center rounded-lg border bg-card p-6 text-muted-foreground">
      <Loader2 className="h-7 w-7 animate-spin" aria-hidden />
      <span className="ml-2 text-sm">Cargando módulo…</span>
    </div>
  );
}

const DuePaymentsWidget = dynamic(
  () => import('@/components/dashboard/due-payments-widget'),
  { loading: () => <DashboardChunkFallback />, ssr: false },
);

const FinancialHealthWidget = dynamic(
  () => import('@/components/dashboard/financial-health-widget'),
  { loading: () => <DashboardChunkFallback />, ssr: false },
);


export default function Dashboard() {
  const { 
    accounts, budgets, savingsGoals, transactions, 
    fixedTransactions, debts 
  } = useData();
  const { toast } = useToast();

  const dueObligations = useMemo(() => {
      const now = new Date();
      const start = startOfMonth(now);
      const end = endOfMonth(now);

      const paidFixedTransactionIds = new Set(
          transactions
              .filter(t => t.fixedTransactionId && isWithinInterval(new Date(t.date), { start, end }))
              .map(t => t.fixedTransactionId)
      );

      return fixedTransactions.filter(ft => !paidFixedTransactionIds.has(ft.id));
  }, [transactions, fixedTransactions]);

  const dueDebts = useMemo(() => {
      const now = new Date();
      const start = startOfMonth(now);
      const end = endOfMonth(now);
      const paidDebtDescriptions = new Set(
          transactions
              .filter(t => t.category === 'Pago de Deudas' && isWithinInterval(new Date(t.date), { start, end }))
              .map(t => t.description)
      );
      return debts.filter(debt => !paidDebtDescriptions.has(`Pago de ${debt.name}`));
  }, [transactions, debts]);


  useEffect(() => {
    const checkDueObligations = () => {
        const now = new Date();
        const todayDate = getDate(now);
        const todayKey = now.toISOString().split('T')[0];
        
        let shownAlerts: Record<string, string> = {};
        try {
            const storedAlerts = localStorage.getItem('shownObligationAlerts');
            if (storedAlerts) {
                const parsedAlerts = JSON.parse(storedAlerts);
                if (parsedAlerts.date === todayKey) {
                    shownAlerts = parsedAlerts.alerts;
                }
            }
        } catch (e) {
            console.error("Could not parse stored alerts", e);
        }

        dueObligations.forEach(ft => {
            const alertId = `${todayKey}-${ft.id}`;
            if (shownAlerts[alertId]) {
                return;
            }

            const daysUntilDue = ft.dayOfMonth - todayDate;

            let alertMessage: string | null = null;
            if (daysUntilDue === 3) {
                alertMessage = `Tu obligación "${ft.description}" vence en ${daysUntilDue} días.`;
            } else if (daysUntilDue === 0) {
                alertMessage = `¡Atención! Tu obligación "${ft.description}" vence hoy.`;
            }

            if (alertMessage) {
                toast({
                    title: '🔔 Recordatorio de Pago',
                    description: alertMessage,
                    duration: 9000,
                });
                shownAlerts[alertId] = 'shown';
            }
        });
        
        localStorage.setItem('shownObligationAlerts', JSON.stringify({ date: todayKey, alerts: shownAlerts }));

    };

    const timeoutId = setTimeout(checkDueObligations, 1500);
    return () => clearTimeout(timeoutId);

  }, [dueObligations, toast]);

  // Effect for Proactive AI Tips
  useEffect(() => {
    const checkProactiveTips = () => {
        const now = new Date();
        const monthKey = `${now.getFullYear()}-${now.getMonth()}`;
        const endOfMonthDate = endOfMonth(now);
        
        // --- Tip 1: Budget Surplus ---
        // Check if we are in the last 5 days of the month
        if (isAfter(now, subDays(endOfMonthDate, 5))) {
            const tipId = `surplus-tip-${monthKey}`;
            const hasShownTip = localStorage.getItem(tipId);

            if (!hasShownTip) {
                const start = startOfMonth(now);
                const end = endOfMonth(now);
                const monthTxs = transactions.filter(t => isWithinInterval(new Date(t.date), { start, end }) && t.type === 'Gasto');
                
                const flexibleCategory = budgets.find(b => b.category === 'Ocio y Estilo de Vida');
                const mainSavingsGoal = savingsGoals.length > 0 ? savingsGoals[0] : null;

                if (flexibleCategory && flexibleCategory.allocated > 0 && mainSavingsGoal) {
                    const spent = monthTxs
                        .filter(t => t.category === flexibleCategory.category)
                        .reduce((sum, t) => sum + t.amount, 0);
                    
                    const surplus = flexibleCategory.allocated - spent;

                    if (surplus > flexibleCategory.allocated * 0.2) { // If more than 20% is left
                        toast({
                            title: '💡 Consejo Proactivo de la IA',
                            description: `¡Buen trabajo! Te ha sobrado dinero en 'Ocio'. ¿Considerarías mover ese extra a tu meta "${mainSavingsGoal.name}" para alcanzarla más rápido?`,
                            duration: 15000,
                        });
                        localStorage.setItem(tipId, 'true');
                    }
                }
            }
        }
    };
    
    // Run after a short delay to let other components mount
    const timeoutId = setTimeout(checkProactiveTips, 2500);
    return () => clearTimeout(timeoutId);

  }, [transactions, budgets, savingsGoals, toast]);

  return (
    <div className="space-y-6">
       <DashboardHeader />
        <AlertsAndMotivationWidget />
      <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
        <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-2">
         
          <AccountSummary />
          {(dueDebts.length > 0 || dueObligations.length > 0) && (
              <DuePaymentsWidget 
                  dueDebts={dueDebts} 
                  dueObligations={dueObligations}
              />
          )}
          <BudgetProgress />
          <RecentTransactions />
        </div>
        <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-1">
          <FinancialHealthWidget />
          <SavingsGoalsSummary />
        </div>
      </div>
    </div>
  );
}
