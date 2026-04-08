
'use client';

import type { Budget, Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';


export default function BudgetProgress() {
    const { budgets, transactions, exchangeRate } = useData();

    const now = new Date();
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);

    const currentMonthTransactions = transactions.filter(t => 
        isWithinInterval(new Date(t.date), {
            start: startOfCurrentMonth,
            end: endOfCurrentMonth
        }) && t.type === 'Gasto'
    );

    const spentByCategory = currentMonthTransactions.reduce((acc, t) => {
        if (!acc[t.category]) {
            acc[t.category] = 0;
        }
        const amountInPyg = t.currency === 'USD' ? t.amount * exchangeRate : t.amount;
        acc[t.category] += amountInPyg;
        return acc;
    }, {} as Record<string, number>);

    const totalAllocated = budgets.reduce((sum, b) => sum + b.allocated, 0);
    const totalSpent = Object.values(spentByCategory).reduce((sum, amount) => sum + amount, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Progreso del Presupuesto (Este Mes)</CardTitle>
        <CardDescription>
          Has gastado {formatCurrency(totalSpent)} de {formatCurrency(totalAllocated)}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {budgets.map((budget) => {
          const spent = spentByCategory[budget.category] || 0;
          const progress = budget.allocated > 0 ? (spent / budget.allocated) * 100 : 0;
          return (
            <div key={budget.id} className="grid gap-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">{budget.category}</span>
                <span className="text-sm text-muted-foreground">
                  {formatCurrency(spent)} / {formatCurrency(budget.allocated)}
                </span>
              </div>
              <Progress value={progress > 100 ? 100 : progress} className={progress > 100 ? '[&>div]:bg-destructive' : ''} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
