/**
 * Extracts a clean GitHub username from a plain username, @handle,
 * or full GitHub profile URL (e.g. https://github.com/octocat or github.com/octocat?tab=repos).
 */
export function extractGitHubUsername(raw: string): string {
  let input = raw.trim();
  if (!input) return "";

  // Handle full or partial GitHub URLs
  const urlMatch = input.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)/i);
  if (urlMatch?.[1]) {
    input = urlMatch[1];
  }

  // Strip leading @ and any trailing slashes
  input = input.replace(/^@+/, "").replace(/\/+$/, "").trim();
  return input;
}
