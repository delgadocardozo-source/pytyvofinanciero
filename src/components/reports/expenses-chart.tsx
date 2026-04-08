
'use client';

import * as React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip } from 'recharts';
import { formatCurrency } from '@/lib/utils';
import { PieChart as PieIcon } from 'lucide-react';
import { useData } from '@/contexts/data-context';

interface ExpensesChartProps {
  monthlyTransactions: any[]; // Using any to avoid TS errors with mixed types
}

// HSL values taken directly from globals.css
const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background p-2 shadow-sm">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col space-y-1">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                {payload[0].name}
              </span>
              <span className="font-bold text-muted-foreground">
                {formatCurrency(payload[0].value)}
              </span>
            </div>
          </div>
        </div>
      );
    }
  
    return null;
  };


export default function ExpensesChart({ monthlyTransactions }: ExpensesChartProps) {
    const { exchangeRate } = useData();
    
    const expensesByCategory = monthlyTransactions
        .filter(t => t.type === 'Gasto')
        .reduce((acc, t) => {
            const category = t.category || 'Sin Categoría';
            if (!acc[category]) {
                acc[category] = 0;
            }
            const amountInPyg = t.currency === 'USD' ? t.amount * exchangeRate : t.amount;
            acc[category] += amountInPyg;
            return acc;
        }, {} as Record<string, number>);

    const data = Object.entries(expensesByCategory).map(([name, value]) => ({ name, value }));


    if (data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-[350px] text-muted-foreground text-center p-4">
                <div className="p-4 bg-muted rounded-full mb-4">
                    <PieIcon className="h-10 w-10 text-muted-foreground" />
                </div>
                <p className="font-medium">No hay datos de gastos para este mes.</p>
                <p className="text-sm">Registra tus gastos para ver un desglose de tus finanzas aquí.</p>
            </div>
        )
    }

  return (
    <div className="h-[350px] w-full">
        <ResponsiveContainer width="100%" height="100%">
            <PieChart>
                <Tooltip content={<CustomTooltip />} />
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={110}
                    innerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    strokeWidth={2}
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0" />
                    ))}
                </Pie>
                <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconSize={10}
                    wrapperStyle={{ fontSize: '12px' }}
                />
            </PieChart>
        </ResponsiveContainer>
    </div>
  );
}
