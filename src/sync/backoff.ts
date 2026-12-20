const INITIAL_BACKOFF_MS = 2000;
const MAX_BACKOFF_MS = 60000;

export const backoff = (attempts: number): number => {
  if (attempts <= 0) {
    return 0;
  }

  return Math.min(INITIAL_BACKOFF_MS * 2 ** (attempts - 1), MAX_BACKOFF_MS);
};
