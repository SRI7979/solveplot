export const finalTracks = { desmos: "Desmos", sat: "SAT Math", english: "English" };
export type FinalTrack = keyof typeof finalTracks;
export const finalKey = (track: FinalTrack) => "final-v1-" + track;
export const finalLength = 12;
export type FinalRecord = { best?: number; last?: { id: string; given: string; marked?: boolean }[] };
