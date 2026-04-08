

'use client';

import { useState } from 'react';
import type { SavingsGoal, Account, Transaction } from '@/lib/types';
import { formatCurrency, calculateBalance } from '@/lib/utils';
import { verifySavingsDeposit } from '@/ai/flows/savings-verification-ocr';
import { useData } from '@/contexts/data-context';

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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Upload, Loader2, CheckCircle, Wand2 } from 'lucide-react';


type OcrResult = {
  amount: number;
  destinationAccount?: string;
}

const congratulatoryMessages = [
    "¡Excelente! Cada guaraní que ahorras es un paso firme hacia tu futuro. ¡Sigue así!",
    "¡Felicidades! Has invertido en tu tranquilidad financiera. ¡Tu yo del futuro te lo agradece!",
    "¡Muy bien! Estás construyendo un futuro más seguro para ti. ¡Cada aporte cuenta!",
    "¡Impresionante! Tu disciplina te está llevando a alcanzar tus metas. ¡No te detengas!",
];

export default function AddContributionDialog({ goal }: { goal: SavingsGoal }) {
  const { accounts, transactions, savingsGoals, setSavingsGoals, handleTransaction } = useData();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1); // 1: upload, 2: confirm, 3: success
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [sourceAccountId, setSourceAccountId] = useState<string | undefined>(undefined);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleOcr = async () => {
    if (!selectedFile || !sourceAccountId) {
      toast({
        title: 'Error',
        description: 'Por favor, selecciona un archivo y una cuenta de origen.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    const reader = new FileReader();
    reader.readAsDataURL(selectedFile);
    reader.onload = async () => {
      try {
        const photoDataUri = reader.result as string;
        const result = await verifySavingsDeposit({ photoDataUri });
        setOcrResult(result);
        setStep(2);
      } catch (error) {
        console.error(error);
        toast({
          title: 'Error de IA',
          description: 'No se pudo procesar la imagen. Inténtalo de nuevo.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = () => {
        setIsLoading(false);
        toast({
            title: 'Error de Archivo',
            description: 'No se pudo leer el archivo.',
            variant: 'destructive',
        });
    }
  };
  
  const handleConfirm = () => {
    if (!ocrResult || !sourceAccountId) return;
    const sourceAccount = accounts.find(a => a.id === sourceAccountId);
    if (!sourceAccount) return;

    setIsLoading(true);
    
    // 1. Create a transaction for the contribution
    const newTransaction: Omit<Transaction, 'id'|'date'> = {
        type: 'Gasto',
        description: `Aporte a meta: ${goal.name}`,
        amount: ocrResult.amount,
        accountId: sourceAccountId,
        category: 'Ahorro', 
        currency: sourceAccount.currency,
    };
    handleTransaction(newTransaction);

    // 2. Update the savings goal
    const updatedGoals = savingsGoals.map(g => 
        g.id === goal.id 
            ? { ...g, currentAmount: g.currentAmount + ocrResult.amount }
            : g
    );
    setSavingsGoals(updatedGoals);
    
    setTimeout(() => {
        setIsLoading(false);
        setStep(3);
    }, 1000);
  };
  
  const resetAndClose = () => {
    setOpen(false);
    setTimeout(() => {
        setStep(1);
        setSelectedFile(null);
        setOcrResult(null);
        setSourceAccountId(undefined);
    }, 300);
  }

  const randomMessage = congratulatoryMessages[Math.floor(Math.random() * congratulatoryMessages.length)];


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">Aportar a Meta</Button>
      </DialogTrigger>
      <DialogContent>
        {step === 1 && (
          <>
            <DialogHeader>
              <DialogTitle>Verificar Ahorro con IA</DialogTitle>
              <DialogDescription>
                Sube el comprobante de tu transferencia para confirmar tu aporte a "{goal.name}".
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid w-full max-w-sm items-center gap-1.5">
                <Label htmlFor="picture">Comprobante</Label>
                <Input id="picture" type="file" accept="image/*" onChange={handleFileChange} />
              </div>
              <div className="grid w-full max-w-sm items-center gap-1.5">
                <Label htmlFor="sourceAccount">Cuenta de Origen</Label>
                <Select onValueChange={setSourceAccountId}>
                    <SelectTrigger>
                        <SelectValue placeholder="Selecciona una cuenta" />
                    </SelectTrigger>
                    <SelectContent>
                        {accounts.filter(a => a.type !== 'Tarjeta de Crédito').map((acc, index) => {
                            const currentBalance = calculateBalance(acc, transactions);
                            return (
                                <SelectItem key={`${acc.id}-${index}`} value={acc.id}>{`${acc.name} (${formatCurrency(currentBalance, acc.currency)})`}</SelectItem>
                            )
                        })}
                    </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleOcr} disabled={isLoading || !selectedFile || !sourceAccountId}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                Verificar con IA
              </Button>
            </DialogFooter>
          </>
        )}
        {step === 2 && ocrResult && (
             <>
                <DialogHeader>
                    <DialogTitle>Confirmar Transferencia</DialogTitle>
                    <DialogDescription>
                        Nuestra IA detectó la siguiente información. ¿Es correcta?
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 my-4 p-4 bg-muted/50 rounded-lg">
                    <p><strong>Monto Detectado:</strong> <span className="font-bold text-primary">{formatCurrency(ocrResult.amount)}</span></p>
                    {ocrResult.destinationAccount && <p><strong>Cuenta Destino:</strong> {ocrResult.destinationAccount}</p>}
                    <p>Este monto será asignado a tu meta <strong>"{goal.name}"</strong> y se descontará de tu cuenta de origen.</p>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setStep(1)}>Volver</Button>
                    <Button onClick={handleConfirm} disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Sí, confirmar aporte
                    </Button>
                </DialogFooter>
             </>
        )}
        {step === 3 && (
            <>
                <DialogHeader>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                    </div>
                    <DialogTitle className="text-center pt-4">¡Aporte Registrado!</DialogTitle>
                </DialogHeader>
                <p className="text-center text-muted-foreground">{randomMessage}</p>
                <DialogFooter className="sm:justify-center">
                    <Button onClick={resetAndClose}>Entendido</Button>
                </DialogFooter>
            </>
        )}
      </DialogContent>
    </Dialog>
  );
}

    