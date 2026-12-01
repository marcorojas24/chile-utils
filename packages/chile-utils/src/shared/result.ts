/**
 * Minimal, allocation-cheap `Result` type used by every parsing API in the library.
 *
 * Parsing functions never throw on invalid input: they return `Err` with a typed,
 * discriminated error so callers are forced by the compiler to handle each case.
 */
export interface Ok<T> {
  readonly ok: true;
  readonly value: T;
}
export interface Err<E> {
  readonly ok: false;
  readonly error: E;
}
export type Result<T, E> = Ok<T> | Err<E>;

/** @internal */
export const ok = <T>(value: T): Ok<T> => ({ ok: true, value });

/** @internal */
export const err = <E>(error: E): Err<E> => ({ ok: false, error });
