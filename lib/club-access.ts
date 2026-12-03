export const CLUB_ACCESS_MAX_AGE = 60 * 60 * 2;

export type ClubGate = "attendance" | "attendance-edit" | "rotaract";

export const clubCookieName = (club: ClubGate) => `tubio_${club.replace("-", "_")}_session`;

// Rotaract ya no usa código: entra con cuenta (ver lib/rotaract/server.ts).
export const isClubGate = (value: string): value is ClubGate => value === "attendance" || value === "attendance-edit";
