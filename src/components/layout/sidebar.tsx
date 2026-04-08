
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Wallet,
  Target,
  PiggyBank,
  BarChartHorizontal,
  Flame,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import Image from 'next/image';

const navItems = [
  { id: 'tour-step-dashboard', href: '/dashboard', label: 'Dashboard', icon: Home },
  { id: 'tour-step-accounts', href: '/dashboard/accounts', label: 'Cuentas', icon: Wallet },
  { id: 'tour-step-planning', href: '/dashboard/budgets', label: 'Planificación', icon: Target },
  { id: 'tour-step-savings', href: '/dashboard/savings', label: 'Metas de Ahorro', icon: PiggyBank },
  { id: 'tour-step-reports', href: '/dashboard/reports', label: 'Reportes', icon: BarChartHorizontal },
  { id: 'tour-step-debt-strategist', href: '/dashboard/debt-strategist', label: 'Estratega de Deudas', icon: Flame },
];

export default function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
      <nav className="flex flex-col items-center gap-4 px-2 sm:py-5">
        <Link
          href="/dashboard"
          className="group flex h-16 w-16 shrink-0 items-center justify-center gap-2 text-lg font-semibold md:h-16 md:w-16 md:text-base"
        >
          <Image
            src="https://firebasestorage.googleapis.com/v0/b/pytyv-financiero.firebasestorage.app/o/Adobe%20Express%20-%20file%20(1).png?alt=media&token=e11cc4ef-8dfb-4040-937d-88db5d72adbb"
            alt="Pytyvõ Financiero Isotipo"
            className="h-full w-full transition-all group-hover:scale-110"
            width={64}
            height={64}
            data-ai-hint="isotype logo color"
          />
          <span className="sr-only">Pytyvõ Financiero</span>
        </Link>
        <TooltipProvider>
          {navItems.map((item) => (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>
                <Link
                  id={item.id}
                  href={item.href}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8',
                    {
                      'bg-accent text-accent-foreground': pathname === item.href,
                    }
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="sr-only">{item.label}</span>
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
      </nav>
    </aside>
  );
}
