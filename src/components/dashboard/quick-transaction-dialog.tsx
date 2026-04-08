

'use client';
import * as React from 'react';
import { useState, useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useDebounce } from 'use-debounce';
import { v4 as uuidv4 } from 'uuid';

import type { Account, Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, cn, calculateBalance } from '@/lib/utils';
import { categorizeTransaction } from '@/ai/flows/categorize-transaction';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Plus, ArrowUp, ArrowDown, HandCoins, Loader2, CalendarIcon, ArrowRightLeft } from 'lucide-react';


const createQuickActionSchema = (accounts: Account[]) => z.object({
  type: z.enum(['Gasto', 'Ingreso', 'Pago', 'Transferencia']),
  description: z.string().min(1, 'La descripción es requerida.'),
  amount: z.coerce.number().min(0.01, 'El monto debe ser mayor a 0.'),
  date: z.date({ required_error: 'La fecha es requerida.' }),
  sourceAccountId: z.string().min(1, 'Debes seleccionar una cuenta de origen.'),
  destinationAccountId: z.string().optional(),
  category: z.string().optional(),
  paymentTargetId: z.string().optional(),
}).refine(data => {
    if (data.type === 'Transferencia' && !data.destinationAccountId) return false;
    return true;
}, { message: 'Debes seleccionar una cuenta de destino.', path: ['destinationAccountId'] })
.refine(data => {
    if (data.type === 'Transferencia' && data.sourceAccountId === data.destinationAccountId) return false;
    return true;
}, { message: 'Las cuentas no pueden ser iguales.', path: ['destinationAccountId']})
.refine(data => {
    if (data.type !== 'Transferencia' || !data.sourceAccountId || !data.destinationAccountId) return true;
    const sourceAccount = accounts.find(a => a.id === data.sourceAccountId);
    const destAccount = accounts.find(a => a.id === data.destinationAccountId);
    if (!sourceAccount || !destAccount) return true; 
    return sourceAccount.currency === destAccount.currency;
}, { message: 'Las transferencias entre cuentas de diferentes monedas no están permitidas.', path: ['destinationAccountId']});


export default function QuickTransactionDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);
  
  const { 
    accounts, budgets, transactions,
    debts, fixedTransactions, handlePayment, handleTransaction
  } = useData();
  
  const { toast } = useToast();
  
  const quickActionSchema = useMemo(() => createQuickActionSchema(accounts), [accounts]);

  const form = useForm<z.infer<typeof quickActionSchema>>({
    resolver: zodResolver(quickActionSchema),
    defaultValues: {
        type: 'Gasto',
        description: '',
        amount: undefined,
        sourceAccountId: '',
        destinationAccountId: '',
        category: '',
        date: new Date(),
        paymentTargetId: '',
    },
  });

  const watchType = form.watch('type');
  const watchDescription = form.watch('description');
  const [debouncedDescription] = useDebounce(watchDescription, 1000);
  const watchPaymentTarget = form.watch('paymentTargetId');
  const watchSourceAccountId = form.watch('sourceAccountId');

  useEffect(() => {
    if (!isOpen) {
        form.reset({
            type: 'Gasto',
            description: '',
            amount: undefined,
            sourceAccountId: '',
            destinationAccountId: '',
            category: '',
            date: new Date(),
            paymentTargetId: '',
        });
    }
  }, [isOpen, form]);

  useEffect(() => {
    const defaultDescription = watchType === 'Transferencia' ? 'Transferencia entre cuentas' : '';
    form.setValue('description', defaultDescription);

    if (watchType === 'Ingreso') {
        form.setValue('category', 'Ingresos');
        form.setValue('amount', undefined);
    } else if (watchType === 'Pago') {
        form.setValue('category', 'Pago de Deudas');
        form.setValue('paymentTargetId', ''); // Reset on tab switch
    } else if (watchType === 'Transferencia') {
        form.setValue('category', 'Transferencia');
    } else if (form.getValues('category') === 'Ingresos' || form.getValues('category') === 'Transferencia') {
        form.setValue('category', '');
    }
  }, [watchType, form]);


  useEffect(() => {
    const autoCategorize = async () => {
        if (watchType !== 'Gasto' || debouncedDescription.length < 5) return;
        
        setIsCategorizing(true);
        try {
            const availableBudgets = budgets.map(b => ({id: b.id, category: b.category}));
            const result = await categorizeTransaction({ 
                description: debouncedDescription,
                budgets: availableBudgets,
                transactionType: 'Gasto',
            });
            if (result.category && budgets.some(b => b.category === result.category)) {
                form.setValue('category', result.category, { shouldValidate: true });
                toast({
                    title: '🪄 Categoría Sugerida',
                    description: `Hemos asignado automáticamente la categoría "${result.category}".`,
                });
            }
        } catch (error) {
            console.error("Error categorizing transaction:", error);
        } finally {
            setIsCategorizing(false);
        }
    };
    
    autoCategorize();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedDescription, watchType, budgets, form, toast]);

  const selectedPaymentTarget = useMemo(() => {
    if (watchType !== 'Pago' || !watchPaymentTarget) return null;
    const [type, id] = watchPaymentTarget.split(/-(.*)/s);
    if (type === 'debt') return debts.find(d => d.id === id);
    if (type === 'ob') return fixedTransactions.find(ft => ft.id === id);
    return null;
  }, [watchPaymentTarget, watchType, debts, fixedTransactions]);


  useEffect(() => {
    if (selectedPaymentTarget) {
        if ('monthlyPayment' in selectedPaymentTarget) { // It's a Debt
            form.setValue('description', `Pago de ${selectedPaymentTarget.name}`);
            form.setValue('amount', selectedPaymentTarget.monthlyPayment);
        } else { // It's a FixedTransaction
            form.setValue('description', selectedPaymentTarget.description);
            form.setValue('amount', selectedPaymentTarget.amount);
        }
    }
  }, [selectedPaymentTarget, form]);

 const onSubmit = (values: z.infer<typeof quickActionSchema>) => {
    if ((values.type === 'Gasto' || values.type === 'Pago') && !values.category) {
      form.setError('category', { message: 'La categoría es requerida.' });
      return;
    }
    
    const sourceAccount = accounts.find(acc => acc.id === values.sourceAccountId);
    if (!sourceAccount) {
        toast({ title: 'Error', description: 'Cuenta de origen no encontrada.', variant: 'destructive' });
        return;
    }

    if (values.type === 'Pago') {
        if (!selectedPaymentTarget) {
            form.setError('paymentTargetId', { message: 'Debes seleccionar qué quieres pagar.' });
            return;
        }

        const paymentType = 'monthlyPayment' in selectedPaymentTarget ? 'debt' : 'obligation';
        
        handlePayment({
            type: paymentType,
            target: selectedPaymentTarget,
            accountId: values.sourceAccountId,
            amount: values.amount,
            date: values.date
        });

    } else {
        const payload = {
            type: values.type,
            description: values.description,
            amount: values.amount,
            category: values.type === 'Transferencia' ? 'Transferencia' : values.type === 'Ingreso' ? 'Ingresos' : values.category!,
            accountId: values.type === 'Transferencia' ? '' : values.sourceAccountId,
            sourceAccountId: values.type === 'Transferencia' ? values.sourceAccountId : undefined,
            destinationAccountId: values.type === 'Transferencia' ? values.destinationAccountId : undefined,
            date: values.date,
            currency: sourceAccount.currency,
        };

        handleTransaction(payload as TransactionPayload);
    }
    
    toast({
        title: '✅ Transacción Registrada',
        description: `${values.type} de ${values.description} por ${formatCurrency(values.amount, sourceAccount.currency)}.`,
    });
    
    setIsOpen(false);
  };
  
  const debtTargets = debts.map(d => ({ 
      id: `debt-${d.id}`, 
      name: d.name, 
      amount: d.monthlyPayment,
      type: d.type,
      accountId: d.accountId,
      originalId: d.id,
      currency: d.currency || 'PYG',
  }));
  const obligationTargets = fixedTransactions.filter(ft => ft.type === 'Gasto').map(ft => ({ 
      id: `ob-${ft.id}`, 
      name: ft.description, 
      amount: ft.amount,
      type: 'Obligación',
      accountId: ft.accountId,
      originalId: ft.id,
      currency: ft.currency || 'PYG',
  }));
  const allPaymentTargets = [...debtTargets, ...obligationTargets];

  const currentSelectedPaymentTargetDetails = allPaymentTargets.find(t => t.id === watchPaymentTarget);
  const isTcPayment = currentSelectedPaymentTargetDetails?.type === 'Tarjeta de Crédito';
  
  const selectedAccountCurrency = accounts.find(acc => acc.id === watchSourceAccountId)?.currency || 'PYG';
  const amountLabel = selectedAccountCurrency === 'PYG' ? 'Monto (₲)' : 'Monto (US$)';


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="icon" className="fixed bottom-6 right-24 z-50 rounded-full w-14 h-14 shadow-lg" id="tour-step-quick-add">
          <Plus className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registro Rápido</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
           <div className="grid grid-cols-4 gap-2">
              <Button type="button" variant={watchType === 'Gasto' ? 'default' : 'outline'} onClick={() => form.setValue('type', 'Gasto')} className="h-auto py-3 flex-col gap-1 text-xs sm:text-sm"><ArrowDown className="w-5 h-5" />Gasto</Button>
              <Button type="button" variant={watchType === 'Ingreso' ? 'default' : 'outline'} onClick={() => form.setValue('type', 'Ingreso')} className="h-auto py-3 flex-col gap-1 text-xs sm:text-sm"><ArrowUp className="w-5 h-5" />Ingreso</Button>
              <Button type="button" variant={watchType === 'Transferencia' ? 'default' : 'outline'} onClick={() => form.setValue('type', 'Transferencia')} className="h-auto py-3 flex-col gap-1 text-xs sm:text-sm"><ArrowRightLeft className="w-5 h-5" />Transferencia</Button>
              <Button type="button" variant={watchType === 'Pago' ? 'default' : 'outline'} onClick={() => form.setValue('type', 'Pago')} className="h-auto py-3 flex-col gap-1 text-xs sm:text-sm"><HandCoins className="w-5 h-5" />Pagos</Button>
            </div>

            {watchType !== 'Pago' ? (
                <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl><Input placeholder={watchType === 'Gasto' ? "Ej: Compra en supermercado" : watchType === 'Ingreso' ? "Ej: Salario mensual" : "Transferencia entre cuentas"} {...field} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            ) : (
                <FormField
                    control={form.control}
                    name="paymentTargetId"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>¿Qué quieres pagar?</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                                <SelectTrigger><SelectValue placeholder="Selecciona una deuda u obligación" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {debtTargets.length > 0 && (
                                    <SelectGroup>
                                        <SelectLabel>Deudas (Préstamos / TC)</SelectLabel>
                                        {debtTargets.map((target) => (
                                            <SelectItem key={target.id} value={target.id}>
                                                {`${target.name} (${formatCurrency(target.amount, target.currency)})`}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                )}
                                {obligationTargets.length > 0 && (
                                     <SelectGroup>
                                        <SelectLabel>Obligaciones Fijas</SelectLabel>
                                        {obligationTargets.map((target) => (
                                            <SelectItem key={target.id} value={target.id}>
                                                {`${target.name} (${formatCurrency(target.amount, target.currency)})`}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                )}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{amountLabel}</FormLabel>
                    <FormControl>
                        <Input 
                            type="number" 
                            placeholder={isTcPayment ? `Mínimo: ${formatCurrency(currentSelectedPaymentTargetDetails?.amount || 0, currentSelectedPaymentTargetDetails?.currency)}` : '150000'}
                            {...field} 
                            value={field.value ?? ''} 
                            readOnly={watchType === 'Pago' && !isTcPayment}
                        />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Fecha</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant={"outline"} className={cn('w-full justify-start text-left font-normal', !field.value && 'text-muted-foreground')}>
                            <CalendarIcon className="mr-2 h-4 w-4 opacity-50" />
                            {field.value ? format(field.value, 'PPP', { locale: es }) : (<span>Elige una fecha</span>)}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} disabled={(date) => date > new Date() || date < new Date('1900-01-01')} initialFocus />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="sourceAccountId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cuenta de Origen</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Selecciona una cuenta" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {`${account.name} (${formatCurrency(calculateBalance(account, transactions), account.currency)})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {watchType === 'Transferencia' && (
                <FormField
                    control={form.control}
                    name="destinationAccountId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Cuenta de Destino</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger><SelectValue placeholder="Selecciona una cuenta" /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {accounts.map((account) => (
                                        <SelectItem key={account.id} value={account.id}>
                                            {`${account.name} (${formatCurrency(calculateBalance(account, transactions), account.currency)})`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            )}
           
            {watchType === 'Gasto' && (
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <div className="relative flex items-center">
                      <Select onValueChange={field.onChange} value={field.value ?? ''}>
                        <FormControl>
                          <SelectTrigger id="category-trigger" className={isCategorizing ? 'pr-8' : ''}>
                            <SelectValue placeholder="Selecciona una categoría" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {budgets
                            .filter((b) => b.category !== 'Pago de Deudas')
                            .map((budget) => (
                              <SelectItem key={budget.id} value={budget.category}>
                                {budget.category}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      {isCategorizing && (
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 h-full flex items-center pointer-events-none">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancelar</Button>
              <Button type="submit">Registrar</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

    
