

'use client';

import { useState, useMemo } from 'react';
import type { Debt, Budget } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { AlertCircle, Info, Sparkles, CheckCircle, TrendingDown, TrendingUp } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

interface DebtStrategistViewProps {
    debts: Debt[];
}

interface PayoffInfo {
    originalMonths: number;
    newMonths: number;
    interestSaved: number;
    totalInterestWithMinimum: number;
}


const calculatePayoffInfo = (debt: Debt, customPayment: number): PayoffInfo => {
    let balance = debt.totalAmount;
    const minimumPayment = debt.monthlyPayment;
    const monthlyInterestRate = (debt.interestRate || 0) / 100 / 12;

    // Helper to run a simulation
    const runSimulation = (payment: number): { months: number; totalInterest: number } => {
        if (payment <= 0 && monthlyInterestRate > 0) return { months: Infinity, totalInterest: Infinity };
        
        const firstMonthInterest = balance * monthlyInterestRate;
        if (payment > 0 && payment <= firstMonthInterest) {
            return { months: Infinity, totalInterest: Infinity };
        }

        let months = 0;
        let currentBalance = balance;
        let totalInterest = 0;
        const maxMonths = 1200; // 100 year limit

        while (currentBalance > 0 && months < maxMonths) {
            if (monthlyInterestRate > 0) {
                const interest = currentBalance * monthlyInterestRate;
                totalInterest += interest;
                currentBalance += interest;
            }
            currentBalance -= payment;
            months++;
        }
        
        return {
            months: months >= maxMonths ? Infinity : months,
            totalInterest: totalInterest
        };
    };

    // Scenario 1: Paying the minimum
    const originalScenario = runSimulation(minimumPayment);

    // Scenario 2: Paying the custom amount from input
    const newScenario = runSimulation(customPayment > 0 ? customPayment : minimumPayment);

    const interestSaved = originalScenario.totalInterest - newScenario.totalInterest;

    return {
        originalMonths: originalScenario.months,
        newMonths: newScenario.months,
        interestSaved: interestSaved,
        totalInterestWithMinimum: originalScenario.totalInterest,
    };
};

const formatMonths = (months: number) => {
    if (months === Infinity) return '> 100 años';
    if (months <= 0) return 'Liquidada';
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    if (years === 0 && remainingMonths === 0) return 'Liquidada';

    let result = '';
    if (years > 0) result += `${years} ${years > 1 ? 'años' : 'año'}`;
    if (remainingMonths > 0) {
         if (years > 0) result += ' y ';
         result += `${remainingMonths} ${remainingMonths > 1 ? 'meses' : 'mes'}`;
    }
    return result.trim();
};

const DebtCard = ({ debt, onPaymentChange, paymentValue, debts, extraPayments }: { debt: Debt, onPaymentChange: (debtId: string, value: number) => void, paymentValue: number, debts: Debt[], extraPayments: Record<string, { value: number, debtData: Debt }> }) => {
    const { budgets, setBudgets } = useData();
    const { toast } = useToast();
    
    const isCreditCard = debt.type === 'Tarjeta de Crédito';
    const extraPayment = paymentValue > debt.monthlyPayment ? paymentValue - debt.monthlyPayment : 0;
    
    const payoffInfo = useMemo(() => calculatePayoffInfo(debt, paymentValue), [debt, paymentValue]);

    const highestInterestDebt = debts
        .filter(d => d.id !== debt.id && (d.interestRate || 0) > 0)
        .sort((a, b) => (b.interestRate || 0) - (a.interestRate || 0))[0];

    const showRecommendation = extraPayment > 0 && highestInterestDebt && debt.id !== highestInterestDebt.id && (!debt.interestRate || debt.interestRate < highestInterestDebt.interestRate);

    const handleApplyPlan = () => {
        // Find the total of all planned extra payments
        const totalExtraPayment = Object.values(extraPayments).reduce((sum, { value, debtData }) => {
             const extra = value - debtData.monthlyPayment;
             return sum + (extra > 0 ? extra : 0);
        }, 0);

        // Find the sum of all base minimum/monthly payments
        const totalBasePayment = debts.reduce((sum, d) => sum + d.monthlyPayment, 0);

        const debtPaymentCategory = budgets.find(b => b.category === 'Pago de Deudas');
        if (!debtPaymentCategory) {
            toast({
                title: "Error",
                description: "No se encontró la categoría 'Pago de Deudas' en tu presupuesto. Guarda tu presupuesto primero.",
                variant: "destructive"
            });
            return;
        }

        setBudgets(currentBudgets => currentBudgets.map(b => {
            if (b.category === 'Pago de Deudas') {
                return { ...b, allocated: totalBasePayment + totalExtraPayment };
            }
            return b;
        }));

        toast({
            title: "Plan Aplicado",
            description: `Se actualizó la categoría 'Pago de Deudas' en tu presupuesto. ¡Guarda tu planificación para confirmar!`,
        });
    };
    
    const inputLabel = 'Si pagaras mensualmente (₲)';
    const inputPlaceholder = debt.monthlyPayment.toString();

    return (
        <Card className="overflow-hidden flex flex-col">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    {debt.name} 
                    {isCreditCard && <span className="text-sm font-medium text-sky-600 dark:text-sky-400">(Tarjeta de Crédito)</span>}
                </CardTitle>
                <CardDescription>
                    {isCreditCard ? `Saldo del Extracto: ${formatCurrency(debt.totalAmount)} | Pago Mínimo: ${formatCurrency(debt.monthlyPayment)}` : `Monto Actual: ${formatCurrency(debt.totalAmount)} | Cuota: ${formatCurrency(debt.monthlyPayment)}/mes`}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 flex-grow">
                <div>
                    <Label htmlFor={`payment-${debt.id}`} className="text-sm font-medium">{inputLabel}</Label>
                    <Input
                        id={`payment-${debt.id}`}
                        type="number"
                        value={paymentValue || ''}
                        onChange={(e) => onPaymentChange(debt.id, parseFloat(e.target.value) || 0)}
                        placeholder={inputPlaceholder}
                        className="mt-1"
                    />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="bg-destructive/5">
                            <CardHeader>
                            <CardTitle className="flex items-center text-base gap-2 text-destructive">
                                <TrendingDown className="h-5 w-5" />
                                {isCreditCard ? 'Pagando el Mínimo' : 'Pagando la Cuota'}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-center">
                                <div>
                                <p className="text-xs text-muted-foreground">Terminarías de pagar en</p>
                                <p className="text-lg font-bold">{formatMonths(payoffInfo.originalMonths)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Pagarías en intereses</p>
                                <p className="text-lg font-bold">{payoffInfo.totalInterestWithMinimum === Infinity ? 'Mucho dinero' : formatCurrency(payoffInfo.totalInterestWithMinimum)}</p>
                            </div>
                        </CardContent>
                    </Card>
                        <Card className={payoffInfo.interestSaved >= 0 ? "bg-primary/5" : "bg-destructive/5"}>
                            <CardHeader>
                            <CardTitle className={`flex items-center text-base gap-2 ${payoffInfo.interestSaved >= 0 ? 'text-primary' : 'text-destructive'}`}>
                                <TrendingUp className="h-5 w-5" />
                                Con tu Plan
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-center">
                                <div>
                                <p className="text-xs text-muted-foreground">Terminarías de pagar en</p>
                                <p className="text-lg font-bold">{formatMonths(payoffInfo.newMonths)}</p>
                            </div>
                            <div>
                                <p className={`text-xs ${payoffInfo.interestSaved >= 0 ? 'text-muted-foreground' : 'text-destructive'}`}>{payoffInfo.interestSaved >= 0 ? 'Te ahorras en intereses' : 'Costo extra en intereses'}</p>
                                <p className="text-lg font-bold">{formatCurrency(Math.abs(payoffInfo.interestSaved))}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>


                {showRecommendation && (
                     <Alert className="border-primary/50 bg-primary/5 text-primary">
                        <Sparkles className="h-4 w-4 !text-primary" />
                        <AlertTitle className="font-semibold text-primary">Consejo Estratégico (Método Avalancha)</AlertTitle>
                        <AlertDescription className="text-primary/90">
                           ¡Excelente iniciativa! Sin embargo, considera aplicar tu aporte extra a la deuda "{highestInterestDebt.name}" (interés del {highestInterestDebt.interestRate}%) para ahorrar más dinero a largo plazo.
                        </AlertDescription>
                    </Alert>
                )}
                 {isCreditCard && paymentValue < debt.totalAmount && paymentValue > 0 && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>¡Cuidado con los Intereses!</AlertTitle>
                        <AlertDescription>
                            Al no pagar el total del extracto ({formatCurrency(debt.totalAmount)}), el saldo restante generará intereses. Intenta siempre pagar el total para evitar costos adicionales.
                        </AlertDescription>
                    </Alert>
                )}
            </CardContent>
             <CardFooter>
                <Button onClick={handleApplyPlan} disabled={!extraPayment || extraPayment === 0} className="w-full">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Aplicar Aporte Extra al Presupuesto
                </Button>
            </CardFooter>
        </Card>
    );
};


export default function DebtStrategistView({ debts }: DebtStrategistViewProps) {
    // Initialize state with minimum payments
    const initialState = useMemo(() => {
        const state: Record<string, number> = {};
        debts.forEach(d => {
            state[d.id] = d.monthlyPayment;
        });
        return state;
    }, [debts]);

    const [paymentsState, setPaymentsState] = useState<Record<string, number>>(initialState);

    const handlePaymentChange = (debtId: string, value: number) => {
        const newPayments = { ...paymentsState, [debtId]: value };
        setPaymentsState(newPayments);
    };

    const extraPayments = useMemo(() => {
      const extras: Record<string, { value: number; debtData: Debt; }> = {};
      Object.entries(paymentsState).forEach(([debtId, value]) => {
        const debtData = debts.find(d => d.id === debtId);
        if (debtData) {
          extras[debtId] = { value, debtData };
        }
      });
      return extras;
    }, [paymentsState, debts]);
    
    return (
        <div className="space-y-8">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Estrategia: Bola de Nieve</AlertTitle>
                    <AlertDescription>
                        Enfócate en liquidar primero tu deuda con el saldo más bajo. Esto genera victorias rápidas que aumentan tu motivación para seguir adelante.
                    </AlertDescription>
                </Alert>
                 <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Estrategia: Avalancha</AlertTitle>
                    <AlertDescription>
                        Enfócate en liquidar primero la deuda con la tasa de interés más alta. Esta estrategia es la que te ahorra la mayor cantidad de dinero a largo plazo.
                    </AlertDescription>
                </Alert>
            </div>
            
             <Alert variant="default" className="bg-blue-500/10 border-blue-500/50">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertTitle className="text-blue-800 dark:text-blue-400">¿Cómo funciona este simulador?</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-300">
                   Ingresa el monto total que planeas pagar cada mes en el campo de texto. El simulador te mostrará cómo ese pago impacta el plazo y los intereses en comparación con solo pagar la cuota o el pago mínimo.
                </AlertDescription>
            </Alert>
            
            <div className="space-y-6">
                {/* Renderizar deudas, ordenadas por tipo para agruparlas */}
                {debts
                    .sort((a, b) => a.type.localeCompare(b.type) || a.totalAmount - b.totalAmount)
                    .map(debt => (
                    <DebtCard 
                        key={debt.id} 
                        debt={debt} 
                        onPaymentChange={handlePaymentChange}
                        paymentValue={paymentsState[debt.id]}
                        debts={debts}
                        extraPayments={extraPayments}
                    />
                ))}
            </div>
        </div>
    );
}
