
'use server';

/**
 * @fileOverview Un flujo para generar automáticamente categorías de presupuesto basadas en los ingresos del usuario, siguiendo la regla 55/30/10/5.
 *
 * - generateBudgetCategories - Una función que genera categorías de presupuesto con montos sugeridos.
 * - GenerateBudgetCategoriesInput - El tipo de entrada para la función generateBudgetCategories.
 * - GenerateBudgetCategoriesOutput - El tipo de retorno para la función generateBudgetCategories.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateBudgetCategoriesInputSchema = z.object({
  monthlyIncome: z
    .number()
    .describe('El ingreso mensual fijo del usuario.'),
  debts: z.array(z.object({
    name: z.string(),
    monthlyPayment: z.number(),
  })).optional().describe('Una lista de las deudas mensuales del usuario. [IMPORTANTE: En la nueva lógica, este campo se ignora en el prompt, pero se mantiene en el esquema por compatibilidad. Los cálculos se hacen fuera de la IA].'),
});
export type GenerateBudgetCategoriesInput = z.infer<
  typeof GenerateBudgetCategoriesInputSchema
>;

const BudgetCategorySchema = z.object({
  category: z.string().describe('El nombre de la categoría de presupuesto.'),
  amount: z.number().describe('El monto sugerido para esta categoría. [IMPORTANTE: La nueva lógica requiere que este monto sea 0 para todas las categorías, excepto las flexibles como Ocio, Ahorro o Educación]'),
  icon: z.string().optional().describe('Un nombre de ícono de lucide-react (ej. "Home", "Car", "Heart").')
});

const GenerateBudgetCategoriesOutputSchema = z.object({
  categories: z.array(BudgetCategorySchema).describe('Un arreglo de categorías de presupuesto y sus montos sugeridos.')
});
export type GenerateBudgetCategoriesOutput = z.infer<
  typeof GenerateBudgetCategoriesOutputSchema
>;

export async function generateBudgetCategories(
  input: GenerateBudgetCategoriesInput
): Promise<GenerateBudgetCategoriesOutput> {
  return generateBudgetCategoriesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateBudgetCategoriesPrompt',
  input: {schema: GenerateBudgetCategoriesInputSchema},
  output: {schema: GenerateBudgetCategoriesOutputSchema},
  prompt: `Eres un coach financiero positivo y experto en finanzas personales. Tu misión es crear la ESTRUCTURA de un presupuesto para el usuario. NO te preocupes por los montos fijos, solo por las categorías flexibles.

**La Regla 55/30/10/5 (Solo como Guía para Categorías Flexibles):**
1.  **55% para Gastos Esenciales:** Vivienda, Alimentación, Transporte, Servicios Públicos, Salud.
2.  **30% para Ahorro e Inversión:** Clave para el futuro.
3.  **10% para Ocio y Estilo de Vida:** Gastos para disfrutar.
4.  **5% para Educación:** Inversión en crecimiento.

**Tu Nueva Tarea (MUY IMPORTANTE):**
Tu única tarea es generar una lista de categorías de presupuesto. Los montos de los gastos esenciales (Vivienda, etc.) y las deudas se calcularán automáticamente FUERA de esta IA.
1.  **Genera las Categorías Esenciales:** Crea las categorías principales como "Vivienda", "Alimentación", "Transporte", "Servicios Públicos", "Salud". **Asigna a TODAS estas categorías un monto de 0.**
2.  **Calcula y Asigna Montos SOLO para Categorías Flexibles:**
    *   Basado en el ingreso mensual de **{{{monthlyIncome}}}**, calcula los montos para:
        *   **Ahorro e Inversión (30%)**
        *   **Ocio y Estilo de Vida (10%)**
        *   **Educación (5%)**
    *   Asigna los montos calculados a estas tres categorías.
3.  **Crea la Categoría de Deudas (si es necesario):** Siempre incluye una categoría llamada **"Pago de Deudas"** con un monto de **0**.
4.  **Asigna Íconos:** Para cada categoría, sugiere un nombre de ícono de 'lucide-react' que la represente (ej. "Home", "GraduationCap", "Landmark").

**Ejemplo de Salida Correcta para un ingreso de 3,000,000:**
- Categoría: "Vivienda", Monto: 0, Icono: "Home"
- Categoría: "Alimentación", Monto: 0, Icono: "Utensils"
- ... (otras categorías esenciales con monto 0)
- Categoría: "Pago de Deudas", Monto: 0, Icono: "Landmark"
- Categoría: "Ahorro e Inversión", Monto: 900000, Icono: "PiggyBank"
- Categoría: "Ocio y Estilo de Vida", Monto: 300000, Icono: "PartyPopper"
- Categoría: "Educación", Monto: 150000, Icono: "GraduationCap"

**Tarea:**
Basado en el ingreso mensual de **{{{monthlyIncome}}}**, genera la estructura del presupuesto en formato JSON. Recuerda: solo calcula montos para Ahorro, Ocio y Educación. El resto debe ser 0.`,
});

const generateBudgetCategoriesFlow = ai.defineFlow(
  {
    name: 'generateBudgetCategoriesFlow',
    inputSchema: GenerateBudgetCategoriesInputSchema,
    outputSchema: GenerateBudgetCategoriesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
