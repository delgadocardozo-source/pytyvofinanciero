
'use client';

import { useState, useMemo } from 'react';
import BudgetManager from '@/components/budgets/budget-manager';
import FixedTransactionsManager from '@/components/budgets/fixed-transactions-manager';
import DebtManager from '@/components/budgets/debt-manager';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useData } from '@/contexts/data-context';
import { useToast } from '@/hooks/use-toast';
import { Save, Loader2 } from 'lucide-react';

export default function BudgetsPage() {
  const { budgets, handleSavePlan } = useData();
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await handleSavePlan();
      toast({
          title: '✅ Cambios Guardados',
          description: 'Tu planificación mensual ha sido guardada con éxito.',
      });
    } catch(error) {
       toast({
          title: '❌ Error al Guardar',
          description: 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
          variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };


  return (
    <div className="space-y-8">
       <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
            <h1 className="text-xl sm:text-2xl font-bold font-heading">Planificación Mensual</h1>
            <p className="text-muted-foreground text-sm sm:text-base">Define tus ingresos y gastos fijos para construir un presupuesto basado en tu realidad.</p>
        </div>
        <Button onClick={handleSaveAll} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar Planificación
        </Button>
      </div>
      
      {/* Paso 1 y 2 combinados: Ingreso y Presupuesto */}
      <Card>
        <CardHeader>
          <CardTitle>Paso 1: Tu Ingreso y Presupuesto</CardTitle>
          <CardDescription>
            Define tu ingreso mensual para que la IA genere las categorías. Los montos se calcularán automáticamente con tus deudas y obligaciones.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BudgetManager />
        </CardContent>
      </Card>

      {/* Solo mostrar los siguientes pasos si ya se generó un presupuesto */}
      {budgets.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Paso 2: Tus Deudas</CardTitle>
              <CardDescription>
                Registra tus deudas. Sus cuotas mensuales se sumarán automáticamente a la categoría "Pago de Deudas" de tu presupuesto. Usa el botón de "+" para añadir nuevas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DebtManager />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Paso 3: Tus Obligaciones y Pagos Fijos</CardTitle>
              <CardDescription>
                Administra tus gastos recurrentes. Cada uno se sumará automáticamente a su categoría de presupuesto correspondiente. Usa el botón de "+" para añadir nuevas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FixedTransactionsManager />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
