export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: string;
  authenticated: boolean;
  source: "oauth" | "pat" | "server-token" | "anonymous";
}

export interface GitHubUserSummary {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitterUsername: string | null;
  email: string | null;
  hireable: boolean | null;
  followers: number;
  following: number;
  publicRepos: number;
  publicGists: number;
  createdAt: string;
  htmlUrl: string;
  sponsorsCount?: number;
  sponsoringCount?: number;
  statusMessage?: string | null;
}

export interface LanguageStat {
  name: string;
  bytes: number;
  percentage: number;
  repoCount: number;
  color: string;
}

export interface ContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface StreakStats {
  current: number;
  longest: number;
  totalActiveDays: number;
  currentStart: string | null;
  currentEnd: string | null;
  longestStart: string | null;
  longestEnd: string | null;
  totalContributions: number;
  source: "graphql" | "events-estimate";
}

export interface TrophyItem {
  id: string;
  title: string;
  tier: "S" | "A" | "B" | "C";
  detail: string;
  unlocked: boolean;
}

export interface OrgItem {
  login: string;
  avatarUrl: string;
  description: string | null;
  url: string;
}

export interface RepoCard {
  name: string;
  fullName: string;
  owner: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  topics: string[];
  license: string | null;
  pushedAt: string;
  updatedAt: string;
  isFork: boolean;
  isArchived: boolean;
  homepage: string | null;
  defaultBranch: string;
  pinned?: boolean;
}

export interface MergedPRItem {
  number: number;
  title: string;
  repoFullName: string;
  repoStars: number;
  repoLanguage: string | null;
  repoUrl: string;
  htmlUrl: string;
  createdAt: string;
  mergedAt: string;
  daysToMerge: number;
  additions: number;
  deletions: number;
  changedFiles: number;
  commentsCount: number;
  ownerAvatarUrl: string;
  isExternal: boolean;
}

export interface MaintainerQuote {
  author: string;
  authorAvatarUrl: string;
  authorAssociation: string;
  body: string;
  repoFullName: string;
  prNumber: number;
  prUrl: string;
  commentUrl: string;
  createdAt: string;
}

export interface RankInfo {
  grade: "S+" | "S" | "A+" | "A" | "B+" | "B" | "C";
  score: number; // 0..100
  percentileLabel: string;
}

export interface CommitTimingInsight {
  byDayOfWeek: { day: string; count: number }[];
  byHourUtc: { hour: number; count: number }[];
  peakDay: string;
  peakHourUtc: number;
  sampleSize: number;
}

export interface ExtraInsights {
  commitTiming: CommitTimingInsight;
  externalReposContributed: number;
  combinedExternalStars: number;
  ownStars: number;
  combinedAllStars: number;
  totalForks: number;
  totalWatchers: number;
  totalOpenIssuesAcrossRepos: number;
  avgRepoAgeDays: number;
  recentReleases: {
    repoFullName: string;
    tagName: string;
    name: string;
    publishedAt: string;
    htmlUrl: string;
  }[];
  codeVelocity: {
    totalAdditionsRecent: number;
    totalDeletionsRecent: number;
    netLinesRecent: number;
    samplePRs: number;
  };
  topicsCloud: { topic: string; count: number }[];
}

export interface ProfilePayload {
  user: GitHubUserSummary;
  stats: {
    totalStars: number;
    combinedStarsWithContribs: number;
    totalCommits: number;
    commitsSource: "graphql" | "search-api" | "events";
    totalPRs: number;
    mergedPRs: number;
    openPRs: number;
    closedPRsUnmerged: number;
    totalIssuesOpened: number;
    totalReviews: number;
    mergeRate: number;
    avgDaysToMerge: number;
    followers: number;
    rank: RankInfo;
  };
  streak: StreakStats;
  heatmap: ContributionDay[];
  languages: LanguageStat[];
  trophies: TrophyItem[];
  orgs: OrgItem[];
  topRepos: RepoCard[];
  pinnedRepos: RepoCard[];
  mergedPRs: MergedPRItem[];
  maintainerQuotes: MaintainerQuote[];
  extra: ExtraInsights;
  rateLimit: RateLimitInfo;
  fetchedAt: string;
  cached: boolean;
  warnings: string[];
}

export type CIStatus = "success" | "failure" | "pending" | "none" | "unknown";

export interface OpenPRHealthItem {
  key: string; // owner/repo#number
  number: number;
  title: string;
  repoFullName: string;
  repoStars: number;
  htmlUrl: string;
  createdAt: string;
  updatedAt: string;
  draft: boolean;
  daysOpen: number;
  daysSinceLastReviewOrActivity: number;
  reviewWaitHours: number | null;
  reviewDecision: "approved" | "changes_requested" | "commented" | "pending" | "none";
  reviewsCount: number;
  commentsCount: number;
  mergeable: boolean | null;
  mergeableState: string;
  hasConflict: boolean;
  ciStatus: CIStatus;
  ciSummary: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  healthScore: number; // 0..100
  healthReasons: string[];
  labels: string[];
}

export interface PRHealthPayload {
  username: string;
  overallScore: number;
  totalOpen: number;
  conflictCount: number;
  failingCICount: number;
  waitingReviewCount: number;
  prs: OpenPRHealthItem[];
  rateLimit: RateLimitInfo;
  fetchedAt: string;
  warnings: string[];
}

export interface RepoHealthPayload {
  repoFullName: string;
  htmlUrl: string;
  description: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  language: string | null;
  license: string | null;
  defaultBranch: string;
  pushedAt: string;
  createdAt: string;
  isArchived: boolean;
  healthScore: number;
  moodMeter: {
    label: "Very Active" | "Responsive" | "Steady" | "Slow" | "Quiet";
    score: number; // 0..100
    mergedLast30Days: number;
    openedLast30Days: number;
    mergeRateLast30Days: number;
    medianResponseHours: number | null;
    avgResponseHours: number | null;
    avgMergeHours: number | null;
    sampleSize: number;
  };
  communityStandards: {
    hasReadme: boolean;
    hasLicense: boolean;
    hasContributing: boolean;
    hasCodeOfConduct: boolean;
    hasIssueTemplates: boolean;
    hasPrTemplate: boolean;
    hasSecurityPolicy: boolean;
    scorePercent: number;
  };
  claInfo: CLACheckResult;
  releaseCadence: {
    totalSampled: number;
    avgDaysBetweenReleases: number | null;
    latestRelease: {
      tagName: string;
      name: string;
      publishedAt: string;
      htmlUrl: string;
    } | null;
  };
  contributorStats: {
    topContributors: { login: string; avatarUrl: string; contributions: number; htmlUrl: string }[];
    busFactorRisk: "Low" | "Moderate" | "High" | "Unknown";
    topContributorShare: number;
  };
  codeFrequencyRecent: {
    additions: number;
    deletions: number;
    weeksSampled: number;
  };
  rateLimit: RateLimitInfo;
  fetchedAt: string;
  warnings: string[];
}

export interface CLACheckResult {
  repoFullName: string;
  detected: boolean;
  type: "CLA" | "DCO" | "CLA + DCO" | "None detected";
  confidence: "High" | "Medium" | "Low";
  signals: string[];
  filesFound: string[];
  recentBotHints: string[];
  note: string;
}

export interface GoodFirstIssueItem {
  id: number;
  number: number;
  title: string;
  repoFullName: string;
  repoUrl: string;
  htmlUrl: string;
  labels: string[];
  comments: number;
  createdAt: string;
  updatedAt: string;
  ageDays: number;
  language: string | null;
  repoStars: number | null;
  hasAssignee: boolean;
}

export interface GoodFirstIssuesPayload {
  items: GoodFirstIssueItem[];
  queryUsed: string;
  totalCount: number;
  rateLimit: RateLimitInfo;
  fetchedAt: string;
  warnings: string[];
}
