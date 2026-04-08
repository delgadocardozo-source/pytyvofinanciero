

'use client';

import type { Debt, Account, Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import { HandCoins } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import PayDebtDialog from '@/components/budgets/pay-debt-dialog'; 

interface DueDebtsProps {
    debts: Debt[];
    onPayDebt: (debt: Debt, accountId: string, amount: number) => void;
}

export default function DueDebts({ debts, onPayDebt }: DueDebtsProps) {
    const { accounts, transactions } = useData();

    if (debts.length === 0) {
        return null;
    }

    return (
        <div>
            <h3 className="text-sm font-medium mb-2">Cuotas de Deudas</h3>
            <ScrollArea className="h-[150px] w-full">
                <div className="space-y-2 pr-4">
                    {debts.map(debt => (
                        <div key={debt.id} className="flex items-center justify-between p-3 rounded-lg bg-background border">
                            <div>
                                <p className="font-medium">{debt.name}</p>
                                <p className="text-sm text-muted-foreground">
                                    Cuota: <span className="font-semibold">{formatCurrency(debt.monthlyPayment)}</span>
                                </p>
                            </div>
                            <PayDebtDialog 
                                debt={debt} 
                                accounts={accounts}
                                transactions={transactions}
                                onConfirm={onPayDebt}
                            >
                                <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 px-3">
                                <HandCoins className="mr-2 h-4 w-4"/>
                                Pagar Cuota
                                </span>
                            </PayDebtDialog>
                        </div>
                    ))}
                </div>
            </ScrollArea>
        </div>
    );
}
