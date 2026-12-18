export async function retryWithBackoff(
  operation,
  {
    maxAttempts = 8,
    initialDelayMs = 1_000,
    maxDelayMs = 30_000,
    shouldStop = () => false,
    sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
    onFailure = () => {},
  } = {},
) {
  let delayMs = initialDelayMs;

  for (let attempt = 1; attempt <= maxAttempts && !shouldStop(); attempt += 1) {
    try {
      return { value: await operation(), attempts: attempt };
    } catch (error) {
      onFailure(error, attempt, maxAttempts);
      if (attempt === maxAttempts || shouldStop()) throw error;
      await sleep(delayMs);
      delayMs = Math.min(delayMs * 2, maxDelayMs);
    }
  }

  return null;
}
