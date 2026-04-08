

'use client';

import { useState, type ReactNode } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { SavingsGoal } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';

import { Button } from '@/components/ui/button';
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const goalSchema = z.object({
  name: z.string().min(3, { message: 'El nombre debe tener al menos 3 caracteres.' }),
  targetAmount: z.coerce.number().min(1, { message: 'El monto objetivo debe ser mayor a 0.' }),
  annualInterestRate: z.coerce.number().optional(),
});

interface SavingsGoalFormDialogProps {
  onSave: (goal: SavingsGoal) => void;
  existingGoal?: SavingsGoal;
  children: ReactNode;
}

export default function SavingsGoalFormDialog({ onSave, existingGoal, children }: SavingsGoalFormDialogProps) {
  const [open, setOpen] = useState(false);
  const { savingsGoals, setSavingsGoals } = useData();
  const { toast } = useToast();
  const form = useForm<z.infer<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: existingGoal?.name ?? '',
      targetAmount: existingGoal?.targetAmount || undefined,
      annualInterestRate: existingGoal?.annualInterestRate || undefined,
    },
  });

  const handleSubmit = async (values: z.infer<typeof goalSchema>) => {
    const goalData: SavingsGoal = {
      id: existingGoal?.id ?? uuidv4(),
      currentAmount: existingGoal?.currentAmount ?? 0,
      ...values,
      annualInterestRate: values.annualInterestRate || null,
    };
    
    const originalGoals = [...savingsGoals];
    
    // Optimistic update
    const isEditing = !!existingGoal;
    if (isEditing) {
        setSavingsGoals(goals => goals.map(g => g.id === goalData.id ? goalData : g));
    } else {
        setSavingsGoals(goals => [...goals, goalData]);
    }
    
    setOpen(false);

    try {
      const { id, ...dataToSave } = goalData;
      await useData.getState().updateDoc('savingsGoals', id, dataToSave);
      
      toast({
          title: existingGoal ? '✅ Meta Actualizada' : '🎉 Nueva Meta Creada',
          description: `Se han guardado los cambios para "${goalData.name}".`,
      });
      if (!existingGoal) {
        form.reset({ name: '', targetAmount: undefined, annualInterestRate: undefined });
      }
    } catch(e) {
       setSavingsGoals(originalGoals); // Revert on failure
       toast({
          title: "❌ Error",
          description: "No se pudo guardar la meta.",
          variant: "destructive"
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{existingGoal ? 'Editar Meta' : 'Crear Nueva Meta de Ahorro'}</DialogTitle>
          <DialogDescription>
            {existingGoal ? 'Actualiza los detalles de tu meta.' : 'Define tu próximo objetivo financiero.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la Meta</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej: Viaje, Fondo de emergencia" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="targetAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monto Objetivo (₲)</FormLabel>
                   <FormControl>
                      <Input
                        type="number"
                        placeholder="Ej: 5000000"
                        {...field}
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.valueAsNumber || null)}
                      />
                    </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="annualInterestRate"
              render={({ field }) => {
                return (
                    <FormItem>
                        <FormLabel>Tasa de Interés Anual (%) (Opcional)</FormLabel>
                        <FormControl>
                            <Input
                                type="number"
                                placeholder="Ej: 5.5"
                                {...field}
                                value={field.value ?? ''}
                                onChange={(e) => field.onChange(e.target.valueAsNumber || null)}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                );
              }}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                {existingGoal ? 'Guardar Cambios' : 'Crear Meta'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
