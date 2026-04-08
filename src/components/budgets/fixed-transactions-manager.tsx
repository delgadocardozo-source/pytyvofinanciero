

'use client';

import { useState, useEffect } from 'react';
import type { Account, Budget, FixedTransaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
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
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Edit, Trash2, ArrowDown, ArrowUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { v4 as uuidv4 } from 'uuid';

const fixedTransactionSchema = z.object({
    description: z.string().min(1, 'La descripción es requerida.'),
    amount: z.coerce.number().min(1, 'El monto debe ser mayor a 0.'),
    dayOfMonth: z.coerce.number().min(1, 'El día debe ser entre 1 y 31').max(31, 'El día debe ser entre 1 y 31'),
    type: z.enum(['Gasto', 'Ingreso']),
    budgetId: z.string().min(1, 'Debes seleccionar una categoría.'),
    accountId: z.string().min(1, 'Debes seleccionar una cuenta.'),
});

export default function FixedTransactionsManager() {
  const { fixedTransactions, setFixedTransactions, accounts, budgets, handleSavePlan } = useData();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FixedTransaction | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof fixedTransactionSchema>>({
    resolver: zodResolver(fixedTransactionSchema),
  });
  const watchType = form.watch('type');

  useEffect(() => {
    if (watchType === 'Ingreso') {
      form.setValue('budgetId', 'Ingresos');
    } else {
        if(form.getValues('budgetId') === 'Ingresos') {
            form.setValue('budgetId', '');
        }
    }
  }, [watchType, form]);

  const handleSaveTransaction = async (values: z.infer<typeof fixedTransactionSchema>) => {
    const isEditing = !!editingTransaction;
    let updatedTransaction: FixedTransaction;
    if (isEditing) {
      updatedTransaction = { ...editingTransaction, ...values };
    } else {
      updatedTransaction = { id: uuidv4(), ...values };
    }
    
    // Optimistic Update
    if (isEditing) {
      setFixedTransactions(currentTxs => currentTxs.map(t => t.id === editingTransaction.id ? updatedTransaction : t));
    } else {
      setFixedTransactions(currentTxs => [...currentTxs, updatedTransaction]);
    }
    
    closeDialog();

    try {
        const { id, ...dataToSave } = updatedTransaction;
        await useData.getState().updateDoc('fixedTransactions', id, dataToSave);
        toast({ 
            title: isEditing ? "✅ Obligación Actualizada" : "🎉 Nueva Obligación Agregada", 
            description: `Se guardaron los cambios para "${values.description}".`
        });
    } catch (error) {
        // Revert on failure
        if (isEditing) {
            setFixedTransactions(currentTxs => currentTxs.map(t => t.id === updatedTransaction.id ? editingTransaction! : t));
        } else {
            setFixedTransactions(currentTxs => currentTxs.filter(t => t.id !== updatedTransaction.id));
        }
        toast({ title: "❌ Error", description: "No se pudieron guardar los cambios en las obligaciones.", variant: "destructive"});
    }
  };
  
  const openDialog = (transaction: FixedTransaction | null = null) => {
    setEditingTransaction(transaction);
    if (transaction) {
      form.reset(transaction);
    } else {
      form.reset({
        description: '',
        amount: undefined,
        dayOfMonth: 1,
        type: 'Gasto',
        budgetId: '',
        accountId: '',
      });
    }
    setIsDialogOpen(true);
  }

  const closeDialog = () => {
    setEditingTransaction(null);
    setIsDialogOpen(false);
    form.reset();
  }

  const handleDelete = async (transactionId: string) => {
    const originalFixedTransactions = [...fixedTransactions];
    setFixedTransactions(currentTxs => currentTxs.filter(t => t.id !== transactionId));
    try {
      await useData.getState().deleteDoc('fixedTransactions', transactionId);
      toast({ title: "🗑️ Obligación Eliminada", description: `La obligación ha sido eliminada.`, variant: 'destructive'});
    } catch (error) {
      toast({ title: "❌ Error", description: "No se pudo eliminar la obligación.", variant: "destructive"});
      setFixedTransactions(originalFixedTransactions);
    }
  }

  const getBudgetName = (categoryName: string) => {
    return budgets.find(b => b.category === categoryName)?.category || categoryName;
  }
  const getAccountName = (accountId: string) => accounts.find(a => a.id === accountId)?.name || 'N/A';

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => openDialog()}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Obligación
        </Button>
      </div>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead>Día del Mes</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Cuenta</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fixedTransactions.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                        No has añadido ninguna obligación o pago fijo aún.
                    </TableCell>
                </TableRow>
            ) : (
            fixedTransactions.map((transaction) => (
              <TableRow key={transaction.id}>
                <TableCell className="font-medium flex items-center gap-2">
                    {transaction.type === 'Gasto' ? <ArrowDown className="h-4 w-4 text-red-500"/> : <ArrowUp className="h-4 w-4 text-green-500"/>}
                    {transaction.description}
                </TableCell>
                <TableCell>{transaction.dayOfMonth}</TableCell>
                <TableCell>{getBudgetName(transaction.budgetId)}</TableCell>
                <TableCell>{getAccountName(transaction.accountId)}</TableCell>
                <TableCell className={`text-right font-semibold ${transaction.type === 'Gasto' ? 'text-destructive' : 'text-green-600'}`}>
                  {formatCurrency(transaction.amount)}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openDialog(transaction)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(transaction.id)}>
                      <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            )))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTransaction ? 'Editar Obligación' : 'Añadir Nueva Obligación'}</DialogTitle>
            <DialogDescription>
                Gestiona tus pagos fijos para una mejor planificación.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveTransaction)}>
            <div className="grid gap-4 py-4">
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Tipo</Label>
                <Controller
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder="Selecciona un tipo" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Gasto">Gasto Fijo</SelectItem>
                            <SelectItem value="Ingreso">Ingreso Fijo</SelectItem>
                        </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">Descripción</Label>
                <Input id="description" {...form.register('description')} className="col-span-3"/>
                {form.formState.errors.description && <p className="col-span-4 text-red-500 text-xs text-right">{form.formState.errors.description.message}</p>}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="amount">Monto (₲)</Label>
                    <Input id="amount" type="number" {...form.register('amount')} />
                    {form.formState.errors.amount && <p className="text-red-500 text-xs">{form.formState.errors.amount.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="dayOfMonth">Día del Mes</Label>
                    <Input id="dayOfMonth" type="number" {...form.register('dayOfMonth')} />
                    {form.formState.errors.dayOfMonth && <p className="text-red-500 text-xs">{form.formState.errors.dayOfMonth.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Categoría del Presupuesto</Label>
                <Controller
                  control={form.control}
                  name="budgetId"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value} disabled={watchType === 'Ingreso'}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecciona una categoría" />
                        </SelectTrigger>
                        <SelectContent>
                            {watchType === 'Ingreso' 
                                ? <SelectItem value="Ingresos">Ingresos</SelectItem>
                                : budgets.map(budget => (
                                <SelectItem key={budget.id} value={budget.category}>{budget.category}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                  )}
                />
                 {form.formState.errors.budgetId && <p className="text-red-500 text-xs">{form.formState.errors.budgetId.message}</p>}
              </div>
              
              <div className="space-y-2">
                <Label>Cuenta Afectada</Label>
                <Controller
                  control={form.control}
                  name="accountId"
                  render={({ field }) => (
                     <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecciona una cuenta" />
                        </SelectTrigger>
                        <SelectContent>
                            {accounts.map(account => (
                                <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                  )}
                />
                {form.formState.errors.accountId && <p className="text-red-500 text-xs">{form.formState.errors.accountId.message}</p>}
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
