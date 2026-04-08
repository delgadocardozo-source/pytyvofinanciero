
'use client';
import { useMemo, useState } from 'react';
import type { DateRange } from "react-day-picker"
import { isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { useData } from '@/contexts/data-context';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerWithRange } from '@/components/ui/date-range-picker';
import { XCircle } from 'lucide-react';
import RecentTransactions from '@/components/dashboard/recent-transactions';

export default function ExpensesPage() {
    const { accounts, budgets, transactions } = useData();
    
    // State for filters
    const [filterAccount, setFilterAccount] = useState<string>('all');
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [filterDate, setFilterDate] = useState<DateRange | undefined>(undefined);
    
    const clearFilters = () => {
        setFilterAccount('all');
        setFilterCategory('all');
        setFilterDate(undefined);
    }

    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            const date = new Date(t.date);
            const isAccountMatch = filterAccount === 'all' || t.accountId === filterAccount || t.sourceAccountId === filterAccount || t.destinationAccountId === filterAccount;
            const isCategoryMatch = filterCategory === 'all' || t.category === filterCategory;
            
            let isDateMatch = true;
            if (filterDate?.from && filterDate?.to) {
                isDateMatch = isWithinInterval(date, { start: startOfDay(filterDate.from), end: endOfDay(filterDate.to) });
            } else if (filterDate?.from) {
                isDateMatch = isWithinInterval(date, { start: startOfDay(filterDate.from), end: endOfDay(filterDate.from) });
            }

            return isAccountMatch && isCategoryMatch && isDateMatch;
        });
    }, [transactions, filterAccount, filterCategory, filterDate]);

    const hasActiveFilters = filterAccount !== 'all' || filterCategory !== 'all' || filterDate !== undefined;


    return (
        <div className="space-y-6">
            <h1 className="text-xl sm:text-2xl font-bold font-heading">Historial de Transacciones</h1>
            
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Filtros</CardTitle>
                        <CardDescription>
                            Busca y filtra tus transacciones para un mejor análisis.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="flex flex-col space-y-1.5">
                                <label className="text-sm font-medium">Cuenta</label>
                                <Select value={filterAccount} onValueChange={setFilterAccount}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Todas las cuentas" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todas las Cuentas</SelectItem>
                                        {accounts.map(account => (
                                            <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col space-y-1.5">
                                <label className="text-sm font-medium">Categoría</label>
                                <Select value={filterCategory} onValueChange={setFilterCategory}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Todas las categorías" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todas las Categorías</SelectItem>
                                        {budgets.map(budget => (
                                            <SelectItem key={budget.id} value={budget.category}>{budget.category}</SelectItem>
                                        ))}
                                        <SelectItem value="Pago de Deudas">Pago de Deudas</SelectItem>
                                        <SelectItem value="Ingresos">Ingresos</SelectItem>
                                        <SelectItem value="Ahorro">Ahorro</SelectItem>
                                        <SelectItem value="Transferencia">Transferencia</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col space-y-1.5">
                                <label className="text-sm font-medium">Rango de Fechas</label>
                                <DatePickerWithRange date={filterDate} setDate={setFilterDate} />
                            </div>
                            {hasActiveFilters && (
                                <div className="flex items-end md:col-span-2 lg:col-span-3">
                                    <Button variant="ghost" onClick={clearFilters} className="w-full">
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Limpiar Filtros
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <RecentTransactions transactions={filteredTransactions} title="Resultados del Filtro" description={`${filteredTransactions.length} transacciones encontradas.`} />
            </div>
        </div>
    );
}
