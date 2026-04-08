
'use client';

import * as React from 'react';
import { BarChart } from '@tremor/react';
import { formatCurrency } from '@/lib/utils';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';


interface IncomeExpenseChartProps {
    allTransactions: Transaction[];
}

export default function IncomeExpenseChart({ allTransactions }: IncomeExpenseChartProps) {
    const { exchangeRate } = useData();

    const chartData = React.useMemo(() => {
        const data = [];
        const today = new Date();
        for (let i = 5; i >= 0; i--) {
            const date = subMonths(today, i);
            const monthName = format(date, 'MMM', { locale: es });
            
            const monthTransactions = allTransactions.filter(t => 
                isWithinInterval(new Date(t.date), {
                    start: startOfMonth(date),
                    end: endOfMonth(date)
                })
            );

            const convertToPyg = (amount: number, currency?: 'PYG' | 'USD') => {
                return currency === 'USD' ? amount * exchangeRate : amount;
            }

            const income = monthTransactions
                .filter(t => t.type === 'Ingreso')
                .reduce((sum, t) => sum + convertToPyg(t.amount, t.currency), 0);
            
            const expense = monthTransactions
                .filter(t => t.type === 'Gasto')
                .reduce((sum, t) => sum + convertToPyg(t.amount, t.currency), 0);

            data.push({
                date: monthName,
                'Ingresos': income,
                'Gastos': expense,
            });
        }
        return data;
    }, [allTransactions, exchangeRate]);

    if (allTransactions.length === 0) {
        return (
             <div className="flex items-center justify-center h-[350px] text-muted-foreground">
                No hay transacciones para mostrar.
            </div>
        )
    }


    return (
        <div className="h-[350px]">
            <BarChart
                data={chartData}
                index="date"
                categories={['Ingresos', 'Gastos']}
                colors={['primary', 'destructive']}
                valueFormatter={(val) => formatCurrency(val, 'PYG')}
                yAxisWidth={80}
            />
        </div>
    );
}
