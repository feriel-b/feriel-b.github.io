# Free chat proxy for "Ask about me"

The site is static, so an AI key placed in it would be public. This small Cloudflare Worker holds
the key instead: the site sends it a question, it adds the facts from the live site (`/kb.txt`) and
asks the AI. The site itself stays on GitHub Pages at the same address.

It tries Groq first. If there is no Groq key, or Groq's free quota is used up, it uses Cloudflare's
own free AI allowance.

## Setup

Merge the pull request first, so that `https://feriel-b.github.io/kb.txt` opens in a browser.

**1. Create the proxy**

1. Create a free account at https://dash.cloudflare.com/sign-up and confirm your email.
   Stay on the Workers **Free** plan.
2. Open **Workers & Pages**, then **Create application**, then **GitHub**. Sign in to GitHub and
   give access to the `feriel-b.github.io` repository only.
3. Select the repository and fill in:
   - Project / Worker name: `portfolio-chat` (it has to be exactly this)
   - Production branch: `main`
   - Build command: leave empty
   - Deploy command: `npx wrangler deploy`
   - Root directory (may be under advanced settings): `worker`
4. Select **Save and Deploy**. Copy the address it gives you, which looks like
   `https://portfolio-chat.YOUR-NAME.workers.dev`.
   Opening it in a browser shows `{"error":"forbidden"}`. That is correct: it only answers your site.

**2. Add the Groq key** (recommended; without it only the Cloudflare allowance is used)

1. Create a free account at https://console.groq.com and create a key at https://console.groq.com/keys.
2. In Cloudflare: **Workers & Pages**, `portfolio-chat`, **Settings**, **Variables and Secrets**, **Add**.
   - Type: **Secret**
   - Name: `GROQ_API_KEY`
   - Value: your key
3. Select **Deploy**. Never put the key in this repository, in an issue or in a chat.

**3. Turn the chat on**

Edit `src/config.js` on GitHub, put the address from step 1 between the quotes, and commit to `main`:

```js
export const CHAT_PROXY_URL = 'https://portfolio-chat.YOUR-NAME.workers.dev';
```

The "Ask about me" button appears at the bottom right once the site has redeployed. To turn the chat off, empty the
quotes again.

## Limits

Checked on 27 Dec 2026. The Groq page says the exact figures for an account are in its own settings.

| Service | Free allowance |
|---|---|
| [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/) | 100,000 requests a day |
| [Groq](https://console.groq.com/docs/rate-limits), `openai/gpt-oss-20b` | 100 requests a day, 10 a minute, 8,000 tokens a minute |
| [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) | 10,000 neurons a day, roughly 130 questions |

The proxy also allows 5 questions a minute per visitor and 20 in total (`wrangler.toml`). Cloudflare
counts these per location and approximately. The check that requests come from the site stops other
websites, not someone writing a script; the worst they can do is use up the day's free quota.

## Changing things

- **What the bot knows:** edit `src/data/*.json`. The bot reads the published `/kb.txt` and picks up
  changes within about ten minutes of a deploy.
- **How it answers:** the rules are at the top of `src/index.js`.
- **Models and limits:** `wrangler.toml`.
- **Tests:** `npm test` from the repository root.
