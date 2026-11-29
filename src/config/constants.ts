export const ROLES = ["user", "trainer", "admin"] as const;

export type Role = typeof ROLES[number];

export const CLIMBINGTYPES = [
  "boulder", "trad", "big wall", "lead", "psicobloc",
  "free soloing", "alpinism", "speed"
] as const;

export type ClimbingType = typeof CLIMBINGTYPES[number];

/**
 *
 * @param value
 * @returns 
 * @example
 * isTechnology("psicobloc") // true
 * isTechnology("lead") // false
 */
export function isClimbingType(value: unknown): value is ClimbingType {
  return typeof value === "string" && CLIMBINGTYPES.includes(value as ClimbingType);
}
