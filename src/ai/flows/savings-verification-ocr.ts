'use server';

/**
 * @fileOverview Implementa un flujo de OCR impulsado por IA para extraer detalles de transferencia de un recibo de depósito de ahorros.
 *
 * - verifySavingsDeposit - Una función que maneja el proceso de verificación de depósitos de ahorros.
 * - VerifySavingsDepositInput - El tipo de entrada para la función verifySavingsDeposit.
 * - VerifySavingsDepositOutput - El tipo de retorno para la función verifySavingsDeposit.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const VerifySavingsDepositInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "Una foto de un recibo de transferencia, como un URI de datos que debe incluir un tipo MIME y usar codificación Base64. Formato esperado: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type VerifySavingsDepositInput = z.infer<typeof VerifySavingsDepositInputSchema>;

const VerifySavingsDepositOutputSchema = z.object({
  amount: z.number().describe('El monto transferido extraído de la imagen.'),
  destinationAccount: z.string().optional().describe('La cuenta de destino extraída de la imagen, si está disponible.'),
});
export type VerifySavingsDepositOutput = z.infer<typeof VerifySavingsDepositOutputSchema>;

export async function verifySavingsDeposit(input: VerifySavingsDepositInput): Promise<VerifySavingsDepositOutput> {
  return verifySavingsDepositFlow(input);
}

const prompt = ai.definePrompt({
  name: 'verifySavingsDepositPrompt',
  input: {schema: VerifySavingsDepositInputSchema},
  output: {schema: VerifySavingsDepositOutputSchema},
  prompt: `Eres un experto lector de OCR para documentos financieros.

Se te proporcionará una imagen de un recibo de transferencia. Tu objetivo es extraer el monto transferido y la cuenta de destino, si está disponible.

Aquí está la imagen del recibo de transferencia:

{{media url=photoDataUri}}

Extrae el monto transferido y la cuenta de destino de la imagen. Si la cuenta de destino no está disponible, déjala en blanco.

Devuelve la información en el siguiente formato JSON:
{
  "amount": "monto transferido",
  "destinationAccount": "cuenta de destino"
}
`,
});

const verifySavingsDepositFlow = ai.defineFlow(
  {
    name: 'verifySavingsDepositFlow',
    inputSchema: VerifySavingsDepositInputSchema,
    outputSchema: VerifySavingsDepositOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
