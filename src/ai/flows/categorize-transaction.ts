
'use server';

/**
 * @fileOverview Un flujo para categorizar automáticamente una transacción basándose en su descripción.
 *
 * - categorizeTransaction - Una función que sugiere la categoría del presupuesto para una transacción.
 * - CategorizeTransactionInput - El tipo de entrada para la función categorizeTransaction.
 * - CategorizeTransactionOutput - El tipo de retorno para la función categorizeTransaction.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { Account, Budget } from '@/lib/types';


const CategorizeTransactionInputSchema = z.object({
  description: z.string().describe('La descripción de la transacción a categorizar.'),
  budgets: z.array(z.object({
    id: z.string(),
    category: z.string(),
  })).describe('Una lista de las categorías de presupuesto disponibles del usuario.'),
   transactionType: z.enum(['Gasto', 'Ingreso']).describe('El tipo de transacción.'),
});
export type CategorizeTransactionInput = z.infer<typeof CategorizeTransactionInputSchema>;


const CategorizeTransactionOutputSchema = z.object({
  category: z.string().describe('El nombre de la categoría del presupuesto que la IA considera más apropiada.'),
});
export type CategorizeTransactionOutput = z.infer<typeof CategorizeTransactionOutputSchema>;

export async function categorizeTransaction(
  input: CategorizeTransactionInput
): Promise<CategorizeTransactionOutput> {
  return categorizeTransactionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeTransactionPrompt',
  input: {schema: CategorizeTransactionInputSchema},
  output: {schema: CategorizeTransactionOutputSchema},
  prompt: `Eres un asistente financiero experto en finanzas personales. Tu tarea es categorizar una transacción basándote en su descripción y una lista de categorías de presupuesto.

**Contexto:**
- **Descripción de la Transacción:** {{{description}}}
- **Tipo de Transacción:** {{{transactionType}}}
- **Categorías de Presupuesto Disponibles:**
{{#each budgets}}
- {{category}}
{{/each}}

**Guía de Categorización (Definiciones):**
*   **Vivienda:** Alquiler, hipoteca, expensas, mantenimiento del hogar, muebles.
*   **Alimentación:** Compras en supermercados, restaurantes, delivery, cafés, bares.
*   **Transporte:** Combustible, pasajes de transporte público, Uber/Bolt, mantenimiento de vehículo, peajes.
*   **Servicios Públicos:** Facturas de luz, agua, teléfono, internet, celular.
*   **Salud:** Consultas médicas, farmacia, medicamentos, seguro médico.
*   **Entretenimiento / Ocio:** Cine, conciertos, salidas con amigos, hobbies, streaming (Netflix, Spotify), videojuegos.
*   **Educación:** Cursos, libros, matrículas, útiles escolares/universitarios.
*   **Ropa y Cuidado Personal:** Compras de ropa, peluquería, productos de cuidado personal.
*   **Ahorro:** Aportes a metas de ahorro, inversiones.
*   **Ingresos:** Salario, trabajos freelance, ventas, cualquier entrada de dinero.
*   **Otros / Varios:** Gastos que no encajan en ninguna otra categoría.

**Lógica de Decisión:**
1.  **Analiza la Descripción:** Lee la descripción cuidadosamente para entender la naturaleza de la transacción.
2.  **Consulta la Guía:** Compara la descripción con la "Guía de Categorización" que te proporcioné.
3.  **Selecciona la Categoría:**
    *   Si el tipo es **Ingreso**, la categoría DEBE SER "Ingresos".
    *   Si el tipo es **Gasto**, elige la categoría más lógica de la lista de **Categorías de Presupuesto Disponibles** que se ajuste a la guía. Por ejemplo, "Cena Sushi" claramente pertenece a "Alimentación" porque incluye "restaurantes". "Pago de factura de luz" pertenece a "Servicios Públicos".

**Tarea:**
Categoriza la transacción proporcionada. Devuelve solo el objeto JSON con la categoría más apropiada.`,
});

const categorizeTransactionFlow = ai.defineFlow(
  {
    name: 'categorizeTransactionFlow',
    inputSchema: CategorizeTransactionInputSchema,
    outputSchema: CategorizeTransactionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
