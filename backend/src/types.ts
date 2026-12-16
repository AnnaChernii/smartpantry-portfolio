// Shared types

// Standard error body returned by any endpoint.
// `errors` carries per-field validation messages on a 400.
export type ErrorResponse = {
  error: string;
  errors?: Record<string, string[] | undefined>;
};

export type IdResponse = { id: number};
export type IdRequest = { id: number};
