

'use client';

import { useToast } from '@/hooks/use-toast';
import { useData } from '@/contexts/data-context';
import type { Account, Debt, FixedTransaction, Transaction } from '@/lib/types';
import DueDebts from '@/components/expenses/due-debts';
import DueObligations from '@/components/expenses/due-obligations';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';


interface DuePaymentsWidgetProps {
  dueDebts: Debt[];
  dueObligations: FixedTransaction[];
}

export default function DuePaymentsWidget({
  dueDebts,
  dueObligations,
}: DuePaymentsWidgetProps) {
  const { handlePayment } = useData();
  const { toast } = useToast();

  const onPayObligation = (obligation: FixedTransaction, accountId: string) => {
    handlePayment({
      type: 'obligation',
      target: obligation,
      accountId,
      amount: obligation.amount
    });
    toast({
      title: '✅ Pago Registrado',
      description: `Se registró el pago de ${obligation.description}.`,
    });
  };

  const onPayDebt = (debt: Debt, accountId: string, amount: number) => {
    handlePayment({
      type: 'debt',
      target: debt,
      accountId,
      amount: amount
    });
     toast({
      title: '✅ Pago Registrado',
      description: `Se registró el pago para "${debt.name}".`,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagos Pendientes del Mes</CardTitle>
        <CardDescription>
          Registra tus pagos fijos y cuotas con un solo clic.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {dueObligations.length > 0 && (
          <DueObligations
            obligations={dueObligations}
            onPayObligation={onPayObligation}
          />
        )}
        {dueDebts.length > 0 && (
          <DueDebts
            debts={dueDebts}
            onPayDebt={onPayDebt}
          />
        )}
      </CardContent>
    </Card>
  );
}
