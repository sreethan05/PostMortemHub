export function shouldSeedDemoUsers(env = process.env) {
  return env.NODE_ENV !== 'production' && env.SEED_DEMO_USERS !== 'false';
}
