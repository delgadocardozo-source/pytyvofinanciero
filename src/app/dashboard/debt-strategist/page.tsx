
'use client';

import DebtStrategistView from '@/components/debt-strategist/debt-strategist-view';
import { useData } from '@/contexts/data-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function DebtStrategistPage() {
    const { debts } = useData();

    return (
        <div className="space-y-6">
             <div>
                <h1 className="text-xl sm:text-2xl font-bold font-heading">Estratega de Deudas</h1>
                <p className="text-muted-foreground text-sm sm:text-base">Visualiza tu plan para liberarte de las deudas y acelera el proceso.</p>
            </div>
            
            {debts.length > 0 ? (
                <DebtStrategistView debts={debts} />
            ) : (
                <Card>
                    <CardContent className="pt-12 pb-12 flex flex-col items-center justify-center text-center">
                        <div className="p-4 bg-green-100 dark:bg-green-900/20 rounded-full mb-4">
                           <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">¡Felicidades!</h2>
                        <p className="text-muted-foreground max-w-sm mb-6">No tienes deudas registradas en este momento. ¡Sigue así y enfócate en tus metas de ahorro!</p>
                        <Link href="/dashboard/savings" passHref>
                           <Button>Ver Metas de Ahorro</Button>
                        </Link>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
