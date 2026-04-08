
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

// Simplified message type for this component
type Message = {
  type: 'error' | 'success';
  content: string;
};


const loginSchema = z.object({
  email: z.string().email('Por favor, ingresa un correo electrónico válido.'),
  password: z.string().min(1, 'La contraseña es requerida.'),
});

const signupSchema = z.object({
  displayName: z.string().min(2, 'Tu nombre debe tener al menos 2 caracteres.').max(50, 'El nombre no puede tener más de 50 caracteres.'),
  email: z.string().email('Por favor, ingresa un correo electrónico válido.'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});


interface AuthFormProps {
  type: 'login' | 'signup';
}

export function AuthForm({ type }: AuthFormProps) {
  const { signInWithEmailPassword, signUpWithEmailPassword, sendPasswordReset } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const router = useRouter();

  const isLogin = type === 'login';
  const schema = isLogin ? loginSchema : signupSchema;

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
      ...(isLogin ? {} : { displayName: '' }),
    },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setIsLoading(true);
    setMessage(null);
    
    const processedValues = {
        ...values,
        email: values.email.trim(),
    };

    const result = isLogin 
        ? await signInWithEmailPassword(processedValues)
        : await signUpWithEmailPassword(processedValues as any); 

    if (result.success) {
        if (!isLogin) {
            router.push('/auth/verify-email');
        } else {
            router.push('/dashboard');
        }
    } else {
        let friendlyMessage = "Ocurrió un error inesperado. Por favor, intenta de nuevo más tarde.";
        if (result.error) {
            if (result.error.includes("auth/invalid-credential") || result.error.includes("auth/user-not-found")) {
                friendlyMessage = "Correo o contraseña incorrectos. Si no tienes una cuenta, por favor ve a la pestaña 'Crear Cuenta'.";
                setShowForgotPassword(true);
            } else if (result.error.includes("auth/email-already-in-use")) {
                friendlyMessage = "Este correo electrónico ya está registrado. Por favor, intenta iniciar sesión.";
            } else if (result.error.includes("auth/wrong-password")) {
                friendlyMessage = "La contraseña es incorrecta. Intenta de nuevo.";
                setShowForgotPassword(true);
            }
        }
        setMessage({ type: 'error', content: friendlyMessage });
        setIsLoading(false);
    }
  }

  const handlePasswordReset = async () => {
    const email = form.getValues("email");
    if (!email) {
      setMessage({ type: "error", content: "Por favor, ingresa tu correo electrónico para restablecer la contraseña." });
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const { success, error } = await sendPasswordReset(email.trim());
    if (success) {
      setMessage({ type: "success", content: "Se ha enviado un enlace a tu correo para restablecer tu contraseña." });
    } else {
      let friendlyError = "No se pudo enviar el correo de restablecimiento. Inténtalo de nuevo más tarde.";
      if (error === "auth/user-not-found" || error?.includes("auth/user-not-found")) {
        friendlyError = "No se encontró ningún usuario con ese correo electrónico.";
      } else if (error === "auth/invalid-email" || error?.includes("invalid-email")) {
        friendlyError = "El correo electrónico no es válido.";
      } else if (error === "auth/too-many-requests" || error?.includes("too-many-requests")) {
        friendlyError = "Demasiados intentos. Esperá unos minutos y probá de nuevo.";
      }
      setMessage({ type: "error", content: friendlyError });
    }
    setIsLoading(false);
  };


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {message && (
          <Alert variant={message.type === 'error' ? 'destructive' : 'default'} className={message.type === 'success' ? 'bg-green-100 dark:bg-green-900/20 border-green-500 text-green-700 dark:text-green-300 [&>svg]:text-green-600' : ''}>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{message.type === 'error' ? 'Error de Autenticación' : 'Correo Enviado'}</AlertTitle>
            <AlertDescription>{message.content}</AlertDescription>
          </Alert>
        )}
        
        {!isLogin && (
          <FormField
            control={form.control}
            name="displayName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input placeholder="Tu nombre" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo Electrónico</FormLabel>
              <FormControl>
                <Input placeholder="tu@correo.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Contraseña</FormLabel>
                {isLogin && showForgotPassword && (
                  <Button type="button" variant="link" className="p-0 h-auto text-xs" onClick={handlePasswordReset}>¿Olvidaste tu contraseña?</Button>
                )}
              </div>
              <FormControl>
                <Input type="password" placeholder="••••••••" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}
        </Button>
      </form>
    </Form>
  );
}
