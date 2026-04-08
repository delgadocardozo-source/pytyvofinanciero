
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/auth-context';
import Image from 'next/image';
import { Loader2, Target, PiggyBank, Flame, Bot } from 'lucide-react';
import { AuthForm } from '@/components/auth/auth-form';

const GoogleIcon = () => (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C42.022,35.244,44,30.036,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
    </svg>
);

const FeatureCard = ({ icon, title, children }: { icon: React.ReactNode, title: string, children: React.ReactNode }) => (
    <div className="flex flex-col items-center p-6 text-center bg-background rounded-lg shadow-sm border">
        <div className="p-3 mb-4 rounded-full bg-primary/10 text-primary">
            {icon}
        </div>
        <h3 className="text-lg font-bold font-heading mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground">{children}</p>
    </div>
);

export default function LandingPage() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
        // Redirect verified users to the dashboard.
        // Unverified users will be handled by the dashboard layout.
        router.push('/dashboard');
    }
  }, [user, loading, router]);


  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
           <Image
                src="https://firebasestorage.googleapis.com/v0/b/pytyv-financiero.firebasestorage.app/o/Adobe%20Express%20-%20file%20(1).png?alt=media&token=e11cc4ef-8dfb-4040-937d-88db5d72adbb"
                width={200}
                height={53}
                alt="Pytyvõ Financiero Logo"
                data-ai-hint="logo"
                className="w-40 sm:w-48"
            />
          </div>
          {user && (
              <Button variant="ghost" onClick={() => router.push('/dashboard')}>Ir al Dashboard</Button>
          )}
      </header>

      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
        {/* Hero Section */}
        <section id="hero" className="w-full py-12 md:py-16">
          <div className="grid gap-12 md:grid-cols-2 md:gap-16 items-center">
             {/* Columna de Texto y Formulario */}
            <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-6">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl lg:text-6xl/none font-heading bg-clip-text text-transparent bg-gradient-to-r from-primary to-green-400">
                  Toma el control de tus finanzas.
                </h1>
                <p className="max-w-[600px] text-muted-foreground md:text-xl">
                  Pytyvõ Financiero es tu asistente personal para presupuestar, ahorrar y liberarte de deudas, todo con la ayuda de la inteligencia artificial.
                </p>
                <div className="w-full max-w-sm">
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                         <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    </div>
                ) : !user ? (
                    <Tabs defaultValue="signup" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
                            <TabsTrigger value="signup">Crear Cuenta</TabsTrigger>
                        </TabsList>
                        <TabsContent value="login">
                            <Card className="border-none shadow-none bg-transparent">
                                <CardHeader>
                                    <CardTitle className="text-2xl font-heading">¡Bienvenido de vuelta!</CardTitle>
                                    <CardDescription>Accede a tu panel financiero.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <AuthForm type="login" />
                                    <div className="relative">
                                        <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                                        <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">O continúa con</span></div>
                                    </div>
                                    <Button onClick={signInWithGoogle} className="w-full" variant="outline"><GoogleIcon />Google</Button>
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="signup">
                            <Card className="border-none shadow-none bg-transparent">
                                <CardHeader>
                                    <CardTitle className="text-2xl font-heading">Crea tu cuenta</CardTitle>
                                    <CardDescription>Empieza a tomar el control hoy.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <AuthForm type="signup" />
                                    <div className="relative">
                                        <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                                        <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">O regístrate con</span></div>
                                    </div>
                                    <Button onClick={signInWithGoogle} className="w-full" variant="outline"><GoogleIcon />Google</Button>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                ) : (
                   <Button onClick={() => router.push('/dashboard')} size="lg">Ir a mi Dashboard</Button>
                )}
              </div>
            </div>

            {/* Columna de Ilustración */}
            <div className="flex items-center justify-center">
                 <Image 
                    src="https://firebasestorage.googleapis.com/v0/b/pytyv-financiero.firebasestorage.app/o/Gemini_Generated_Image_3wcovj3wcovj3wco%20(1).png?alt=media&token=1d9770ec-3829-4c46-b840-2d5b31e71192"
                    width={500}
                    height={500}
                    alt="Cohete despegando que representa el crecimiento financiero"
                    data-ai-hint="cohete finanzas"
                    className="w-full h-auto max-w-sm md:max-w-md mx-auto"
                    priority
                 />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-16 md:py-24">
            <div className="container px-4 md:px-6">
                <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12">
                    <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary font-medium">Características Principales</div>
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-heading">Todo lo que necesitas para tu salud financiera</h2>
                    <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                        Herramientas inteligentes diseñadas para el contexto financiero actual, que te ayudan a entender tu dinero y hacerlo crecer.
                    </p>
                </div>
                <div className="mx-auto grid items-start gap-8 sm:max-w-4xl sm:grid-cols-2 md:gap-12 lg:max-w-5xl lg:grid-cols-4">
                    <FeatureCard icon={<Target className="h-8 w-8" />} title="Presupuestos con IA">
                        Define tu ingreso y deja que nuestra IA genere un presupuesto realista basado en la regla 55/30/10/5, adaptado a tus deudas.
                    </FeatureCard>
                    <FeatureCard icon={<PiggyBank className="h-8 w-8" />} title="Metas de Ahorro">
                        Crea metas, visualiza tu progreso y mantén la motivación para alcanzar tus sueños, desde un viaje hasta tu fondo de emergencia.
                    </FeatureCard>
                    <FeatureCard icon={<Flame className="h-8 w-8" />} title="Estratega de Deudas">
                        Analiza tus deudas y simula estrategias como "Bola de Nieve" o "Avalancha" para descubrir el camino más rápido para liberarte de ellas.
                    </FeatureCard>
                    <FeatureCard icon={<Bot className="h-8 w-8" />} title="Asistente Financiero">
                        Chatea con una IA experta que responde tus preguntas, analiza tus gastos hormiga y te da consejos personalizados.
                    </FeatureCard>
                </div>
            </div>
        </section>

      </main>
      <footer className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-muted-foreground border-t">
        <p>&copy; {new Date().getFullYear()} Pytyvõ Financiero. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
