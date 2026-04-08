

'use client';
import type { Transaction } from '@/lib/types';
import { useData } from '@/contexts/data-context';
import { formatCurrency } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowUpRight, ArrowDownLeft, ArrowRightLeft } from 'lucide-react';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { Timestamp } from 'firebase/firestore';


interface RecentTransactionsProps {
  transactions?: Transaction[], 
  title?: string;
  description?: string;
}

export default function RecentTransactions({ transactions: filteredTransactions, title, description }: RecentTransactionsProps) {
  const { accounts, transactions: allTransactions } = useData();
  const transactions = filteredTransactions || allTransactions;

  const getAccountName = (accountId: string) => {
    return accounts.find(a => a.id === accountId)?.name ?? 'Desconocida';
  }
  
  const getTransactionTitle = (t: Transaction) => {
    if (t.type === 'Transferencia' && t.sourceAccountId && t.destinationAccountId) {
      return `De ${getAccountName(t.sourceAccountId)} a ${getAccountName(t.destinationAccountId)}`;
    }
    return t.description;
  }

  const getTransactionAccountInfo = (t: Transaction) => {
    if (t.type === 'Transferencia') {
        return <Badge variant="outline">Transferencia</Badge>;
    }
    return getAccountName(t.accountId);
  }
  
  const getDateFromTransaction = (t: Transaction): Date => {
    if (t.date instanceof Date) {
        return t.date;
    }
    if (t.date && typeof (t.date as any).toDate === 'function') { // Firestore Timestamp
        return (t.date as Timestamp).toDate();
    }
    if (typeof t.date === 'string') {
        return new Date(t.date);
    }
    // Fallback for serverTimestamp() before it's resolved, or any other case
    return new Date(); 
  }

  const now = new Date();
  const start = startOfMonth(now);
  const end = endOfMonth(now);

  const transactionsToShow = (title ? transactions : transactions.filter(t => isWithinInterval(getDateFromTransaction(t), { start, end }))).sort((a,b) => getDateFromTransaction(b).getTime() - getDateFromTransaction(a).getTime());

  const defaultTitle = "Movimientos del Mes";
  const defaultDescription = "Un resumen de tus ingresos y gastos del mes actual.";


  return (
    <Card>
      <CardHeader className='flex-row items-center justify-between'>
        <div>
            <CardTitle>{title || defaultTitle}</CardTitle>
            <CardDescription>{description || defaultDescription}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead className="hidden sm:table-cell">Categoría</TableHead>
                <TableHead className="hidden md:table-cell">Fecha</TableHead>
                <TableHead className="text-right">Monto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactionsToShow.length === 0 && (
                  <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                          No se encontraron transacciones con los criterios seleccionados.
                      </TableCell>
                  </TableRow>
              )}
              {transactionsToShow.map((t) => {
                const transactionDate = getDateFromTransaction(t);
                return (
                  <TableRow key={t.id}>
                    <TableCell className="min-w-[200px]">
                      <div className="flex items-center gap-2">
                        {t.type === 'Ingreso' && <ArrowUpRight className="h-4 w-4 text-green-500 flex-shrink-0" />}
                        {t.type === 'Gasto' && <ArrowDownLeft className="h-4 w-4 text-red-500 flex-shrink-0" />}
                        {t.type === 'Transferencia' && <ArrowRightLeft className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                        <div className="font-medium truncate">{getTransactionTitle(t)}</div>
                      </div>
                      <div className="text-xs text-muted-foreground md:hidden mt-1">
                        {getAccountName(t.accountId)} - {format(transactionDate, "dd/MM/yy")}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant={t.type === 'Transferencia' ? 'secondary' : 'outline'}>
                        {t.type === 'Transferencia' ? 'Transferencia' : t.category}
                        </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{format(transactionDate, "dd 'de' MMMM, yyyy", { locale: es })}</TableCell>
                    <TableCell className={`text-right font-semibold ${t.type === 'Ingreso' ? 'text-green-600' : t.type === 'Gasto' ? '' : 'text-muted-foreground'}`}>
                      {t.type === 'Gasto' ? '-' : t.type === 'Ingreso' ? '+' : ''}{formatCurrency(t.amount, t.currency)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
