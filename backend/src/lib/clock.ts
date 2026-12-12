/**
 * Source of the current time. Injected into services so business rules that
 * depend on "now" (past events, cancellation cut-off) are deterministic in tests.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

export const fixedClock = (date: Date): Clock => ({ now: () => new Date(date) });

/** True once `startsAt` is now or in the past according to `clock`. */
export const hasStarted = (startsAt: Date, clock: Clock) => startsAt.getTime() <= clock.now().getTime();
