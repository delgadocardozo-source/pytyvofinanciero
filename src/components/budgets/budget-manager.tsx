
'use client';

import { useState, useEffect, useMemo } from 'react';
import * as LucideIcons from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { generateBudgetCategories } from '@/ai/flows/automated-budget-allocation';
import { useData } from '@/contexts/data-context';
import type { Budget, Debt, FixedTransaction } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Wand2, X, PlusCircle, Save, Edit, Bot, Info } from 'lucide-react';

const incomeSchema = z.object({
  monthlyIncome: z.coerce.number().min(1, { message: 'El ingreso debe ser mayor a 0.' }),
});

type IconName = keyof typeof LucideIcons;

function isLucideIcon(name: string): name is IconName {
  return name in LucideIcons;
}

const DynamicIcon = ({ name }: { name: string }) => {
    if (isLucideIcon(name)) {
      const IconComponent = LucideIcons[name];
      return <IconComponent className="h-6 w-6 text-muted-foreground" />;
    }
    return <LucideIcons.CircleDollarSign className="h-6 w-6 text-muted-foreground" />;
};


export default function BudgetManager() {
  const { 
    budgets, setBudgets, accounts, savingsGoals, 
    transactions, debts, fixedTransactions, monthlyIncome, setMonthlyIncome 
  } = useData();

  const [isLoading, setIsLoading] = useState(false);
  const [isAiRecommending, setIsAiRecommending] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof incomeSchema>>({
    resolver: zodResolver(incomeSchema),
    defaultValues: {
      monthlyIncome: 0,
    },
  });

  useEffect(() => {
    form.setValue('monthlyIncome', monthlyIncome);
  }, [monthlyIncome, form]);

  const autoCalculatedBudgets = useMemo(() => {
    const debtPaymentTotal = debts.reduce((sum, debt) => sum + debt.monthlyPayment, 0);
    const fixedTransactionTotals = fixedTransactions.reduce((acc, ft) => {
        if (ft.type === 'Gasto') {
            const category = ft.budgetId || 'Otros';
            if (!acc[category]) {
                acc[category] = 0;
            }
            acc[category] += ft.amount;
        }
        return acc;
    }, {} as Record<string, number>);

    return {
        'Pago de Deudas': debtPaymentTotal,
        ...fixedTransactionTotals
    };
  }, [debts, fixedTransactions]);


  async function onGenerate(values: z.infer<typeof incomeSchema>) {
    setIsLoading(true);
    setIsEditing(true);
    setMonthlyIncome(values.monthlyIncome); // Save the income
    try {
      const result = await generateBudgetCategories({ 
        monthlyIncome: values.monthlyIncome,
        debts: []
      });
      const generatedBudgets: Budget[] = result.categories.map((budget, index) => ({
        id: `gen-${index}`,
        category: budget.category,
        allocated: budget.amount, 
        icon: budget.icon
      }));

      if (!generatedBudgets.some(b => b.category === 'Pago de Deudas')) {
        generatedBudgets.push({
            id: 'gen-debt',
            category: 'Pago de Deudas',
            allocated: 0,
            icon: 'Landmark',
        });
      }

      setBudgets(generatedBudgets);
    } catch (error) {
      console.error('Error generating budget categories:', error);
      toast({
        title: 'Error de IA',
        description: 'No se pudo generar el presupuesto. Inténtalo de nuevo.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  const handleAllocatedChange = (budgetId: string, newAmount: string) => {
    const amount = parseFloat(newAmount) || 0;
    setBudgets(currentBudgets => currentBudgets.map(b => b.id === budgetId ? { ...b, allocated: amount } : b));
  };

  const handleRemoveBudget = (budgetId: string) => {
    const budgetToRemove = budgets.find(b => b.id === budgetId);
    if (!budgetToRemove) return;

    // Check if there are transactions associated with this budget category
    const hasTransactions = transactions.some(t => t.category === budgetToRemove.category);
    if (hasTransactions) {
      toast({
        title: '🚫 No se puede eliminar',
        description: `La categoría "${budgetToRemove.category}" tiene transacciones registradas. Debes recategorizarlas primero.`,
        variant: 'destructive',
      });
      return;
    }

    setBudgets(currentBudgets => currentBudgets.filter(b => b.id !== budgetId));
    
    toast({
      title: '🗑️ Categoría Eliminada',
      description: `Se ha eliminado la categoría "${budgetToRemove.category}".`,
    });
  };

  const handleConfirmChanges = () => {
    setIsEditing(false);
    const currentFormIncome = form.getValues('monthlyIncome');
    setMonthlyIncome(currentFormIncome);
    toast({
      title: '✅ Presupuesto listo para Guardar',
      description: 'Haz clic en "Guardar Planificación" arriba para persistir los cambios.',
    });
  };
  
  const handleAddNewCategory = () => {
    const newCategory: Budget = {
      id: `manual-${Date.now()}`,
      category: 'Nueva Categoría',
      allocated: 0,
      icon: 'Plus'
    };
    setBudgets(currentBudgets => [...currentBudgets, newCategory]);
  };
  
  const handleReset = () => {
    setBudgets([]);
    setIsEditing(true);
  }

  const budgetsLoaded = budgets && budgets.length > 0;

  if (budgetsLoaded) {
    const totalAllocated = budgets.reduce((sum, b) => {
        const allocatedAmount = autoCalculatedBudgets[b.category] ?? b.allocated;
        return sum + allocatedAmount;
    }, 0);
    const difference = monthlyIncome - totalAllocated;

    const isCategoryReadOnly = (category: string) => {
        return category in autoCalculatedBudgets;
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                <h3 className="text-lg font-medium">Tu Plan de Presupuesto</h3>
                <p className="text-muted-foreground">
                  {isEditing ? "Ajusta los montos según necesites." : "Tu presupuesto está listo para guardar."}
                </p>
            </div>
            <div className="text-right">
                <p className="text-sm text-muted-foreground">Ingreso: {formatCurrency(monthlyIncome)}</p>
                <p className={`text-sm font-semibold ${difference >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                    {difference >= 0 ? 'Sobrante' : 'Faltante'}: {formatCurrency(Math.abs(difference))}
                </p>
            </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {budgets.map((budget) => {
            const isReadOnly = !isEditing || isCategoryReadOnly(budget.category);
            const displayAmount = isReadOnly ? (autoCalculatedBudgets[budget.category] || 0) : budget.allocated;
            
            return (
                <Card key={budget.id} className="relative flex flex-col justify-between">
                    {isEditing && (
                      <button 
                          onClick={() => handleRemoveBudget(budget.id)} 
                          className="absolute top-2 right-2 p-1 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                      >
                          <X className="h-4 w-4" />
                      </button>
                    )}
                    <CardContent className="pt-6 space-y-4">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-muted rounded-full">
                               <DynamicIcon name={budget.icon || 'CircleDollarSign'} />
                            </div>
                            <Input 
                              value={budget.category}
                              onChange={(e) => setBudgets(currentBudgets => currentBudgets.map(b => b.id === budget.id ? { ...b, category: e.target.value } : b))}
                              className="text-lg font-semibold border-none shadow-none p-0 focus-visible:ring-0 focus-visible:ring-offset-0 read-only:bg-transparent"
                              readOnly={!isEditing}
                            />
                        </div>
                        <div>
                           <div className="flex items-center gap-1">
                             <Label htmlFor={`amount-${budget.id}`} className="text-xs text-muted-foreground">Monto Asignado (₲)</Label>
                             {isReadOnly && <Info className="h-3 w-3 text-muted-foreground" title="Este monto se calcula automáticamente a partir de tus deudas y obligaciones." />}
                           </div>
                            <Input 
                                id={`amount-${budget.id}`}
                                type="number"
                                value={displayAmount || ''}
                                onChange={(e) => handleAllocatedChange(budget.id, e.target.value)}
                                className="text-2xl font-bold border-none shadow-none p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 read-only:bg-transparent disabled:opacity-100"
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                            />
                        </div>
                    </CardContent>
                </Card>
            )
          })}
          {isEditing && (
            <Button variant="outline" className="h-full min-h-[160px] flex-col gap-2" onClick={handleAddNewCategory}>
                <PlusCircle className="h-8 w-8" />
                <span>Añadir Categoría Manual</span>
            </Button>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-6">
            <Button onClick={handleReset} variant="outline">
                Empezar de nuevo
            </Button>
            {isEditing ? (
              <Button onClick={handleConfirmChanges}>
                  <Save className="mr-2 h-4 w-4" />
                  Confirmar Cambios
              </Button>
            ) : (
                <>
                    <Button onClick={() => setIsEditing(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Editar Presupuesto
                    </Button>
                </>
            )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Wand2 className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Genera tu Estructura de Presupuesto</h2>
        <p className="text-muted-foreground mb-6">Define tu ingreso mensual y la IA creará las categorías. Los montos se llenarán automáticamente con tus gastos fijos.</p>
        <Form {...form}>
        <form onSubmit={form.handleSubmit(onGenerate)} className="space-y-4">
            <FormField
            control={form.control}
            name="monthlyIncome"
            render={({ field }) => (
                <FormItem id="tour-step-income">
                <FormLabel className="sr-only">Ingreso Mensual Fijo (en ₲)</FormLabel>
                <FormControl>
                    <Input 
                        type="number" 
                        placeholder="Ingresa tu ingreso mensual (Ej: 3000000)" 
                        {...field}
                        value={field.value || ''}
                        onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                        className="text-center"
                    />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
            <Button type="submit" disabled={isLoading} className="w-full" id="tour-step-ai-budget">
            {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Wand2 className="mr-2 h-4 w-4" />
            )}
            Generar Categorías con IA
            </Button>
        </form>
        </Form>
    </div>
  );
}

    
