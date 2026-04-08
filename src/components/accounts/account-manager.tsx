

'use client';

import { useState } from 'react';
import type { Account, Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency, calculateBalance } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/lib/firebase';
import { doc, setDoc, deleteDoc as fbDeleteDoc } from 'firebase/firestore';
import { useAuth } from '@/contexts/auth-context';
import { v4 as uuidv4 } from 'uuid';


export default function AccountManager() {
  const { user } = useAuth();
  const { accounts, setAccounts, transactions, debts, loadingData, multiCurrencyEnabled } = useData();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const { toast } = useToast();

  const handleSaveAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;

    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const type = formData.get('type') as Account['type'];
    const currency = (formData.get('currency') as Account['currency']) || 'PYG';
    const balance = parseFloat(formData.get('balance') as string);
    const finalBalance = type === 'Tarjeta de Crédito' && balance > 0 ? -balance : balance;
    
    const isEditing = !!editingAccount;

    let updatedAccountData: Account;
    if (isEditing) {
        updatedAccountData = { ...editingAccount!, name, type, balance: finalBalance, currency };
    } else {
        updatedAccountData = { id: uuidv4(), name, type, balance: finalBalance, currency };
    }
    
    // Optimistic update
    if (isEditing) {
        setAccounts(currentAccounts => currentAccounts.map(acc => acc.id === editingAccount!.id ? updatedAccountData : acc));
    } else {
        setAccounts(currentAccounts => [...currentAccounts, updatedAccountData]);
    }
    
    closeDialog();
    
    try {
        const { id, ...dataToSave } = updatedAccountData;
        await setDoc(doc(db, `users/${user.uid}/accounts`, id), dataToSave, { merge: true });
        toast({ 
            title: isEditing ? "✅ Cuenta Actualizada" : "🎉 Nueva Cuenta Agregada", 
            description: `La cuenta "${name}" ha sido ${isEditing ? 'modificada' : 'creada'}.`
        });
    } catch (error) {
        // Revert local state if save fails
         if (isEditing) {
            setAccounts(currentAccounts => currentAccounts.map(acc => acc.id === editingAccount!.id ? editingAccount! : acc));
        } else {
            setAccounts(currentAccounts => currentAccounts.filter(acc => acc.id !== updatedAccountData.id));
        }
        toast({
            title: "❌ Error",
            description: "No se pudieron guardar los cambios en las cuentas.",
            variant: "destructive"
        });
    }
  };
  
  const openDialog = (account: Account | null = null) => {
    setEditingAccount(account);
    setIsDialogOpen(true);
  }

  const closeDialog = () => {
    setEditingAccount(null);
    setIsDialogOpen(false);
  }

  const handleDelete = async (accountId: string) => {
    if (!user) return;
    // Check if account has any transactions associated with it
    const hasTransactions = transactions.some(t => 
      t.accountId === accountId || 
      t.sourceAccountId === accountId || 
      t.destinationAccountId === accountId
    );
    if (hasTransactions) {
      toast({
        title: '🚫 No se puede eliminar',
        description: 'Esta cuenta tiene transacciones registradas. No se puede eliminar para preservar el historial.',
        variant: 'destructive',
      });
      return;
    }

    // Check if a credit card account is linked to any debt
    const accountToDelete = accounts.find(acc => acc.id === accountId);
    if (accountToDelete && accountToDelete.type === 'Tarjeta de Crédito') {
        const isLinkedToDebt = debts.some(debt => debt.accountId === accountId);
        if (isLinkedToDebt) {
            toast({
                title: '🚫 No se puede eliminar',
                description: 'Esta cuenta de tarjeta de crédito está vinculada a una deuda. Por favor, elimina o edita la deuda primero.',
                variant: 'destructive',
            });
            return;
        }
    }
    
    const originalAccounts = [...accounts];
    setAccounts(currentAccounts => currentAccounts.filter(acc => acc.id !== accountId));
    try {
        await fbDeleteDoc(doc(db, `users/${user.uid}/accounts`, accountId));
        toast({ title: "🗑️ Cuenta Eliminada", description: `La cuenta ha sido eliminada.`, variant: 'destructive'});
    } catch (error) {
        // Revert local state if save fails
        setAccounts(originalAccounts);
        toast({
            title: "❌ Error",
            description: "No se pudo eliminar la cuenta.",
            variant: "destructive"
        });
    }
  }

  if (loadingData) {
    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Skeleton className="h-10 w-[150px]" />
            </div>
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Tipo</TableHead>
                            <TableHead>Saldo</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...Array(3)].map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><Skeleton className="h-5 w-[120px]" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-[100px]" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-[80px]" /></TableCell>
                                <TableCell className="text-right flex justify-end gap-2">
                                    <Skeleton className="h-8 w-8" />
                                    <Skeleton className="h-8 w-8" />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => openDialog()}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Agregar Cuenta
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Saldo Actual</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => {
            const currentBalance = calculateBalance(account, transactions);
            const displayBalance = account.type === 'Tarjeta de Crédito' ? Math.abs(currentBalance) : currentBalance;
            return (
              <TableRow key={account.id}>
                <TableCell className="font-medium">{account.name}</TableCell>
                <TableCell>{account.type}</TableCell>
                <TableCell className={`font-semibold ${currentBalance < 0 ? 'text-destructive' : ''}`}>
                   {formatCurrency(displayBalance, account.currency)}
                   {account.type === 'Tarjeta de Crédito' && currentBalance > 0 && ' (a favor)'}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openDialog(account)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(account.id)}>
                      <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingAccount ? 'Editar Cuenta' : 'Agregar Nueva Cuenta'}</DialogTitle>
            <DialogDescription>
              {editingAccount ? 'Modifica los detalles de tu cuenta.' : 'Añade una nueva cuenta para gestionar.'}
               Para tarjetas de crédito, el saldo de la deuda se define en la sección de "Deudas".
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveAccount}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Nombre
                </Label>
                <Input id="name" name="name" defaultValue={editingAccount?.name} className="col-span-3" required />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="type" className="text-right">
                  Tipo
                </Label>
                 <Select name="type" defaultValue={editingAccount?.type ?? 'Cuenta Bancaria'} required>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Selecciona un tipo" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Cuenta Bancaria">Cuenta Bancaria</SelectItem>
                        <SelectItem value="Billetera">Billetera</SelectItem>
                        <SelectItem value="Tarjeta de Crédito">Tarjeta de Crédito</SelectItem>
                    </SelectContent>
                </Select>
              </div>
              {multiCurrencyEnabled && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="currency" className="text-right">
                    Moneda
                  </Label>
                  <Select name="currency" defaultValue={editingAccount?.currency ?? 'PYG'} required>
                      <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Selecciona una moneda" />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="PYG">Guaraní (₲)</SelectItem>
                          <SelectItem value="USD">Dólar Americano ($)</SelectItem>
                      </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="balance" className="text-right">
                   Saldo Inicial
                </Label>
                <Input id="balance" name="balance" type="number" defaultValue={editingAccount ? (editingAccount.type === 'Tarjeta de Crédito' ? 0 : editingAccount.balance) : ''} className="col-span-3" required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>Cancelar</Button>
              <Button type="submit">Guardar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
