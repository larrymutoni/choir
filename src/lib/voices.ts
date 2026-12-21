export const VOICE_TYPES = ["soprano", "alto", "tenor", "baryton", "basse"] as const;

export type VoiceType = (typeof VOICE_TYPES)[number];

export const VOICE_LABELS: Record<VoiceType, string> = {
  soprano: "Soprano",
  alto: "Alto",
  tenor: "Ténor",
  baryton: "Baryton",
  basse: "Basse",
};

export function voiceLabel(value: VoiceType | null | undefined) {
  return value ? VOICE_LABELS[value] : "Non renseigné";
}
