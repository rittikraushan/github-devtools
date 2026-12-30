<div align="center">

<img src="./public/devtools-grid.svg" alt="GitHub DevTools" width="60" height="60" />

# GitHub DevTools

Live GitHub stats, UTC streaks, PR health, user comparisons, contribution receipts, and README SVG cards.

**[Live Site](https://github-devtools.vercel.app)** · **[Report a Bug](https://github.com/rittikraushan/github-devtools/issues)**

</div>

---

## Features

| Feature | What it does |
| :--- | :--- |
| **Overview** | Live rank, stars, commits, merged PRs, UTC streaks, 365-day heatmap, 5 language charts, trophies, and orgs. |
| **Compare Users** | Side-by-side GitHub profile comparison (`/compare?a=user1&b=user2`). |
| **PR Health** | Wait time, merge conflicts, CI status, and diff size for open pull requests. |
| **Repo & Issues** | 30-day maintainer speed, CLA/DCO check, top contributors, and beginner-friendly open issues. |
| **Receipt & SVG** | Downloadable PNG/SVG receipts and live Markdown/HTML cards for your GitHub README. |
| **Insights** | Most active days and UTC hours, lines changed, releases, and repository topics. |

Everything runs live from the official GitHub API — no mock data and no database needed.

---

## Live README Cards

Copy any line below into your GitHub profile `README.md` and replace `USERNAME`:

```markdown
![GitHub Streak](https://github-devtools.vercel.app/api/svg/streak/USERNAME?theme=dark)
![Activity Graph](https://github-devtools.vercel.app/api/svg/activity/USERNAME?theme=tokyonight)
![GitHub Stats](https://github-devtools.vercel.app/api/svg/stats/USERNAME?theme=radical)
![Top Languages](https://github-devtools.vercel.app/api/svg/languages/USERNAME?theme=dark&layout=donut)
![Contribution Receipt](https://github-devtools.vercel.app/api/svg/receipt/USERNAME?theme=receipt)
![Trophies](https://github-devtools.vercel.app/api/svg/trophies/USERNAME?theme=classic)
```

Themes: `classic`, `dark`, `radical`, `tokyonight`, `react`, `receipt`, `forest`, `paper`

---

## Quick Start

```bash
git clone https://github.com/rittikraushan/github-devtools.git
cd github-devtools
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `GITHUB_TOKEN` | Recommended | Raises GitHub limit from `60/hr` to `5,000/hr` and enables 365-day calendars. |
| `GITHUB_OAUTH_CLIENT_ID` | Optional | Enables "Sign in with GitHub". |
| `GITHUB_OAUTH_CLIENT_SECRET` | Optional | Pair with the OAuth Client ID. |
| `NEXT_PUBLIC_APP_URL` | Optional | Site URL (`http://localhost:3000` or your deployed domain). |
| `SESSION_SECRET` | Required in prod | Random 32+ character string. |
| `NEXT_PUBLIC_GITHUB_REPO` | Optional | `owner/repo` for the navbar Star button (defaults to `rittikraushan/github-devtools`). |

---

## Tech Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19** & **TypeScript 5**
- **Tailwind CSS v4** (`DM Sans` + `Unbounded`)
- **GitHub REST & GraphQL APIs**

---

## License

[MIT License](LICENSE) © 2026 [Rittik Raushan](https://www.linkedin.com/in/rittikraushan) · [GitHub](https://github.com/rittikraushan)
