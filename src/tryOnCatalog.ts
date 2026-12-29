import type { Service } from './data';

export const TRY_ON_PATH = '/api/provador';
export const TRY_ON_CONSENT = 'selfie-v1';
export const MAX_SELFIE_SIDE = 511;
export const MAX_SELFIE_BYTES = 256 * 1024;
export const TRY_ON_REFERENCE_DIRECTORY = '/assets/provador-referencias';

export function getTryOnReference(style: Service) {
  return {
    photo: `${TRY_ON_REFERENCE_DIRECTORY}/${style.id}.jpg`,
    details: 'Follow the reference for the braid pattern, parting, thickness, length, color, and texture.',
  };
}
