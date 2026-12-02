# Backup Quality Hunt Village (works without Claude Pro)

Your website has its own copy of the village at **admin → Village**: the Mayor's Desk, the villagers and the diary.
It lives in the website's database, so it keeps working even if you stop paying for Claude.

While you have Claude Pro, your Claude village does the work and this backup stays **off**
(so two Sages never do the same job twice).

| Works for free in the backup | How |
|---|---|
| **Sage**: daily website check, shop links, putting approved posts live | `scripts/village/daily.mjs`, run by Windows every morning |
| **Fern**: next month's article plan (first Saturday of each month) | Gemini free tier + Google Search |
| **Draft agent** in the post form ("✨ Draft it with sources") | Gemini free tier + Google Search |
| Other villagers (Etsy, Pinterest, captions, videos, inbox…) | Not in the backup. You do those by hand. |

---

## Step 1: Get a free Gemini key (2 minutes, do this anytime)

Needed for the draft agent and Fern's plan.

1. Go to **aistudio.google.com** and sign in with your Google account.
2. Click **Get API key**, then **Create API key**. Copy it.
3. Open the file `.env.local` in the `quality-hunt` folder and add this line (paste your key after the `=`):
   ```
   GEMINI_API_KEY=paste-your-key-here
   ```
4. Restart the website (`npm run dev`). The "✨ Draft it with sources" button now works.
5. When the website is live on the internet, add the same `GEMINI_API_KEY` in your web host's settings too.

Never share this key or post it anywhere. On the free tier, Google may use what's sent to improve its products,
so only blog topics go to it, never private information.

## Step 2: Switch the backup village on (only when you stop Claude Pro)

1. In `.env.local`, add:
   ```
   VILLAGE_BACKUP=on
   ```
2. In PowerShell, in the `quality-hunt` folder, run:
   ```
   powershell -ExecutionPolicy Bypass -File scripts\village\install-daily-task.ps1
   ```
3. Done. Every morning at 8:30 (or when you turn the computer on), Sage checks the website and brings work
   to **admin → Village → Mayor's Desk**. Approve or skip there, the same as in the Claude village.

To try it right away: `node scripts\village\daily.mjs`

## Switching it off again

```
powershell -ExecutionPolicy Bypass -File scripts\village\install-daily-task.ps1 -Remove
```
and remove the `VILLAGE_BACKUP=on` line.
