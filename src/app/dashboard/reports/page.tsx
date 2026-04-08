
'use client';

import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, addMonths, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';

import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ExpensesChart from '@/components/reports/expenses-chart';
import IncomeExpenseChart from '@/components/reports/income-expense-chart';
import AntExpensesDetector from '@/components/reports/ant-expenses-detector';


export default function ReportsPage() {
  const { transactions, exchangeRate } = useData();
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  
  const handlePrevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const monthlyTransactions = useMemo(() => transactions.filter(t => 
    isWithinInterval(new Date(t.date), {
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth)
    })
  ), [transactions, currentMonth]);
  
  const convertToPyg = (amount: number, currency?: 'PYG' | 'USD') => {
      return currency === 'USD' ? amount * exchangeRate : amount;
  }

  const monthlyIncome = monthlyTransactions
    .filter(t => t.type === 'Ingreso')
    .reduce((sum, t) => sum + convertToPyg(t.amount, t.currency), 0);

  const monthlyExpenses = monthlyTransactions
    .filter(t => t.type === 'Gasto')
    .reduce((sum, t) => sum + convertToPyg(t.amount, t.currency), 0);
  
  const balance = monthlyIncome - monthlyExpenses;

  return (
    <div className="space-y-6">
       <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading">Reportes Financieros</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Analiza tus hábitos financieros mes a mes.</p>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={handlePrevMonth}>
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-lg font-semibold w-32 sm:w-36 text-center capitalize">
                {format(currentMonth, 'MMMM yyyy', { locale: es })}
            </span>
            <Button variant="outline" size="icon" onClick={handleNextMonth}>
                <ChevronRight className="h-4 w-4" />
            </Button>
        </div>
      </div>
      
      {/* Resumen General */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm sm:text-base">Ingresos del Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl sm:text-2xl font-bold text-green-600">{formatCurrency(monthlyIncome)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm sm:text-base">Gastos del Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl sm:text-2xl font-bold text-destructive">{formatCurrency(monthlyExpenses)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm sm:text-base">Balance del Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-xl sm:text-2xl font-bold ${balance >= 0 ? '' : 'text-destructive'}`}>{formatCurrency(balance)}</p>
          </CardContent>
        </Card>
      </div>

       <AntExpensesDetector monthlyTransactions={monthlyTransactions} />

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle>Gastos por Categoría</CardTitle>
                <CardDescription>Distribución de tus gastos para {format(currentMonth, 'MMMM yyyy', { locale: es })}.</CardDescription>
            </CardHeader>
            <CardContent>
                <ExpensesChart monthlyTransactions={monthlyTransactions} />
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Ingresos vs. Gastos</CardTitle>
                <CardDescription>Comparativa de los últimos 6 meses.</CardDescription>
            </CardHeader>
            <CardContent>
                <IncomeExpenseChart allTransactions={transactions} />
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
