const githubCodePath = /^\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/(?:issues|pull)\/\d+\/?$/i;

export function isGitHubCodeLink(value) {
  if (typeof value !== 'string' || value.length > 300) return false;

  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'github.com' &&
      !url.port &&
      !url.username &&
      !url.password &&
      githubCodePath.test(url.pathname)
    );
  } catch {
    return false;
  }
}
