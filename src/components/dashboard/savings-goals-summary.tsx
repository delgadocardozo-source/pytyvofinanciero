
'use client';
import type { SavingsGoal } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import SavingsGoalFormDialog from '../savings/savings-goal-form-dialog';
import { useToast } from '@/hooks/use-toast';


export default function SavingsGoalsSummary() {
  const { savingsGoals, setSavingsGoals } = useData();
  const { toast } = useToast();

  const handleSaveGoal = (goalToSave: SavingsGoal) => {
    const isEditing = savingsGoals.some(g => g.id === goalToSave.id);
    if (isEditing) {
        setSavingsGoals(goals => goals.map(g => g.id === goalToSave.id ? goalToSave : g));
    } else {
        setSavingsGoals(goals => [...goals, goalToSave]);
        toast({
            title: '🎉 Nueva Meta Creada',
            description: `Se ha añadido la meta "${goalToSave.name}".`,
        });
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Metas de Ahorro</CardTitle>
        <CardDescription>Tu progreso hacia tus objetivos financieros.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {savingsGoals.map((goal) => {
          const progress = (goal.currentAmount / goal.targetAmount) * 100;
          return (
            <div key={goal.id} className="grid gap-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">{goal.name}</span>
                <span className="text-sm font-bold text-primary">
                  {Math.round(progress)}%
                </span>
              </div>
              <Progress value={progress} />
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>{formatCurrency(goal.currentAmount)}</span>
                <span>{formatCurrency(goal.targetAmount)}</span>
              </div>
            </div>
          );
        })}
      </CardContent>
      <CardFooter>
        <SavingsGoalFormDialog onSave={handleSaveGoal}>
          <Button className="w-full" variant="outline">
            <PlusCircle className="mr-2 h-4 w-4" />
            Nueva Meta
          </Button>
        </SavingsGoalFormDialog>
      </CardFooter>
    </Card>
  );
}
