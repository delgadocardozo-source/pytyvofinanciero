

'use client';

import { useToast } from '@/hooks/use-toast';
import SavingsGoalCard from '@/components/savings/savings-goal-card';
import SavingsGoalFormDialog from '@/components/savings/savings-goal-form-dialog';
import { PlusCircle, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { SavingsGoal } from '@/lib/types';
import { useData } from '@/contexts/data-context';

export default function SavingsPage() {
  const { savingsGoals, setSavingsGoals } = useData();
  const { toast } = useToast();

  const handleDeleteGoal = (goalId: string) => {
    const goalToDelete = savingsGoals.find(g => g.id === goalId);
    setSavingsGoals(goals => goals.filter((goal) => goal.id !== goalId));
    if (goalToDelete) {
      toast({
        title: '🗑️ Meta Eliminada',
        description: `Se ha eliminado la meta "${goalToDelete.name}".`,
        variant: 'destructive',
      });
    }
  };

  const handleSaveGoal = (goalToSave: SavingsGoal) => {
    const isEditing = savingsGoals.some(g => g.id === goalToSave.id);
    if (isEditing) {
        // Update existing goal
        setSavingsGoals(goals => goals.map(g => g.id === goalToSave.id ? goalToSave : g));
        toast({
            title: '✅ Meta Actualizada',
            description: `Se guardaron los cambios para "${goalToSave.name}".`,
        });
    } else {
        // Add new goal
        setSavingsGoals(goals => [...goals, goalToSave]);
        toast({
            title: '🎉 Nueva Meta Creada',
            description: `Se ha añadido la meta "${goalToSave.name}".`,
        });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-heading">Metas de Ahorro</h1>
          <p className="text-muted-foreground">Sigue el camino hacia tu libertad financiera.</p>
        </div>
        <SavingsGoalFormDialog onSave={handleSaveGoal}>
            <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Crear Nueva Meta
            </Button>
        </SavingsGoalFormDialog>
      </div>
      
      {savingsGoals.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {savingsGoals.map((goal) => (
            <SavingsGoalCard
              key={goal.id}
              goal={goal}
              onDelete={handleDeleteGoal}
              onUpdate={handleSaveGoal}
            />
          ))}
        </div>
      ) : (
         <Card className="col-span-full">
            <CardContent className="py-12 flex flex-col items-center justify-center text-center">
                <div className="p-4 bg-primary/10 rounded-full mb-4">
                    <Target className="h-12 w-12 text-primary" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Define tu primer objetivo</h2>
                <p className="text-muted-foreground max-w-sm mb-6">
                    Crear metas es el primer paso para hacer tus sueños realidad. ¿Qué te gustaría lograr?
                </p>
                 <SavingsGoalFormDialog onSave={handleSaveGoal}>
                    <Button size="lg">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Crear mi primera meta
                    </Button>
                </SavingsGoalFormDialog>
            </CardContent>
        </Card>
      )}

    </div>
  );
}
