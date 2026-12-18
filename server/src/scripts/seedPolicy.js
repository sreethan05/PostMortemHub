export function shouldSeedDemoUsers(env = process.env) {
  if (env.NODE_ENV === 'production') return env.SEED_DEMO_USERS === 'true';
  return env.SEED_DEMO_USERS !== 'false';
}

export function getDemoUsers(env = process.env) {
  const users = [['engineer@postmortem.local', 'Maya Chen', 'engineer', 'Engineer123!']];

  if (env.NODE_ENV !== 'production') {
    users.push(['admin@postmortem.local', 'Alex Morgan', 'admin', 'Admin123!']);
  }

  return users;
}
