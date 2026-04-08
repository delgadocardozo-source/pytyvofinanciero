
'use client';

import { useMemo } from 'react';
import { useData } from '@/contexts/data-context';
import type {
  Transaction,
  Budget,
  Debt,
} from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Button } from '../ui/button';
import { MessageSquare, CheckCircle, AlertTriangle, HelpCircle, Sparkles, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { isWithinInterval, startOfMonth, endOfMonth } from 'date-fns';
import Link from 'next/link';

const SCORE_WEIGHTS = {
  SAVINGS_RATE: 0.4,
  BUDGET_ADHERENCE: 0.3,
  DEBT_TO_INCOME: 0.3,
};

export default function FinancialHealthWidget() {
  const { transactions, budgets, monthlyIncome, debts, exchangeRate } = useData();
  const { toast } = useToast();

  const hasData = useMemo(() => transactions.length > 0 && budgets.length > 0, [transactions, budgets]);

  const healthData = useMemo(() => {
    if (!hasData) return { score: 0, insights: [] };

    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

    const monthTxs = transactions.filter((t) =>
      isWithinInterval(new Date(t.date), { start, end })
    );

    const convertToPyg = (amount: number, currency?: 'PYG' | 'USD') => {
        return currency === 'USD' ? amount * exchangeRate : amount;
    }

    const monthIncome =
      monthTxs
        .filter((t) => t.type === 'Ingreso')
        .reduce((sum, t) => sum + convertToPyg(t.amount, t.currency), 0) || monthlyIncome;
        
    const monthExpenses = monthTxs
      .filter((t) => t.type === 'Gasto')
      .reduce((sum, t) => sum + convertToPyg(t.amount, t.currency), 0);

    // 1. Savings Rate Score
    const savingsCategory = budgets.find(b => b.category.toLowerCase().includes('ahorro'));
    const savingsAmount = savingsCategory ? monthTxs.filter(t => t.category === savingsCategory.category).reduce((s,t)=> s + convertToPyg(t.amount, t.currency), 0) : 0;
    const savingsRate = monthIncome > 0 ? (savingsAmount / monthIncome) : 0;
    let savingsScore = 0;
    if (savingsRate >= 0.2) savingsScore = 100;
    else if (savingsRate >= 0.1) savingsScore = 80;
    else if (savingsRate >= 0.05) savingsScore = 60;
    else savingsScore = 20;

    // 2. Budget Adherence Score
    const totalAllocated = budgets.reduce((sum, b) => sum + b.allocated, 0);
    let budgetAdherenceScore = 0;
    if (totalAllocated > 0 && monthExpenses > 0) {
      const adherence = 1 - (Math.abs(monthExpenses - totalAllocated) / totalAllocated);
      budgetAdherenceScore = Math.max(0, adherence) * 100;
    } else {
      budgetAdherenceScore = 50; // Neutral score if no budget or expenses
    }

    // 3. Debt-to-Income Score
    const totalMonthlyDebtPayments = debts.reduce(
      (sum, d) => sum + convertToPyg(d.monthlyPayment, d.currency),
      0
    );
    const dtiRatio = monthIncome > 0 ? totalMonthlyDebtPayments / monthIncome : 1;
    let dtiScore = 0;
    if (dtiRatio <= 0.15) dtiScore = 100;
    else if (dtiRatio <= 0.25) dtiScore = 80;
    else if (dtiRatio <= 0.36) dtiScore = 60;
    else dtiScore = 20;

    const finalScore =
      savingsScore * SCORE_WEIGHTS.SAVINGS_RATE +
      budgetAdherenceScore * SCORE_WEIGHTS.BUDGET_ADHERENCE +
      dtiScore * SCORE_WEIGHTS.DEBT_TO_INCOME;

    const insights = [];
    if (savingsScore < 80) insights.push({ text: 'Tasa de Ahorro Mejorable', icon: AlertTriangle, color: 'text-yellow-500' });
    else insights.push({ text: 'Tasa de Ahorro Saludable', icon: CheckCircle, color: 'text-green-500' });
    
    if (budgetAdherenceScore < 80) insights.push({ text: 'Presupuesto Desajustado', icon: AlertTriangle, color: 'text-yellow-500' });
    else insights.push({ text: 'Buena Gestión del Presupuesto', icon: CheckCircle, color: 'text-green-500' });

    if (dtiScore < 80) insights.push({ text: 'Nivel de Deuda Elevado', icon: AlertTriangle, color: 'text-yellow-500' });
    else insights.push({ text: 'Nivel de Deuda Controlado', icon: CheckCircle, color: 'text-green-500' });

    return {
      score: Math.round(finalScore),
      insights,
    };
  }, [transactions, budgets, monthlyIncome, debts, hasData, exchangeRate]);


  const scoreColor = healthData.score >= 80 ? 'hsl(var(--chart-1))' : healthData.score >= 60 ? 'hsl(var(--chart-3))' : 'hsl(var(--destructive))';
  const chartData = [{ value: healthData.score }, { value: 100 - healthData.score }];


  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
            <CardTitle>Salud Financiera</CardTitle>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground">
                        <HelpCircle className="h-4 w-4" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                    <div className="grid gap-4">
                        <div className="space-y-2">
                            <h4 className="font-medium leading-none">¿Cómo se calcula tu puntaje?</h4>
                            <p className="text-sm text-muted-foreground">
                                Tu puntaje es un promedio ponderado de 3 factores clave de tus finanzas del último mes.
                            </p>
                        </div>
                        <div className="grid gap-2 text-sm">
                            <div className="font-semibold">1. Tasa de Ahorro (40% del puntaje)</div>
                            <p className="text-muted-foreground">Mide qué porcentaje de tus ingresos estás ahorrando. Apuntar a un 20% es ideal.</p>
                             <div className="font-semibold">2. Adherencia al Presupuesto (30%)</div>
                            <p className="text-muted-foreground">Compara tus gastos reales con los que presupuestaste. Mide tu disciplina financiera.</p>
                             <div className="font-semibold">3. Nivel de Deuda (30%)</div>
                            <p className="text-muted-foreground">Mide cuánto de tu ingreso se va a pagar deudas. Un nivel bajo te da más libertad.</p>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
        <CardDescription>Tu puntaje de bienestar general.</CardDescription>
      </CardHeader>
      
      {!hasData ? (
        <CardContent className="flex flex-col items-center justify-center text-center py-10">
          <div className="p-4 bg-primary/10 rounded-full mb-4">
              <Sparkles className="h-10 w-10 text-primary" />
          </div>
          <h3 className="text-lg font-semibold mb-1">Empieza a medir tu progreso</h3>
          <p className="text-muted-foreground text-sm max-w-xs mb-4">Tu puntaje aparecerá aquí una vez que crees un presupuesto y registres tus primeras transacciones.</p>
           <Link href="/dashboard/budgets" passHref>
              <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Crear mi Presupuesto
              </Button>
           </Link>
        </CardContent>
      ) : (
        <>
            <CardContent className="flex flex-col items-center justify-center">
                <div className="h-40 w-40 relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={70}
                        startAngle={90}
                        endAngle={450}
                        dataKey="value"
                        stroke="none"
                    >
                        <Cell fill={scoreColor} />
                        <Cell fill="hsl(var(--muted))" />
                    </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold" style={{color: scoreColor}}>{healthData.score}</span>
                </div>
                </div>
                <div className='w-full space-y-2 mt-4'>
                    {healthData.insights.map((insight, idx) => (
                        <div key={idx} className="flex items-center text-sm">
                            <insight.icon className={`h-4 w-4 mr-2 flex-shrink-0 ${insight.color}`} />
                            <span>{insight.text}</span>
                        </div>
                    ))}
                </div>
            </CardContent>
            <CardFooter>
                 <p className="text-xs text-muted-foreground">Usa los reportes para analizar a fondo cada área y tomar mejores decisiones.</p>
            </CardFooter>
        </>
      )}

    </Card>
  );
}
