export const supportedMediaTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type SupportedMediaType = (typeof supportedMediaTypes)[number];

/** Figures read from the car's trip screen; null when not visible. */
export type PanelReading = {
  isTripScreen: boolean;
  distanceKm: number | null;
  consumptionKwhPer100Km: number | null;
  averageSpeedKmh: number | null;
  acPercent: number | null;
};

export type ExtractPanelReading = (image: {
  data: string;
  mediaType: SupportedMediaType;
}) => Promise<PanelReading | null>;
