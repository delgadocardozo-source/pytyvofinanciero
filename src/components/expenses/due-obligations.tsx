

'use client';

import type { FixedTransaction, Account, Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import { ListChecks } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import PayObligationDialog from './pay-obligation-dialog';

interface DueObligationsProps {
    obligations: FixedTransaction[];
    onPayObligation: (obligation: FixedTransaction, accountId: string) => void;
}

export default function DueObligations({ obligations, onPayObligation }: DueObligationsProps) {
    const { accounts, transactions } = useData();

    if (obligations.length === 0) {
        return (
            <div className="text-center text-muted-foreground p-4">
                ¡Felicidades! No tienes obligaciones pendientes este mes.
            </div>
        )
    }

    return (
        <div>
            <h3 className="text-sm font-medium mb-2">Pagos Fijos</h3>
            <ScrollArea className="h-[150px] w-full">
                <div className="space-y-2 pr-4">
                {obligations.sort((a, b) => a.dayOfMonth - b.dayOfMonth).map(ob => (
                    <div key={ob.id} className="flex items-center justify-between p-3 rounded-lg bg-background border">
                        <div>
                            <p className="font-medium">{ob.description}</p>
                            <p className="text-sm text-muted-foreground">
                                Vence el día {ob.dayOfMonth} - <span className="font-semibold">{formatCurrency(ob.amount)}</span>
                            </p>
                        </div>
                        <PayObligationDialog 
                            obligation={ob} 
                            accounts={accounts}
                            transactions={transactions}
                            onConfirm={onPayObligation}
                        >
                            <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 px-3">
                            <ListChecks className="mr-2 h-4 w-4"/>
                            Registrar Pago
                            </span>
                        </PayObligationDialog>
                    </div>
                ))}
            </div>
            </ScrollArea>
        </div>
       
    );
}
