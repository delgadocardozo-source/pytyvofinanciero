
'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import { detectAntExpenses, type DetectAntExpensesOutput } from '@/ai/flows/detect-ant-expenses';
import type { Transaction } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Wand2, BarChart, ChevronUp } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AntExpensesDetectorProps {
    monthlyTransactions: Transaction[];
}

export default function AntExpensesDetector({ monthlyTransactions }: AntExpensesDetectorProps) {
    const { monthlyIncome } = useData();
    const [isLoading, setIsLoading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState<DetectAntExpensesOutput | null>(null);
    const [isOpen, setIsOpen] = useState(false);

    const handleAnalysis = async () => {
        setIsLoading(true);
        setIsOpen(true); // Open the collapsible content to show loading state
        try {
            const transactionsForAI = monthlyTransactions
                .filter(t => t.type === 'Gasto')
                .map(t => ({
                    id: t.id,
                    description: t.description,
                    amount: t.amount,
                    category: t.category,
                    date: format(new Date(t.date as Date), 'yyyy-MM-dd'),
                }));
            
            const result = await detectAntExpenses({
                transactions: transactionsForAI,
                monthlyIncome: monthlyIncome,
            });
            setAnalysisResult(result);
        } catch (error) {
            console.error('Error detecting ant expenses:', error);
            setAnalysisResult({
                totalAmount: 0,
                identifiedExpenses: [],
                analysis: 'Ocurrió un error al analizar tus gastos. Por favor, inténtalo de nuevo más tarde.',
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <Wand2 className="h-6 w-6 text-primary" />
                                Detector de Gastos Hormiga
                            </CardTitle>
                            <CardDescription>Usa la IA para descubrir cómo los pequeños gastos impactan tus finanzas.</CardDescription>
                        </div>
                         <CollapsibleTrigger asChild>
                            <Button className="w-full sm:w-auto" onClick={handleAnalysis} disabled={isLoading}>
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <BarChart className="mr-2 h-4 w-4" />
                                )}
                                {isLoading ? 'Analizando...' : analysisResult ? 'Volver a Analizar' : 'Analizar mis gastos hormiga'}
                            </Button>
                        </CollapsibleTrigger>
                    </div>
                </CardHeader>

                <CollapsibleContent>
                    <CardContent>
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center p-8 space-y-2">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                <p className="text-muted-foreground">La IA está revisando tus transacciones...</p>
                            </div>
                        ) : analysisResult && (
                            <div className="space-y-4">
                                <Alert className="border-primary/50 bg-primary/5 text-primary">
                                    <Wand2 className="h-4 w-4 !text-primary" />
                                    <AlertTitle className="font-semibold text-primary">Análisis de la IA</AlertTitle>
                                    <AlertDescription className="text-primary/90">
                                        {analysisResult.analysis}
                                    </AlertDescription>
                                </Alert>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-base">Impacto Total</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-2xl font-bold text-destructive">{formatCurrency(analysisResult.totalAmount)}</p>
                                        </CardContent>
                                    </Card>
                                    <Card className="md:col-span-2">
                                         <CardHeader>
                                            <CardTitle className="text-base">Gastos Identificados</CardTitle>
                                            <CardDescription>{analysisResult.identifiedExpenses.length} transacciones clasificadas como gastos hormiga.</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <ScrollArea className="h-48">
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead>Fecha</TableHead>
                                                            <TableHead>Descripción</TableHead>
                                                            <TableHead className="text-right">Monto</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {analysisResult.identifiedExpenses.map(exp => (
                                                            <TableRow key={exp.transactionId}>
                                                                <TableCell>{format(new Date(exp.date), 'dd/MM', { locale: es })}</TableCell>
                                                                <TableCell>{exp.description}</TableCell>
                                                                <TableCell className="text-right font-medium">{formatCurrency(exp.amount)}</TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </ScrollArea>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </CollapsibleContent>
            </Card>
        </Collapsible>
    );
}
