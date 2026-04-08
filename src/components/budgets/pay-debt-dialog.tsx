

'use client';

import { useState, type ReactNode } from 'react';
import type { Debt, Account, Transaction } from '@/lib/types';
import { formatCurrency, calculateBalance } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface PayDebtDialogProps {
  debt: Debt;
  accounts: Account[];
  transactions: Transaction[];
  onConfirm: (debt: Debt, accountId: string, amount: number) => void;
  children: ReactNode;
}

export default function PayDebtDialog({ debt, accounts, transactions, onConfirm, children }: PayDebtDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | undefined>(undefined);
  const [amount, setAmount] = useState(debt.monthlyPayment);
  const { toast } = useToast();
  const isCreditCard = debt.type === 'Tarjeta de Crédito';

  const handleConfirm = () => {
    if (!selectedAccountId) {
        toast({
            title: 'Error de validación',
            description: 'Por favor, selecciona una cuenta para realizar el pago.',
            variant: 'destructive',
        });
        return;
    }
    onConfirm(debt, selectedAccountId, amount);
    setOpen(false);
  }
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
            {children}
        </DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Registrar Pago de Deuda</DialogTitle>
                <DialogDescription>
                    Confirma los detalles del pago para "{debt.name}".
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="p-4 rounded-md bg-muted/50">
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Deuda</span>
                        <span className="font-semibold">{debt.name}</span>
                    </div>
                     <div className="flex justify-between items-center mt-2">
                        <span className="text-muted-foreground">{isCreditCard ? "Pago Mínimo" : "Monto de la cuota"}</span>
                        <span className="font-bold text-lg text-primary">{formatCurrency(debt.monthlyPayment)}</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="payment-account">Pagar desde la cuenta</Label>
                    <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                        <SelectTrigger id="payment-account">
                            <SelectValue placeholder="Selecciona una cuenta" />
                        </SelectTrigger>
                        <SelectContent>
                            {accounts.filter(a => a.type !== 'Tarjeta de Crédito').map((account) => {
                                const currentBalance = calculateBalance(account, transactions);
                                return (
                                    <SelectItem key={account.id} value={account.id}>{`${account.name} (${formatCurrency(currentBalance)})`}</SelectItem>
                                )
                            })}
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="amount">Monto del Pago (₲)</Label>
                    <Input 
                        id="amount" 
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                        readOnly={!isCreditCard}
                    />
                     {isCreditCard && <p className="text-xs text-muted-foreground">Puedes editar el monto para pagar más del mínimo.</p>}
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button onClick={handleConfirm}>Confirmar Pago</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
  );
}

    
