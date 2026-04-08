
'use client';

import { useState, useEffect } from 'react';
import { useData } from '@/contexts/data-context';
import type { FixedTransaction, Transaction, Budget } from '@/lib/types';
import { isWithinInterval, startOfMonth, endOfMonth, getDate } from 'date-fns';
import { AlertCircle, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const motivationalMessages = [
    {
        title: "¡Sigue así!",
        message: "Cada decisión financiera inteligente te acerca a tus metas. ¡Estás en el camino correcto!",
        type: "success"
    },
    {
        title: "El Ahorro es Poder",
        message: "Estás construyendo tu libertad financiera. Un pequeño ahorro hoy es un gran paso para tu futuro.",
        type: "success"
    },
    {
        title: "Tu Futuro te lo Agradecerá",
        message: "Planificar tus finanzas es el mejor regalo que puedes darte. ¡Sigue planificando!",
        type: "success"
    },
    {
        title: "Pequeños Pasos, Grandes Metas",
        message: "Cada registro que haces, por más pequeño que sea, te da más control y te acerca a la vida que deseas. ¡La consistencia es tu superpoder!",
        type: "success"
    },
    {
        title: "Confía en tu Proceso",
        message: "Construir un futuro sólido lleva tiempo. Sé amable contigo mismo, celebra los pequeños triunfos y sigue adelante. ¡Vas por buen camino!",
        type: "success"
    }
];

type AlertMessage = {
    title: string;
    message: string;
    type: "error" | "warning" | "info" | "success";
};


export default function AlertsAndMotivationWidget() {
    const { fixedTransactions, transactions, budgets } = useData();
    const [alert, setAlert] = useState<AlertMessage | null>(null);

    useEffect(() => {
        const calculateAlert = (): AlertMessage => {
            const now = new Date();
            const start = startOfMonth(now);
            const end = endOfMonth(now);
            const todayDate = getDate(now);

            // --- Alert 1: Upcoming or Due Obligations ---
            const paidFixedTransactionIds = new Set(
                transactions
                    .filter(t => t.fixedTransactionId && isWithinInterval(new Date(t.date), { start, end }))
                    .map(t => t.fixedTransactionId)
            );
            
            const dueObligations = fixedTransactions
                .filter(ft => !paidFixedTransactionIds.has(ft.id))
                .map(ft => ({ ...ft, daysUntilDue: ft.dayOfMonth - todayDate }))
                .filter(ft => ft.daysUntilDue <= 3);

            if (dueObligations.length > 0) {
                const nextDue = dueObligations.sort((a,b) => a.daysUntilDue - b.daysUntilDue)[0];
                if (nextDue.daysUntilDue < 0) {
                     return { title: 'Pago Atrasado', message: `Tu obligación "${nextDue.description}" está vencida.`, type: "error" };
                }
                if (nextDue.daysUntilDue === 0) {
                     return { title: '¡Pago Vence Hoy!', message: `No olvides pagar tu obligación "${nextDue.description}".`, type: "error" };
                }
                return { title: 'Recordatorio de Pago', message: `Tu obligación "${nextDue.description}" vence en ${nextDue.daysUntilDue} días.`, type: "info" };
            }

            // --- Alert 2: Budget spending ---
            const currentMonthTransactions = transactions.filter(t => 
                isWithinInterval(new Date(t.date), { start, end }) && t.type === 'Gasto'
            );
            const spentByCategory = currentMonthTransactions.reduce((acc, t) => {
                const category = t.category || 'Sin Categoría';
                if (!acc[category]) {
                    acc[category] = 0;
                }
                acc[category] += t.amount;
                return acc;
            }, {} as Record<string, number>);

            for (const budget of budgets) {
                const spent = spentByCategory[budget.category] || 0;
                if (budget.allocated > 0) {
                    const spentPercentage = (spent / budget.allocated) * 100;
                    if (spentPercentage > 100) {
                        return { title: '¡Presupuesto Excedido!', message: `Has superado tu presupuesto para "${budget.category}".`, type: "error" };
                    }
                    if (spentPercentage >= 90) {
                         return { title: 'Alerta de Presupuesto', message: `Estás cerca del límite de tu presupuesto para "${budget.category}".`, type: "warning" };
                    }
                }
            }
            
            // --- If no alerts, show motivational message ---
            return motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
        };

        setAlert(calculateAlert());

    }, [fixedTransactions, transactions, budgets]);

    if (!alert) {
        return (
            <Card>
                <CardContent className="p-4">
                    <Skeleton className="h-12 w-full" />
                </CardContent>
            </Card>
        );
    }

    const alertConfig = {
        error: {
            icon: <AlertCircle className="h-6 w-6 text-destructive" />,
            cardClass: 'bg-destructive/10 border-destructive/50',
            titleClass: 'text-destructive-foreground font-semibold'
        },
        warning: {
            icon: <AlertTriangle className="h-6 w-6 text-yellow-600" />,
            cardClass: 'bg-yellow-500/10 border-yellow-500/50',
            titleClass: 'text-yellow-800 dark:text-yellow-400 font-semibold'
        },
        info: {
            icon: <Info className="h-6 w-6 text-blue-600" />,
            cardClass: 'bg-blue-500/10 border-blue-500/50',
            titleClass: 'text-blue-800 dark:text-blue-400 font-semibold'
        },
        success: {
            icon: <CheckCircle className="h-6 w-6 text-primary" />,
            cardClass: 'bg-primary/10 border-primary/50',
            titleClass: 'text-primary font-semibold'
        }
    };
    
    const config = alertConfig[alert.type];


    return (
        <Card className={`transition-all ${config.cardClass}`}>
            <CardContent className="p-4 flex items-center gap-4">
                <div className="flex-shrink-0">
                    {config.icon}
                </div>
                <div className="flex-1">
                    <p className={`font-semibold ${config.titleClass}`}>{alert.title}</p>
                    <p className="text-sm text-muted-foreground">{alert.message}</p>
                </div>
            </CardContent>
        </Card>
    );
}
