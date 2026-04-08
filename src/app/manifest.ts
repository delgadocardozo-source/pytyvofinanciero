import type { MetadataRoute } from 'next';

const LOGO =
  'https://firebasestorage.googleapis.com/v0/b/pytyv-financiero.firebasestorage.app/o/Adobe%20Express%20-%20file%20(1).png?alt=media&token=e11cc4ef-8dfb-4040-937d-88db5d72adbb';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pytyvõ Financiero',
    short_name: 'Pytyvo',
    description:
      'Presupuesto, deudas, metas y salud financiera en tu bolsillo.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#09090b',
    orientation: 'portrait-primary',
    icons: [
      {
        src: LOGO,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
