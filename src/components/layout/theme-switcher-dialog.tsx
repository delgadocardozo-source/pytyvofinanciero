

'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Settings, Moon, Sun, Trash2, DollarSign, KeyRound, Loader2, User, Save, Camera, HelpCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '../ui/separator';
import { useData } from '@/contexts/data-context';
import { useAuth } from '@/contexts/auth-context';
import { Input } from '../ui/input';
import { ScrollArea } from '../ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';


function ProfileManager() {
    const { user, updateUserProfile } = useAuth();
    const [displayName, setDisplayName] = useState(user?.displayName || '');
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(user?.photoURL || null);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setPhotoFile(file);
            setPhotoPreview(URL.createObjectURL(file));
        }
    };

    const handleSaveProfile = async () => {
        setIsSaving(true);
        const result = await updateUserProfile({
            displayName: displayName !== user?.displayName ? displayName : undefined,
            photoFile: photoFile
        });
        
        if (result.success) {
            toast({
                title: '✅ Perfil Actualizado',
                description: 'Tus cambios han sido guardados con éxito.',
            });
        } else {
            toast({
                title: '❌ Error',
                description: 'No se pudo actualizar tu perfil. Inténtalo de nuevo.',
                variant: 'destructive',
            });
        }
        setIsSaving(false);
        setPhotoFile(null); // Reset file input after saving
    };

    const userInitials = user?.displayName?.split(' ').map(n => n[0]).join('') || '?';

    return (
        <div className="space-y-4 rounded-lg border p-4">
             <div className="flex items-center gap-4">
                <div className="relative">
                    <Avatar className="h-20 w-20">
                        <AvatarImage src={photoPreview || undefined} alt={displayName} />
                        <AvatarFallback>{userInitials}</AvatarFallback>
                    </Avatar>
                     <Button asChild size="icon" className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full">
                        <label htmlFor="photo-upload">
                            <Camera />
                            <input id="photo-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange}/>
                        </label>
                    </Button>
                </div>
                <div className="w-full space-y-1">
                    <Label htmlFor="displayName">Nombre</Label>
                    <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </div>
            </div>
            <Button onClick={handleSaveProfile} disabled={isSaving} className="w-full">
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                Guardar Perfil
            </Button>
        </div>
    )
}


export default function ThemeSwitcherDialog() {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const { 
    multiCurrencyEnabled, setMultiCurrencyEnabled, 
    exchangeRate, setExchangeRate,
    resetTour, handleSavePlan
  } = useData();
  const { sendPasswordReset } = useAuth();
  const { toast } = useToast();
  const [isSendingReset, setIsSendingReset] = useState(false);

  const isDarkMode = theme === 'dark';

  const handleThemeChange = (checked: boolean) => {
    setTheme(checked ? 'dark' : 'light');
  };
  
  const handleSettingsSave = async () => {
    try {
      await handleSavePlan();
      toast({
        title: '✅ Configuración Guardada',
        description: 'Tus preferencias de moneda se han guardado.',
      });
    } catch (e) {
      toast({
        title: '❌ Error',
        description: 'No se pudo guardar la configuración.',
        variant: 'destructive',
      });
    }
  }


  const handleResetData = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
      toast({
        title: '✅ Datos Reiniciados',
        description: 'La aplicación se ha limpiado. Por favor, refresca la página.',
      });
      setTimeout(() => {
          window.location.reload();
      }, 1000);
    }
  }
  
  const handleResetTour = () => {
    resetTour();
    setIsOpen(false);
    toast({
        title: '🚀 Tour Reiniciado',
        description: 'El tour guiado comenzará en breve. ¡Refresca la página si no aparece!',
    });
  }

  const handlePasswordReset = async () => {
      setIsSendingReset(true);
      const { success, error } = await sendPasswordReset();
      if (success) {
          toast({
              title: '📧 Correo Enviado',
              description: 'Hemos enviado un enlace a tu correo para que puedas cambiar tu contraseña.',
          });
          setIsOpen(false);
      } else {
          toast({
              title: '❌ Error',
              description: 'No se pudo enviar el correo de restablecimiento. Inténtalo de nuevo más tarde.',
              variant: 'destructive',
          });
      }
      setIsSendingReset(false);
  };


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Configuración</span>
        </DropdownMenuItem>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Configuración</DialogTitle>
          <DialogDescription>
            Personaliza la apariencia, gestiona tu perfil y los datos de la aplicación.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-6">
            <div className="py-4 space-y-6">
                
                {/* Profile Settings */}
                <div>
                    <h3 className="text-base font-semibold mb-2">Perfil de Usuario</h3>
                    <ProfileManager />
                </div>

                <Separator />

                {/* Theme Settings */}
                <div>
                    <h3 className="text-base font-semibold mb-2">Apariencia</h3>
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <Label htmlFor="dark-mode" className="flex flex-col space-y-1">
                        <span>Modo Oscuro</span>
                        <span className="font-normal leading-snug text-muted-foreground">
                            Ideal para trabajar con poca luz.
                        </span>
                        </Label>
                        <div className='flex items-center gap-2'>
                            <Sun className={`h-5 w-5 transition-colors ${!isDarkMode ? 'text-primary' : 'text-muted-foreground'}`}/>
                            <Switch
                                id="dark-mode"
                                checked={isDarkMode}
                                onCheckedChange={handleThemeChange}
                            />
                            <Moon className={`h-5 w-5 transition-colors ${isDarkMode ? 'text-primary' : 'text-muted-foreground'}`}/>
                        </div>
                    </div>
                </div>

                <Separator />
                
                {/* Currency Management */}
                <div>
                    <h3 className="text-base font-semibold mb-2">Gestión de Moneda</h3>
                    <div className="rounded-lg border p-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="multi-currency" className="flex flex-col space-y-1">
                                <span>Modo Dólar (USD)</span>
                                <span className="font-normal leading-snug text-muted-foreground">
                                    Permite registrar cuentas y deudas en dólares.
                                </span>
                            </Label>
                            <Switch
                                id="multi-currency"
                                checked={multiCurrencyEnabled}
                                onCheckedChange={setMultiCurrencyEnabled}
                            />
                        </div>
                        {multiCurrencyEnabled && (
                            <div className="space-y-2 pt-2 border-t mt-4">
                                <Label htmlFor="exchange-rate">Tipo de Cambio de Referencia (₲ por US$)</Label>
                                <div className="relative">
                                    <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                        id="exchange-rate"
                                        type="number"
                                        value={exchangeRate}
                                        onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                                        className="pl-8"
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Se usará para convertir tus gastos en USD a ₲ en los presupuestos y reportes.
                                </p>
                            </div>
                        )}
                        <Button onClick={handleSettingsSave} className="w-full">
                            <Save className="mr-2 h-4 w-4" />
                            Guardar Configuración de Moneda
                        </Button>
                    </div>
                </div>

                <Separator />

                {/* Security Settings */}
                <div>
                    <h3 className="text-base font-semibold mb-2">Seguridad</h3>
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <Label htmlFor="change-password" className="flex flex-col space-y-1">
                            <span>Cambiar Contraseña</span>
                            <span className="font-normal leading-snug text-muted-foreground">
                                Se enviará un enlace a tu correo electrónico.
                            </span>
                        </Label>
                        <Button variant="secondary" onClick={handlePasswordReset} disabled={isSendingReset}>
                            {isSendingReset ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <KeyRound className="mr-2 h-4 w-4"/>}
                            Enviar enlace
                        </Button>
                    </div>
                </div>
                
                <Separator />

                {/* Help and Support */}
                <div>
                    <h3 className="text-base font-semibold mb-2">Ayuda y Soporte</h3>
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <Label htmlFor="reset-tour" className="flex flex-col space-y-1">
                            <span>Tour Guiado</span>
                            <span className="font-normal leading-snug text-muted-foreground">
                                ¿Necesitas un recordatorio? Vuelve a iniciar el tour.
                            </span>
                        </Label>
                        <Button variant="secondary" onClick={handleResetTour}>
                           <HelpCircle className="mr-2 h-4 w-4"/>
                            Reiniciar Tour
                        </Button>
                    </div>
                </div>

                <Separator />

                {/* Data Management Settings */}
                <div>
                    <h3 className="text-base font-semibold mb-2 text-destructive">Gestión de Datos</h3>
                    <div className="flex items-center justify-between rounded-lg border border-destructive/50 p-4">
                        <Label htmlFor="dark-mode" className="flex flex-col space-y-1">
                            <span>Reiniciar Datos</span>
                            <span className="font-normal leading-snug text-muted-foreground">
                            Esta acción borrará permanentemente todas tus cuentas, transacciones y presupuestos.
                            </span>
                        </Label>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive">
                                    <Trash2 className="mr-2 h-4 w-4"/>
                                    Reiniciar
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Se borrarán permanentemente todos tus datos de la aplicación, incluyendo cuentas, transacciones y presupuestos guardados.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={handleResetData}>Sí, reiniciar datos</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>

            </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
