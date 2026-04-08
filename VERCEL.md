# Pytyvo Financiero → GitHub + Vercel + dominio GoDaddy

No recreás la app: este mismo repo es la app. Vercel compila Next.js y sirve las **Server Actions** (IA). Firebase sigue siendo **Auth + Firestore + Storage** (Spark suele alcanzar para uso personal si no te pasás de cuotas).

## 1. Subir el código a GitHub

1. Creá un repo **privado** en https://github.com/new  
2. En la carpeta `pytyvo_full` (sin `node_modules` en el commit; ya está en `.gitignore`):

```bash
git init
git add .
git commit -m "Pytyvo Financiero - Next + Firebase"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
```

**No subas** `.env` con secretos. En Vercel cargás la variable (paso 3).

## 2. Proyecto en Vercel

1. https://vercel.com → Sign up con GitHub  
2. **Add New Project** → Importá el repo  
3. Framework: **Next.js** (detecta solo)  
4. Root: `./` (raíz del repo)  
5. **Environment Variables** (Production + Preview si querés):

| Name            | Value                          |
|-----------------|--------------------------------|
| `GEMINI_API_KEY`| tu clave de Google AI (Genkit) |

Las claves de Firebase en `src/lib/firebase.ts` son **públicas** por diseño del SDK web; no hace falta duplicarlas en Vercel salvo que quieras usar variables de entorno.

6. **Deploy**

Si el build falla, en local: `npm install` y `npm run build` y corregí errores (ideal: después apagar `ignoreBuildErrors` en `next.config.ts`).

## 3. Firebase Auth: dominios autorizados

En [Firebase Console](https://console.firebase.google.com) → **Authentication** → **Settings** → **Authorized domains**:

- Agregá `tu-proyecto.vercel.app`  
- Cuando tengas dominio propio: `tudominio.com` y `www.tudominio.com`

Sin esto, login con Google/email puede fallar en producción.

## 4. Dominio en GoDaddy apuntando a Vercel

1. En Vercel → tu proyecto → **Settings** → **Domains** → agregá `pytyvo.app` (o el que tengas)  
2. Vercel te muestra **un registro** (CNAME para `www` o instrucciones para apex).  
3. En GoDaddy → DNS: **borrá o ajustá** registros que choquen (por ejemplo un `A` viejo a otra IP si Vercel pide CNAME/A específicos).  
4. Esperá propagación (minutos a horas).

**Ojo:** si antes apuntabas el apex a una IP de Firebase App Hosting, al pasar a Vercel tenés que **reemplazar** por lo que indique Vercel (no mezclar dos hostings).

## 5. Uso ~3 meses “sin interrupciones” (expectativa realista)

| Pieza        | Notas |
|--------------|--------|
| **Vercel**   | Plan hobby: suficiente para app personal; cold start en funciones serverless puede haber 1–2 s la primera vez tras inactividad, no es “caída”. |
| **Firebase Spark** | Vigilá cuotas (Firestore reads/writes, Auth). Uso moderado personal suele estar bien. |
| **Dominio**  | Lo pagás en GoDaddy; Vercel no cobra el dominio, solo el DNS correcto. |

Si en algún momento superás cuotas de Spark, Firebase te avisa; ahí evaluás Blaze con tope de gasto en Google Cloud.

## 6. Alternativa sin dominio (solo probar)

- Después del deploy usás `https://TU-PROYECTO.vercel.app` estable mientras no borres el proyecto.  
- Podés probar 3 meses solo con esa URL; el dominio es opcional.

## Resumen

| Qué              | Dónde        |
|------------------|-------------|
| Código Next.js   | GitHub + Vercel |
| Datos / login    | Firebase (mismo proyecto `pytyv-financiero`) |
| Dominio bonito   | GoDaddy DNS → Vercel |

No necesitás **Blaze** solo por usar Vercel; Blaze entra si usás productos de Google que lo exijan (p. ej. App Hosting en Firebase o ciertas funciones). Esta ruta evita App Hosting y usa Firebase como backend BaaS.
