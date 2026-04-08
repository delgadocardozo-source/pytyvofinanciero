
'use client';

import { useState, useEffect } from 'react';

export default function DashboardHeader() {
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const getGreeting = () => {
      const hour = new Date().getHours();
      if (hour < 12) return 'Buenos días';
      if (hour < 18) return 'Buenas tardes';
      return 'Buenas noches';
    };
    setGreeting(getGreeting());
  }, []);

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight">{greeting}</h1>
      <p className="text-muted-foreground">Aquí tienes un resumen de tu universo financiero.</p>
    </div>
  );
}
