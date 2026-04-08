
'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Home,
  Wallet,
  Target,
  PiggyBank,
  PanelLeft,
  BarChartHorizontal,
  History,
  HomeIcon,
  User,
  Flame,
  LogOut,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import ThemeSwitcherDialog from './theme-switcher-dialog';
import { useAuth } from '@/contexts/auth-context';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';


const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/dashboard/accounts', label: 'Cuentas', icon: Wallet },
    { href: '/dashboard/budgets', label: 'Planificación', icon: Target },
    { href: '/dashboard/savings', label: 'Metas de Ahorro', icon: PiggyBank },
    { href: '/dashboard/reports', label: 'Reportes', icon: BarChartHorizontal },
];

export default function Header() {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { user, signOut } = useAuth();
  
  const userInitials = user?.displayName?.split(' ').map(n => n[0]).join('') || '?';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <Button size="icon" variant="outline" className="sm:hidden h-10 w-10">
            <PanelLeft className="h-5 w-5" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="sm:max-w-xs">
           <SheetHeader>
             <SheetTitle className="sr-only">Navegación Principal</SheetTitle>
             <SheetDescription className="sr-only">Menú principal de la aplicación para navegar entre las diferentes secciones.</SheetDescription>
          </SheetHeader>
          <nav className="grid gap-6 text-lg font-medium">
            <Link
              href="/dashboard"
              onClick={() => setIsSheetOpen(false)}
              className="group flex h-16 shrink-0 items-center justify-center gap-2 text-lg font-semibold md:text-base"
            >
              <Image
                src="https://firebasestorage.googleapis.com/v0/b/pytyv-financiero.firebasestorage.app/o/Adobe%20Express%20-%20file%20(1).png?alt=media&token=e11cc4ef-8dfb-4040-937d-88db5d72adbb"
                width={48}
                height={48}
                alt="Pytyvõ Financiero Isotipo"
                data-ai-hint="isotype logo color"
                className="h-12 w-12 transition-all group-hover:scale-110"
              />
              <span className="sr-only">Pytyvõ Financiero</span>
            </Link>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsSheetOpen(false)}
                className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            ))}
             <Link
                href="/dashboard/debt-strategist"
                onClick={() => setIsSheetOpen(false)}
                className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground"
              >
                <Flame className="h-5 w-5" />
                Estratega de Deudas
              </Link>
          </nav>
        </SheetContent>
      </Sheet>
      <div className="relative ml-auto flex-1 md:grow-0">
         {/* This empty div will push the user menu to the far right */}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            id="tour-step-user-menu"
            variant="outline"
            className="overflow-hidden rounded-full w-10 h-10 p-0"
          >
            <Avatar className="h-full w-full">
                <AvatarImage src={user?.photoURL || ''} alt={user?.displayName || 'Usuario'} />
                <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{user?.displayName || 'Mi Cuenta'}</DropdownMenuLabel>
          <DropdownMenuSeparator />
           <DropdownMenuItem asChild>
              <Link href="/">
                <HomeIcon className="mr-2 h-4 w-4" />
                <span>Página Principal</span>
              </Link>
            </DropdownMenuItem>
           <DropdownMenuItem asChild>
              <Link href="/dashboard/expenses">
                <History className="mr-2 h-4 w-4" />
                <span>Historial de Transacciones</span>
              </Link>
            </DropdownMenuItem>
             <DropdownMenuItem asChild>
                <Link href="/dashboard/debt-strategist">
                    <Flame className="mr-2 h-4 w-4" />
                    <span>Estratega de Deudas</span>
                </Link>
            </DropdownMenuItem>
          <ThemeSwitcherDialog />
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Cerrar Sesión</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
