
'use client';

import { useEffect, useContext, type ReactNode } from 'react';
import { ShepherdTour, ShepherdTourContext, type Tour } from 'react-shepherd';
import { useTheme } from 'next-themes';
import { useData } from '@/contexts/data-context';

const tourOptions: Tour.TourOptions = {
  defaultStepOptions: {
    cancelIcon: {
      enabled: true,
    },
    scrollTo: { behavior: 'smooth', block: 'center' },
    arrow: true,
  },
  useModalOverlay: true,
};

const steps: Tour.Step[] = [
    {
      id: 'intro',
      title: '¡Bienvenido a Pytyvõ Financiero!',
      text: 'Te guiaré rápidamente por las funciones clave para que saques el máximo provecho.',
      buttons: [
        {
          classes: 'shepherd-button-secondary',
          text: 'Salir',
          type: 'cancel'
        },
        {
          classes: 'shepherd-button-primary',
          text: 'Siguiente',
          type: 'next'
        }
      ]
    },
     {
      id: 'dashboard',
      title: 'Tu Panel Principal',
      text: 'Este es tu Dashboard, el centro de control donde verás un resumen de toda tu actividad financiera. ¡Empecemos!',
      attachTo: { element: '#tour-step-dashboard', on: 'right' },
      buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
    {
      id: 'accounts',
      title: 'Paso 1: Gestiona tus Cuentas',
      text: 'Aquí es donde puedes añadir y gestionar todas tus cuentas: billeteras, cuentas bancarias y tarjetas de crédito. ¡El primer paso para tener el control!',
      attachTo: { element: '#tour-step-accounts', on: 'right' },
      buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
    {
      id: 'planning',
      title: 'Paso 2: Planifica tu Mes',
      text: '¡Esta es la sección más importante! Aquí podrás crear tu presupuesto mensual.',
      attachTo: { element: '#tour-step-planning', on: 'right' },
       buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
     {
      id: 'savings',
      title: 'Paso 3: Crea tus Metas',
      text: 'Define tus metas de ahorro, como un viaje o tu fondo de emergencia. ¡Visualizar tus metas te mantendrá motivado!',
      attachTo: { element: '#tour-step-savings', on: 'right' },
       buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
    {
      id: 'debt-strategist',
      title: 'Paso 4: Estratega de Deudas',
      text: 'Si tienes deudas, esta herramienta te ayudará a crear un plan para pagarlas más rápido y ahorrar en intereses.',
      attachTo: { element: '#tour-step-debt-strategist', on: 'right' },
      buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
    {
      id: 'quick-add',
      title: 'Paso 5: Registro Rápido',
      text: 'Usa este botón para registrar rápidamente tus gastos, ingresos o pagos fijos del día a día.',
      attachTo: { element: '#tour-step-quick-add', on: 'top' },
      buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
    {
      id: 'user-menu',
      title: 'Paso 6: Tu Menú de Usuario',
      text: 'Desde aquí puedes acceder a tu historial completo, a la configuración de la app o cerrar sesión.',
      attachTo: { element: '#tour-step-user-menu', on: 'bottom' },
      buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Siguiente', type: 'next', classes: 'shepherd-button-primary' }
      ]
    },
    {
      id: 'reports',
      title: 'Paso 7: Analiza tus Reportes',
      text: 'Finalmente, en "Reportes" podrás visualizar gráficos de tus gastos y entender tus hábitos financieros. ¡Disfruta la experiencia!',
      attachTo: { element: '#tour-step-reports', on: 'right' },
      buttons: [
        { text: 'Atrás', type: 'back', classes: 'shepherd-button-secondary' },
        { text: 'Finalizar', type: 'complete', classes: 'shepherd-button-primary' }
      ]
    }
];

function TourRunner() {
    const tour = useContext(ShepherdTourContext);
    const { theme } = useTheme();
    const { tourCompleted, setTourCompleted, loadingData } = useData();

    useEffect(() => {
        if (!tour) return;
        
        const onTourEnd = () => {
          if (!tourCompleted) {
            setTourCompleted(true);
          }
        };

        tour.on('complete', onTourEnd);
        tour.on('cancel', onTourEnd);
        
        // Start tour logic
        if (!loadingData && !tourCompleted) {
            const timer = setTimeout(() => {
                if (tour && !tour.isActive()) {
                    tour.start();
                }
            }, 1000); // Wait 1 second for the UI to be ready
            return () => clearTimeout(timer);
        }

        return () => {
            tour.off('complete', onTourEnd);
            tour.off('cancel', onTourEnd);
        }
    }, [tour, tourCompleted, setTourCompleted, loadingData]);

     useEffect(() => {
        // This effect ensures the theme class is applied for Shepherd's CSS
        document.body.classList.remove('shepherd-dark', 'shepherd-light');
        document.body.classList.add(theme === 'dark' ? 'shepherd-dark' : 'shepherd-light');
    }, [theme]);


    return null;
}

export default function GuidedTour({ children }: { children: ReactNode }) {
  return (
    <ShepherdTour steps={steps} tourOptions={tourOptions}>
      <TourRunner />
      {children}
    </ShepherdTour>
  );
}
