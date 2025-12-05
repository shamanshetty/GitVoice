import { GitHubFile } from '../types';

/**
 * Parses a GitHub blob URL to extract owner, repo, and path.
 * Supports: https://github.com/owner/repo/blob/branch/path/to/file
 */
export const parseGitHubUrl = (url: string) => {
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname !== 'github.com') return null;

    const parts = urlObj.pathname.split('/').filter(Boolean);
    // parts: [owner, repo, 'blob', branch, ...path]
    if (parts.length < 5 || parts[2] !== 'blob') return null;

    return {
      owner: parts[0],
      repo: parts[1],
      branch: parts[3],
      path: parts.slice(4).join('/')
    };
  } catch (e) {
    return null;
  }
};

export const fetchFileContent = async (url: string): Promise<GitHubFile> => {
  const meta = parseGitHubUrl(url);
  if (!meta) {
    throw new Error("Invalid GitHub file URL. Please use a URL pointing to a specific file.");
  }

  // Use GitHub API to avoid CORS issues with raw content
  const apiUrl = `https://api.github.com/repos/${meta.owner}/${meta.repo}/contents/${meta.path}?ref=${meta.branch}`;

  const response = await fetch(apiUrl);
  
  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("GitHub API rate limit exceeded or access denied.");
    }
    if (response.status === 404) {
      throw new Error("File not found. Check the URL and branch.");
    }
    throw new Error(`GitHub API Error: ${response.statusText}`);
  }

  const data = await response.json();
  
  if (Array.isArray(data) || data.type !== 'file') {
    throw new Error("The URL points to a directory, not a file. Please point to a code file.");
  }

  // Content is base64 encoded
  const decodedContent = atob(data.content.replace(/\n/g, ''));

  return {
    name: data.name,
    path: data.path,
    content: decodedContent,
    url: url
  };
};