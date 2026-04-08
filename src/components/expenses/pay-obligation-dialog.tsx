

'use client';

import { useState, type ReactNode } from 'react';
import type { FixedTransaction, Account, Transaction } from '@/lib/types';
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
import { useToast } from '@/hooks/use-toast';

interface PayObligationDialogProps {
  obligation: FixedTransaction;
  accounts: Account[];
  transactions: Transaction[];
  onConfirm: (obligation: FixedTransaction, accountId: string) => void;
  children: ReactNode;
}

export default function PayObligationDialog({ obligation, accounts, transactions, onConfirm, children }: PayObligationDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | undefined>(obligation.accountId);
  const { toast } = useToast();

  const handleConfirm = () => {
    if (!selectedAccountId) {
        toast({
            title: 'Error de validación',
            description: 'Por favor, selecciona una cuenta para realizar el pago.',
            variant: 'destructive',
        });
        return;
    }
    onConfirm(obligation, selectedAccountId);
    setOpen(false);
  }
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
            {children}
        </DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Registrar Pago de Obligación</DialogTitle>
                <DialogDescription>
                    Confirma los detalles del pago para "{obligation.description}".
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="p-4 rounded-md bg-muted/50">
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Obligación</span>
                        <span className="font-semibold">{obligation.description}</span>
                    </div>
                     <div className="flex justify-between items-center mt-2">
                        <span className="text-muted-foreground">Monto</span>
                        <span className="font-bold text-lg text-primary">{formatCurrency(obligation.amount)}</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="payment-account">Pagar desde la cuenta</Label>
                    <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                        <SelectTrigger id="payment-account">
                            <SelectValue placeholder="Selecciona una cuenta" />
                        </SelectTrigger>
                        <SelectContent>
                            {accounts.map((account) => {
                                const currentBalance = calculateBalance(account, transactions);
                                return (
                                    <SelectItem key={account.id} value={account.id}>{`${account.name} (${formatCurrency(currentBalance)})`}</SelectItem>
                                )
                            })}
                        </SelectContent>
                    </Select>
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

    
