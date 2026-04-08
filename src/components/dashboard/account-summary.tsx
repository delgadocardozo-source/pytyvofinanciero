
'use client';

import type { Account, Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency, calculateBalance } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Wallet, Landmark, CreditCard } from 'lucide-react';

const iconMap = {
  'Billetera': <Wallet className="h-6 w-6 text-muted-foreground" />,
  'Cuenta Bancaria': <Landmark className="h-6 w-6 text-muted-foreground" />,
  'Tarjeta de Crédito': <CreditCard className="h-6 w-6 text-muted-foreground" />,
};


export default function AccountSummary() {
  const { accounts, transactions } = useData();

  const totalBalance = accounts.reduce((sum, account) => {
    // Credit card balances are debts, so they shouldn't be summed up as part of the net worth.
    if (account.type === 'Tarjeta de Crédito') {
      return sum;
    }
    const balance = calculateBalance(account, transactions);
    return sum + balance;
  }, 0);


  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen de Cuentas</CardTitle>
        <CardDescription>
          Patrimonio Neto: {formatCurrency(totalBalance)}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {accounts.map((account) => {
          const currentBalance = calculateBalance(account, transactions);
          const isCreditCard = account.type === 'Tarjeta de Crédito';
          // For CC, we show the absolute value as it represents the debt.
          const displayBalance = isCreditCard ? Math.abs(currentBalance) : currentBalance;

          return (
            <div key={account.id} className="flex items-center gap-4 p-2 rounded-lg hover:bg-muted/50">
              <div className="bg-muted p-3 rounded-full">
                {iconMap[account.type]}
              </div>
              <div className="grid gap-1 flex-1">
                <p className="font-medium">{account.name}</p>
                <p className="text-sm text-muted-foreground">{isCreditCard ? "Deuda Actual" : account.type}</p>
              </div>
              <div className={`font-semibold text-lg ${currentBalance < 0 ? 'text-destructive' : ''}`}>
                {formatCurrency(displayBalance, account.currency)}
                 {isCreditCard && currentBalance > 0 && <span className="text-xs text-green-600">(a favor)</span>}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  );
}
