
'use client';

import AccountManager from '@/components/accounts/account-manager';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function AccountsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gestión de Cuentas</CardTitle>
        <CardDescription>
          Administra tus billeteras, cuentas bancarias y tarjetas de crédito.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AccountManager />
      </CardContent>
    </Card>
  );
}
