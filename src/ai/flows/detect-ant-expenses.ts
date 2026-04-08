
'use server';

/**
 * @fileOverview Un flujo para analizar las transacciones de un usuario e identificar "gastos hormiga".
 *
 * - detectAntExpensesTool - Una herramienta que la IA puede usar para analizar transacciones.
 * - detectAntExpenses - Una función wrapper para llamar a la herramienta directamente si es necesario.
 * - DetectAntExpensesInput - El tipo de entrada para la función.
 * - DetectAntExpensesOutput - El tipo de retorno para la función.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TransactionSchema = z.object({
    id: z.string(),
    description: z.string(),
    amount: z.number(),
    category: z.string(),
    date: z.string(),
});

const DetectAntExpensesInputSchema = z.object({
  transactions: z.array(TransactionSchema).describe('Un arreglo de las transacciones del usuario del último mes.'),
  monthlyIncome: z.number().describe('El ingreso mensual del usuario para dar contexto del nivel de gasto.'),
});
export type DetectAntExpensesInput = z.infer<typeof DetectAntExpensesInputSchema>;

const DetectAntExpensesOutputSchema = z.object({
    totalAmount: z.number().describe('La suma total de todos los gastos hormiga identificados.'),
    identifiedExpenses: z.array(z.object({
        transactionId: z.string(),
        description: z.string(),
        amount: z.number(),
        date: z.string(),
    })).describe('Una lista de las transacciones individuales que fueron clasificadas como gastos hormiga.'),
    analysis: z.string().describe('Un análisis breve, amigable y accionable sobre el impacto de estos gastos y una sugerencia para optimizarlos. IMPORTANTE: El análisis debe ser genérico y no usar formatos de moneda específicos.'),
});
export type DetectAntExpensesOutput = z.infer<typeof DetectAntExpensesOutputSchema>;


const detectAntExpensesFlow = ai.defineFlow(
  {
    name: 'detectAntExpensesFlow',
    inputSchema: DetectAntExpensesInputSchema,
    outputSchema: DetectAntExpensesOutputSchema,
  },
  async (input) => {
    // Return mock data if there are no transactions to avoid errors
    if (input.transactions.length === 0) {
        return {
            totalAmount: 0,
            identifiedExpenses: [],
            analysis: "No hay suficientes transacciones este mes para analizar los gastos hormiga. ¡Sigue registrando tus movimientos!"
        };
    }

    const prompt = ai.definePrompt({
        name: 'detectAntExpensesPrompt',
        input: {schema: DetectAntExpensesInputSchema},
        output: {schema: DetectAntExpensesOutputSchema},
        prompt: `Eres un analista financiero experto en detectar "gastos hormiga". Tu tono es amigable, revelador pero nunca sentencioso. El objetivo es ayudar al usuario a tomar conciencia, no a sentirse mal.

**Concepto de Gastos Hormiga:**
Los gastos hormiga son pequeños desembolsos, a menudo diarios o muy frecuentes, que parecen insignificantes por sí solos pero que, sumados, representan una fuga considerable de dinero. No son necesariamente "malos" gastos, sino gastos no planificados o impulsivos que afectan la capacidad de ahorro.

**Ejemplos Clave de Gastos Hormiga:**
*   Cafés, bebidas, snacks comprados fuera de casa.
*   Comidas rápidas o delivery por conveniencia.
*   Suscripciones de bajo costo que casi no se usan.
*   Pequeñas compras impulsivas en tiendas de conveniencia.
*   Propinas o pequeños servicios no presupuestados.

**Tu Tarea:**
Analiza la siguiente lista de transacciones del usuario. Tu objetivo es identificar cuáles de ellas son "gastos hormiga" basándote en los siguientes criterios:
1.  **Monto:** Generalmente son montos bajos en relación al ingreso mensual del usuario. Usa el ingreso mensual ({{{monthlyIncome}}}) como referencia.
2.  **Frecuencia:** Busca gastos que se repiten con frecuencia (varias veces a la semana o al mes).
3.  **Descripción:** Presta especial atención a palabras clave como "café", "snack", "empanada", "delivery", "suscripción", "pasaje", "Bolt/Uber".
4.  **Categoría:** Las categorías más comunes para estos gastos son "Alimentación" y "Transporte", pero también pueden aparecer en "Entretenimiento" u "Otros".

**Instrucciones de Salida CRÍTICAS:**
1.  **Cálculo:** Suma los montos de TODAS las transacciones que identifiques como gastos hormiga.
2.  **Listado:** Crea un arreglo con las transacciones identificadas, incluyendo su ID original, descripción, monto y fecha.
3.  **Análisis en Texto (MUY IMPORTANTE):**
    *   **Contenido:** Redacta un párrafo corto (2-3 frases) que sea revelador y accionable. Menciona el impacto total (sin usar símbolos de moneda) y luego ofrece una sugerencia simple basada en **CATEGORÍAS GENERALES** de gasto (ej: snacks, delivery, transporte), **NO en transacciones específicas**. NO menciones transacciones individuales como "Cafetería" o "Taxi" en este párrafo. La lista detallada ya está en el JSON.
    *   **Ejemplo de buen análisis:** "Este mes, tus pequeños gastos suman 250.000, ¡casi lo mismo que un aporte a tu fondo de emergencia! Noté que gran parte viene de cafés diarios y snacks. ¿Qué tal si intentas prepararlo en casa solo dos veces por semana? Podrías ahorrar más de 100.000 para tus metas."
    *   **Ejemplo de mal análisis (a evitar):** "Gastaste mucho en cosas innecesarias. El gasto en Cafetería de 15000 debe parar."

**Datos del Usuario:**
*   **Ingreso Mensual:** {{{monthlyIncome}}}
*   **Transacciones:**
    {{#each transactions}}
    - ID: {{id}}, Desc: "{{description}}", Monto: {{amount}}, Cat: "{{category}}", Fecha: {{date}}
    {{/each}}

Ahora, realiza el análisis y devuelve el resultado en el formato JSON solicitado, siguiendo estrictamente las instrucciones de formato.`
    });

    const {output} = await prompt(input);
    return output!;
  }
);


// Export a simple wrapper function
export async function detectAntExpenses(
  input: DetectAntExpensesInput
): Promise<DetectAntExpensesOutput> {
  return await detectAntExpensesFlow(input);
}


// Export the flow as a tool for the main financial assistant
export const detectAntExpensesTool = ai.defineTool(
    {
        name: 'detectAntExpensesTool',
        description: 'Úsala específicamente para analizar transacciones y encontrar pequeños gastos recurrentes ("gastos hormiga") y su impacto.',
        inputSchema: DetectAntExpensesInputSchema,
        outputSchema: DetectAntExpensesOutputSchema,
    },
    async (input) => await detectAntExpensesFlow(input)
);
