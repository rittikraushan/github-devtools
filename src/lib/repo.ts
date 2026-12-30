// Single place to update the GitHub repository used by the navbar "Star on GitHub" button.
export const APP_GITHUB_REPO =
  process.env.NEXT_PUBLIC_GITHUB_REPO?.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/\/+$/, "") ||
  "rittikraushan/github-devtools";

export const APP_GITHUB_REPO_URL = `https://github.com/${APP_GITHUB_REPO}`;
