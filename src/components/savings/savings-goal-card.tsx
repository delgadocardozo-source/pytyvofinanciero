

'use client';

import type { SavingsGoal, Budget } from '@/lib/types';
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
import { Percent, Trash2, Edit, CalendarClock } from 'lucide-react';
import AddContributionDialog from './add-contribution-dialog';
import SavingsGoalFormDialog from './savings-goal-form-dialog';
import { useToast } from '@/hooks/use-toast';


interface SavingsGoalCardProps {
  goal: SavingsGoal;
  onDelete: (goalId: string) => void;
  onUpdate: (goal: SavingsGoal) => void;
}

export default function SavingsGoalCard({ goal, onDelete, onUpdate }: SavingsGoalCardProps) {
  const { budgets, handleSavePlan, setSavingsGoals, savingsGoals } = useData();
  const { toast } = useToast();
  const progress = (goal.currentAmount / goal.targetAmount) * 100;

  const calculateTimeToGoal = () => {
    const savingsBudget = budgets.find(b => b.category.toLowerCase().includes('ahorro'));
    const monthlyContribution = savingsBudget ? savingsBudget.allocated : 0;

    if (monthlyContribution <= 0) {
      return 'No hay aporte al ahorro en el presupuesto.';
    }

    const remainingAmount = goal.targetAmount - goal.currentAmount;
    if (remainingAmount <= 0) {
      return '¡Meta alcanzada!';
    }
    
    if (goal.annualInterestRate && goal.annualInterestRate > 0) {
      // Calculation with compound interest
      const monthlyRate = goal.annualInterestRate / 100 / 12;
      let futureValue = goal.currentAmount;
      let months = 0;
      const maxMonths = 1200; // 100 years limit to prevent infinite loops

      while (futureValue < goal.targetAmount && months < maxMonths) {
        futureValue = futureValue * (1 + monthlyRate) + monthlyContribution;
        months++;
      }
       if (months >= maxMonths) return "> 100 años";

      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      
      let result = '';
      if (years > 0) result += `${years} ${years > 1 ? 'años' : 'año'}`;
      if (remainingMonths > 0) result += ` y ${remainingMonths} ${remainingMonths > 1 ? 'meses' : 'mes'}`;
      return result.trim();

    } else {
      // Simple calculation
      const months = Math.ceil(remainingAmount / monthlyContribution);
      if (months > 1200) return "> 100 años";

      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;

      let result = '';
      if (years > 0) result += `${years} ${years > 1 ? 'años' : 'año'}`;
      if (remainingMonths > 0) result += ` y ${remainingMonths} ${remainingMonths > 1 ? 'meses' : 'mes'}`;
      return result.trim();
    }
  };
  
  const handleDelete = async () => {
    onDelete(goal.id);
    try {
      await handleSavePlan();
    } catch(e) {
      toast({
          title: "❌ Error",
          description: "No se pudo eliminar la meta.",
          variant: "destructive"
      });
      // Revert change on failure
      setSavingsGoals(savingsGoals);
    }
  }

  const timeToGoal = calculateTimeToGoal();


  return (
    <Card className="flex flex-col">
      <CardHeader className="relative">
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>{goal.name}</CardTitle>
                <CardDescription>Meta: {formatCurrency(goal.targetAmount)}</CardDescription>
            </div>
            <div className="flex gap-1">
                <SavingsGoalFormDialog onSave={onUpdate} existingGoal={goal}>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                        <Edit className="h-4 w-4" />
                    </Button>
                </SavingsGoalFormDialog>
                <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={handleDelete}
                    >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 flex-grow">
        <div className="space-y-2">
            <Progress value={progress} />
            <div className="flex justify-between text-sm">
                <span className="font-medium text-primary">{formatCurrency(goal.currentAmount)}</span>
                <span className="text-muted-foreground">{Math.round(progress)}%</span>
            </div>
        </div>
        <div className="flex items-center text-xs text-muted-foreground border-t pt-2 mt-2 space-x-4">
            {goal.annualInterestRate && (
                <div className="flex items-center">
                    <Percent className="h-3 w-3 mr-1" />
                    <span>Interés: {goal.annualInterestRate}%</span>
                </div>
            )}
            <div className="flex items-center">
                <CalendarClock className="h-3 w-3 mr-1" />
                <span>Tiempo est.: {timeToGoal}</span>
            </div>
        </div>
      </CardContent>
      <CardFooter>
        <AddContributionDialog goal={goal} />
      </CardFooter>
    </Card>
  );
}
