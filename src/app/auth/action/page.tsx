
'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { applyActionCode, checkActionCode, confirmPasswordReset, verifyPasswordResetCode, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Loader2, MailCheck, AlertCircle, KeyRound } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function PasswordResetForm({ oobCode, onResetSuccess }: { oobCode: string, onResetSuccess: () => void }) {
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { toast } = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            await confirmPasswordReset(auth, oobCode, newPassword);
            toast({
                title: '✅ Contraseña Cambiada',
                description: 'Tu contraseña ha sido actualizada. Ya puedes iniciar sesión.',
            });
            onResetSuccess();
        } catch (error: any) {
            setError('El enlace ha expirado o no es válido. Por favor, solicita uno nuevo.');
            toast({
                title: '❌ Error',
                description: 'El enlace ha expirado o no es válido. Por favor, solicita uno nuevo.',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col items-center justify-center text-center">
                <KeyRound className="h-12 w-12 text-primary mb-4" />
                <p className="font-semibold text-lg">Restablecer Contraseña</p>
                <p className="text-muted-foreground max-w-sm mb-6">Ingresa tu nueva contraseña. Asegúrate de que sea segura.</p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">Nueva Contraseña</Label>
                <Input
                    id="password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                />
            </div>
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Nueva Contraseña
            </Button>
        </form>
    );
}

function ActionHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'resetPassword'>('loading');
  const [message, setMessage] = useState('');
  const [oobCode, setOobCode] = useState<string | null>(null);
  
  useEffect(() => {
    const mode = searchParams.get('mode');
    const actionCode = searchParams.get('oobCode');

    if (!mode || !actionCode) {
      setMessage('Parámetros inválidos o faltantes en la URL.');
      setStatus('error');
      return;
    }
    
    setOobCode(actionCode);

    const handleAction = async () => {
      try {
        switch (mode) {
          case 'verifyEmail':
            await applyActionCode(auth, actionCode);
            setMessage('¡Tu correo ha sido verificado con éxito! Serás redirigido al dashboard en unos segundos.');
            setStatus('success');
            toast({
                title: '✅ ¡Cuenta Verificada!',
                description: 'Gracias por confirmar tu correo electrónico.',
            });
            setTimeout(() => router.push('/dashboard'), 3000);
            break;
          
          case 'resetPassword':
            // Verify the code first to make sure it's valid before showing the form
            await verifyPasswordResetCode(auth, actionCode);
            setStatus('resetPassword');
            break;

          default:
            setMessage(`Modo de acción '${mode}' no soportado.`);
            setStatus('error');
        }
      } catch (error: any) {
        let friendlyError = 'El enlace ha expirado o ya ha sido utilizado. Por favor, solicita uno nuevo.';
        if (error.code === 'auth/invalid-action-code') {
             friendlyError = 'El enlace no es válido o ha expirado. Por favor, intenta de nuevo desde la aplicación.';
        }
        setMessage(friendlyError);
        setStatus('error');
        toast({
            title: '❌ Error de Acción',
            description: friendlyError,
            variant: 'destructive'
        });
      }
    };

    handleAction();
  }, [searchParams, router, toast]);

  const handleResetSuccess = () => {
    setMessage('Contraseña actualizada con éxito. Serás redirigido a la página de inicio de sesión.');
    setStatus('success');
    setTimeout(() => router.push('/'), 3000);
  };


  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Procesando tu solicitud...</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center text-center">
        <MailCheck className="h-12 w-12 text-green-500 mb-4" />
        <p className="font-semibold text-lg">¡Operación Exitosa!</p>
        <p className="text-muted-foreground">{message}</p>
      </div>
    );
  }

  if (status === 'error') {
     return (
      <div className="flex flex-col items-center justify-center text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <p className="font-semibold text-lg text-destructive">Ocurrió un Error</p>
        <p className="text-muted-foreground max-w-sm">{message}</p>
        <Button onClick={() => router.push('/')} className="mt-6">Volver al Inicio</Button>
      </div>
    );
  }

  if (status === 'resetPassword' && oobCode) {
      return <PasswordResetForm oobCode={oobCode} onResetSuccess={handleResetSuccess} />;
  }
  
  return null;
}


export default function ActionPage() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-lg">
                <CardHeader>
                    <CardTitle className="text-center">Centro de Acciones</CardTitle>
                    <CardDescription className="text-center">Procesando acción de correo electrónico...</CardDescription>
                </CardHeader>
                <CardContent>
                    <Suspense fallback={<Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />}>
                        <ActionHandler />
                    </Suspense>
                </CardContent>
            </Card>
        </div>
    )
}
