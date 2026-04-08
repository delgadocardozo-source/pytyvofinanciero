
'use client';

import { useEffect, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MailCheck, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { auth } from '@/lib/firebase';

export default function VerifyEmailPage() {
  const { user, loading, signOut, resendVerificationEmail } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isResending, setIsResending] = useState(false);

  // This effect handles redirection if the user state changes.
  useEffect(() => {
    if (loading) return; // Wait for auth state to be confirmed

    if (!user) {
      // If for some reason the user logs out on this page, send them home.
      router.push('/');
    } else if (user.emailVerified) {
      // If the user is verified, send them to the dashboard.
      router.push('/dashboard');
    }
  }, [user, loading, router]);


  // This effect periodically reloads the user object to check for verification status.
  useEffect(() => {
    const interval = setInterval(async () => {
      if (auth.currentUser) {
        await auth.currentUser.reload();
        // The onAuthStateChanged listener in AuthContext will handle the state update
        // and trigger the redirection effect above.
      }
    }, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);


  const handleResendEmail = async () => {
    setIsResending(true);
    const { success, error } = await resendVerificationEmail();
    if (success) {
      toast({
        title: '✅ Correo Reenviado',
        description: 'Hemos enviado un nuevo enlace de verificación a tu correo electrónico.',
      });
    } else {
      let friendlyError = 'Ocurrió un error. Inténtalo de nuevo más tarde.';
      if (error?.includes('auth/too-many-requests')) {
        friendlyError = 'Has solicitado demasiados correos. Por favor, espera unos minutos antes de volver a intentarlo.';
      }
      toast({
        title: '❌ Error',
        description: friendlyError,
        variant: 'destructive',
      });
    }
    setIsResending(false);
  };

  // While loading auth state, or if the user object is not yet available, show a loader.
  if (loading || !user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-muted/40">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // This state should ideally not be reached due to the redirection effect, but it's a good fallback.
  if (user.emailVerified) {
     return (
      <div className="flex min-h-screen w-full items-center justify-center bg-muted/40">
        <p>Verificado. Redirigiendo...</p>
        <Loader2 className="ml-4 h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="flex items-center gap-2 mb-8">
           <Image
                src="https://firebasestorage.googleapis.com/v0/b/pytyv-financiero.firebasestorage.app/o/Adobe%20Express%20-%20file%20(1).png?alt=media&token=e11cc4ef-8dfb-4040-937d-88db5d72adbb"
                width={200}
                height={53}
                alt="Pytyvõ Financiero Logo"
                data-ai-hint="logo"
                className="w-48 sm:w-56"
            />
        </div>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
           <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
                <MailCheck className="h-8 w-8" />
            </div>
          <CardTitle className="text-2xl font-heading">¡Un último paso!</CardTitle>
          <CardDescription>
            Hemos enviado un enlace de verificación a tu correo electrónico: <br/>
            <strong className="text-foreground">{user.email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-muted-foreground text-sm">
            Por favor, haz clic en el enlace de ese correo para activar tu cuenta. Si no lo encuentras, revisa tu carpeta de spam o correo no deseado.
          </p>
          <div className="flex w-full flex-col sm:flex-row gap-2">
            <Button onClick={handleResendEmail} className="w-full" disabled={isResending}>
              {isResending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Reenviar correo
            </Button>
             <Button onClick={signOut} variant="outline" className="w-full">
              Cerrar Sesión
            </Button>
          </div>
        </CardContent>
      </Card>
      <footer className="mt-8 text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Pytyvõ Financiero. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
