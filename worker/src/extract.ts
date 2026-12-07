import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import type { PanelReading, SupportedMediaType } from './types.ts';

/** What Claude must return for a photo of the car's trip statistics screen. */
const panelReadingSchema = z.object({
  isTripScreen: z
    .boolean()
    .describe("Whether the photo shows the car's trip / usage statistics screen."),
  distanceKm: z
    .number()
    .nullable()
    .describe('Distance of the current trip in km, e.g. 199.0. Null if not visible.'),
  consumptionKwhPer100Km: z
    .number()
    .nullable()
    .describe('Average consumption in kWh/100 km for the trip. Null if not visible.'),
  averageSpeedKmh: z
    .number()
    .nullable()
    .describe('Average speed of the current trip in km/h. Null if not visible.'),
  acPercent: z
    .number()
    .nullable()
    .describe('Share of energy used by the air conditioning (A/C), in %. Null if not visible.'),
});

const instructions = `This is a photo of an electric car's dashboard screen, usually its trip or usage statistics ("Estatísticas de Uso"). Read the figures exactly as displayed; the photo may be angled or have glare.

- If there is a "Viagem atual" (current trip) section, take the distance (Quilometragem) and average speed (Velocidade Média) from it; otherwise from the trip section shown.
- Take the average consumption (Consumo Médio, kWh/100 km) from the trip section.
- Take the A/C share from the energy use breakdown ("Uso da Energia", A/C).
- Use null for anything you cannot read with confidence. Never guess.
- If the photo is not a car trip screen, set isTripScreen to false and every figure to null.`;

/** Reads the trip figures from a photo of the car's screen with Claude. */
export async function extractPanelReading(
  client: Anthropic,
  image: { data: string; mediaType: SupportedMediaType },
): Promise<PanelReading | null> {
  const response = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    // Simple, bounded extraction: low effort keeps it fast and cheap.
    output_config: { effort: 'low', format: zodOutputFormat(panelReadingSchema) },
    // If the model declines, the API retries on a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: image.mediaType, data: image.data },
          },
          { type: 'text', text: instructions },
        ],
      },
    ],
  });

  if (response.stop_reason === 'refusal' || !response.parsed_output) return null;
  return response.parsed_output;
}
