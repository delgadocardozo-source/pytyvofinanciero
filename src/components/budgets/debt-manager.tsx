

'use client';

import { useState, useEffect } from 'react';
import type { Debt, Account } from '@/lib/types';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Edit, Trash2, HelpCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { doc, setDoc, writeBatch, deleteDoc as fbDeleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/auth-context';
import { v4 as uuidv4 } from 'uuid';


const debtSchema = z.object({
    name: z.string().min(1, 'El nombre es requerido.'),
    type: z.enum(['Préstamo', 'Tarjeta de Crédito']),
    totalAmount: z.coerce.number().min(1, 'El monto total debe ser mayor a 0.'),
    monthlyPayment: z.coerce.number().min(1, 'El pago mensual debe ser mayor a 0.'),
    interestRate: z.preprocess(
      (val) => (val === '' || val === undefined || val === null || Number.isNaN(val) ? null : val),
      z.coerce.number().nullable().optional()
    ),
    accountId: z.string().optional(),
    currency: z.enum(['PYG', 'USD']).default('PYG'),
}).refine(data => {
    if (data.type === 'Tarjeta de Crédito' && !data.accountId) {
        return false;
    }
    return true;
}, {
    message: 'Debes enlazar una cuenta de Tarjeta de Crédito.',
    path: ['accountId'],
});

export default function DebtManager() {
  const { user } = useAuth();
  const { debts, setDebts, accounts, setAccounts, multiCurrencyEnabled, handleSavePlan } = useData();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof debtSchema>>({
    resolver: zodResolver(debtSchema),
    defaultValues: {
        name: '',
        type: 'Préstamo',
        totalAmount: undefined,
        monthlyPayment: undefined,
        interestRate: undefined,
        accountId: undefined,
        currency: 'PYG',
    }
  });

  const watchDebtType = form.watch('type');

  const handleSaveDebt = async (values: z.infer<typeof debtSchema>) => {
    if (!user) return;

    const debtData = {
        ...values,
        interestRate: values.interestRate, // Already preprocessed
        accountId: values.type === 'Préstamo' ? undefined : values.accountId,
    };
    
    if (debtData.type === 'Préstamo') {
        delete debtData.accountId;
    }
    
    const isEditing = !!editingDebt;
    let updatedDebt: Debt;
    
    if (isEditing) {
      updatedDebt = { ...editingDebt, ...debtData };
    } else {
      updatedDebt = { id: uuidv4(), ...debtData };
    }
    
    // Optimistic update for UI
    if (isEditing) {
        setDebts(currentDebts => currentDebts.map(d => d.id === editingDebt.id ? updatedDebt : d));
    } else {
        setDebts(currentDebts => [...currentDebts, updatedDebt]);
    }
    
    closeDialog();

    try {
        const batch = writeBatch(db);
        const userDocRef = doc(db, 'users', user.uid);
        
        const { id, ...dataToSave } = updatedDebt;
        const debtDocRef = doc(userDocRef, 'debts', id);
        batch.set(debtDocRef, dataToSave, { merge: true });

        // If it is a credit card, we need to find the linked account and update its balance
        if (values.type === 'Tarjeta de Crédito' && values.accountId) {
             const accountToUpdate = accounts.find(acc => acc.id === values.accountId);
             if(accountToUpdate) {
                // The balance of a credit card is the total amount owed, as a negative number.
                const updatedAccountData = { ...accountToUpdate, balance: -values.totalAmount };
                const accountDocRef = doc(userDocRef, 'accounts', values.accountId);
                batch.set(accountDocRef, { balance: -values.totalAmount }, { merge: true });
                setAccounts(currentAccounts => 
                    currentAccounts.map(acc => 
                    acc.id === values.accountId ? updatedAccountData : acc
                    )
                );
             }
        }
        
        await batch.commit();

        toast({ 
            title: isEditing ? "✅ Deuda Actualizada" : "🎉 Nueva Deuda Agregada", 
            description: `Se guardaron los cambios para "${values.name}".`
        });
    } catch (error) {
        console.error("Error saving debt:", error);
        // Revert local state on failure
        if (isEditing) {
            setDebts(currentDebts => currentDebts.map(d => d.id === editingDebt!.id ? editingDebt! : d));
        } else {
            setDebts(currentDebts => currentDebts.filter(d => d.id !== updatedDebt.id));
        }
        toast({ 
            title: "❌ Error", 
            description: "No se pudieron guardar los cambios en las deudas.", 
            variant: "destructive"
        });
    }
  };
  
  const openDialog = (debt: Debt | null = null) => {
    setEditingDebt(debt);
    if (debt) {
      form.reset({
        ...debt,
        interestRate: debt.interestRate ?? undefined,
        currency: debt.currency || 'PYG' 
      });
    } else {
      form.reset({
        name: '',
        type: 'Préstamo',
        totalAmount: undefined,
        monthlyPayment: undefined,
        interestRate: undefined,
        accountId: undefined,
        currency: 'PYG',
      });
    }
    setIsDialogOpen(true);
  }

  const closeDialog = () => {
    setEditingDebt(null);
    setIsDialogOpen(false);
    form.reset();
  }

  const handleDelete = async (debtId: string) => {
    const originalDebts = [...debts];
    setDebts(currentDebts => currentDebts.filter(d => d.id !== debtId));
    try {
      await fbDeleteDoc(doc(db, `users/${user!.uid}/debts`, debtId));
      toast({ title: "🗑️ Deuda Eliminada", description: `La deuda ha sido eliminada.`, variant: 'destructive'});
    } catch(error) {
      toast({ title: "❌ Error", description: "No se pudo eliminar la deuda.", variant: "destructive"});
      setDebts(originalDebts);
    }
  }

  const creditCardAccounts = accounts.filter(acc => acc.type === 'Tarjeta de Crédito');
  const watchCurrency = form.watch('currency');
  const amountLabel = watchCurrency === 'PYG' ? '(₲)' : '(US$)';


  return (
    <div className="space-y-4">
        <div className="flex justify-end">
            <Button onClick={() => openDialog()}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Añadir Deuda
            </Button>
      </div>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre / Descripción</TableHead>
              <TableHead>Monto Total Adeudado</TableHead>
              <TableHead>Tasa de Interés (Anual)</TableHead>
              <TableHead className="text-right">Pago Mensual / Mínimo</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {debts.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                        ¡Felicidades! No tienes deudas registradas.
                    </TableCell>
                </TableRow>
            ) : (
            debts.map((debt) => (
              <TableRow key={debt.id}>
                <TableCell className="font-medium">{debt.name}</TableCell>
                <TableCell>{formatCurrency(debt.totalAmount, debt.currency)}</TableCell>
                <TableCell>{debt.interestRate ? `${debt.interestRate}%` : 'N/A'}</TableCell>
                <TableCell className="text-right font-semibold text-destructive">
                  {formatCurrency(debt.monthlyPayment, debt.currency)}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openDialog(debt)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(debt.id)}>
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
            <DialogTitle>{editingDebt ? 'Editar Deuda' : 'Añadir Nueva Deuda'}</DialogTitle>
            <DialogDescription>
                Registra tus préstamos o los saldos de tus tarjetas de crédito.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveDebt)}>
            <div className="grid gap-4 py-4">

              <Controller
                name="type"
                control={form.control}
                render={({ field }) => (
                    <div className="space-y-2">
                        <Label>Tipo de Deuda</Label>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecciona un tipo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Préstamo">Préstamo</SelectItem>
                                <SelectItem value="Tarjeta de Crédito">Tarjeta de Crédito</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}
              />
              
              <div className="space-y-2">
                <Label htmlFor="name">Nombre / Descripción</Label>
                <Input id="name" {...form.register('name')} placeholder="Ej: Préstamo Personal, Tarjeta Itaú" />
                {form.formState.errors.name && <p className="text-red-500 text-xs">{form.formState.errors.name.message}</p>}
              </div>

              {watchDebtType === 'Tarjeta de Crédito' && (
                 <Controller
                    name="accountId"
                    control={form.control}
                    render={({ field }) => (
                         <div className="space-y-2">
                            <Label>Cuenta de Tarjeta de Crédito Enlazada</Label>
                             <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecciona la cuenta de TC" />
                                </SelectTrigger>
                                <SelectContent>
                                    {creditCardAccounts.map((acc) => (
                                        <SelectItem key={acc.id} value={acc.id}>{`${acc.name} (${acc.currency})`}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {form.formState.errors.accountId && <p className="text-red-500 text-xs">{form.formState.errors.accountId.message}</p>}
                        </div>
                    )}
                 />
              )}
               {multiCurrencyEnabled && (
                  <Controller
                      name="currency"
                      control={form.control}
                      render={({ field }) => (
                          <div className="space-y-2">
                              <Label>Moneda de la Deuda</Label>
                              <Select onValueChange={field.onChange} value={field.value}>
                                  <SelectTrigger>
                                      <SelectValue placeholder="Selecciona una moneda" />
                                  </SelectTrigger>
                                  <SelectContent>
                                      <SelectItem value="PYG">Guaraní (₲)</SelectItem>
                                      <SelectItem value="USD">Dólar Americano ($)</SelectItem>
                                  </SelectContent>
                              </Select>
                          </div>
                      )}
                  />
              )}
              
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="totalAmount">{watchDebtType === 'Préstamo' ? 'Monto Total' : 'Saldo del Extracto'} {amountLabel}</Label>
                    <Controller
                      name="totalAmount"
                      control={form.control}
                      render={({ field }) => (
                        <Input
                          id="totalAmount"
                          type="number"
                          placeholder="5000000"
                          {...field}
                          value={field.value ?? ''}
                          onChange={e => field.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
                        />
                      )}
                    />
                    {form.formState.errors.totalAmount && <p className="text-red-500 text-xs">{form.formState.errors.totalAmount.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="monthlyPayment">{watchDebtType === 'Préstamo' ? 'Pago Mensual' : 'Pago Mínimo'} {amountLabel}</Label>
                    <Controller
                        name="monthlyPayment"
                        control={form.control}
                        render={({ field }) => (
                            <Input
                            id="monthlyPayment"
                            type="number"
                            placeholder="500000"
                            {...field}
                            value={field.value ?? ''}
                            onChange={e => field.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
                            />
                        )}
                    />
                    {form.formState.errors.monthlyPayment && <p className="text-red-500 text-xs">{form.formState.errors.monthlyPayment.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-1">
                    <Label htmlFor="interestRate">Tasa de Interés Anual (%) (Opcional)</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground">
                                <HelpCircle className="h-4 w-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="text-sm">
                           <p>Si no conoces la tasa, puedes dejar este campo en blanco. La simulación de "ahorro de intereses" no estará disponible para esta deuda, pero aún podrás ver cómo se acorta el plazo de pago.</p>
                        </PopoverContent>
                    </Popover>
                </div>
                <Controller
                    name="interestRate"
                    control={form.control}
                    render={({ field }) => (
                        <Input
                        id="interestRate"
                        type="number"
                        step="0.1"
                        placeholder="Ej: 15.5"
                        {...field}
                        value={field.value ?? ''}
                        onChange={e => {
                            const value = e.target.valueAsNumber;
                             field.onChange(Number.isNaN(value) ? null : value);
                        }}
                        />
                    )}
                />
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

    
