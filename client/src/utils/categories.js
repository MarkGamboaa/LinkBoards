// Guesses what kind of site a link is, from a built-in list of popular sites plus a few address keywords.
// Nothing is fetched or sent anywhere. Unknown sites return null and are left where they are.
// shortcut: a hand-kept list misses niche sites; add domains here as users report them.

// name: the board name used when the user has no matching board. aliases: board names that also count as this type.
const CATEGORIES = [
  {
    name: 'Games',
    aliases: ['games', 'game', 'gaming', 'play'],
    sites: ['friv.com', 'y8.com', 'poki.com', 'crazygames.com', 'miniclip.com', 'kongregate.com', 'armorgames.com', 'coolmathgames.com', 'roblox.com', 'minecraft.net', 'steampowered.com', 'steamcommunity.com', 'epicgames.com', 'ea.com', 'ubisoft.com', 'blizzard.com', 'battle.net', 'riotgames.com', 'leagueoflegends.com', 'valorant.com', 'playvalorant.com', 'fortnite.com', 'itch.io', 'gog.com', 'chess.com', 'lichess.org', 'nintendo.com', 'playstation.com', 'xbox.com', 'mobilelegends.com', 'genshin.hoyoverse.com', 'hoyoverse.com', 'speedrun.com', 'ign.com', 'gamespot.com'],
    keywords: /(^|[.-])(games?|gaming|arcade|play)([.-]|$)/,
  },
  {
    name: 'Social Media',
    aliases: ['social media', 'social', 'socials'],
    sites: ['facebook.com', 'fb.com', 'messenger.com', 'instagram.com', 'tiktok.com', 'twitter.com', 'x.com', 'threads.net', 'reddit.com', 'pinterest.com', 'linkedin.com', 'snapchat.com', 'tumblr.com', 'discord.com', 'discord.gg', 'telegram.org', 'web.telegram.org', 'whatsapp.com', 'bsky.app', 'mastodon.social', 'quora.com', 'viber.com'],
  },
  {
    name: 'Streaming',
    aliases: ['streaming', 'stream', 'video', 'videos', 'movies', 'tv', 'shows', 'anime', 'entertainment', 'watch'],
    sites: ['youtube.com', 'youtu.be', 'netflix.com', 'twitch.tv', 'crunchyroll.com', 'primevideo.com', 'disneyplus.com', 'hulu.com', 'max.com', 'hbomax.com', 'vimeo.com', 'dailymotion.com', 'viu.com', 'iwant.ph', 'tv.apple.com', 'kick.com', 'bilibili.com', 'imdb.com', 'letterboxd.com', 'myanimelist.net'],
  },
  {
    name: 'Music',
    aliases: ['music', 'songs', 'podcasts'],
    sites: ['spotify.com', 'music.youtube.com', 'soundcloud.com', 'music.apple.com', 'deezer.com', 'tidal.com', 'bandcamp.com', 'genius.com', 'last.fm'],
  },
  {
    name: 'AI',
    aliases: ['ai', 'ai tools', 'artificial intelligence'],
    sites: ['claude.ai', 'anthropic.com', 'chatgpt.com', 'openai.com', 'gemini.google.com', 'copilot.microsoft.com', 'perplexity.ai', 'huggingface.co', 'midjourney.com', 'poe.com', 'character.ai', 'deepseek.com', 'grok.com', 'mistral.ai', 'notebooklm.google.com'],
  },
  {
    name: 'School',
    aliases: ['school', 'study', 'studies', 'education', 'learning', 'class', 'classes', 'college', 'university'],
    sites: ['instructure.com', 'canvas.net', 'classroom.google.com', 'netacad.com', 'khanacademy.org', 'coursera.org', 'edx.org', 'udemy.com', 'quizlet.com', 'brainly.com', 'brainly.ph', 'duolingo.com', 'chegg.com', 'scribd.com', 'wikipedia.org', 'grammarly.com', 'desmos.com', 'wolframalpha.com', 'moodle.org', 'blackboard.com', 'schoology.com', 'turnitin.com', 'academia.edu', 'researchgate.net', 'scholar.google.com', 'canva.com', 'docs.google.com', 'drive.google.com', 'notion.so'],
    keywords: /\.edu(\.[a-z]{2})?$|(^|[.-])(learn|school|academy|university|college)/,
  },
  {
    name: 'Email',
    aliases: ['email', 'mail', 'inbox'],
    sites: ['mail.google.com', 'gmail.com', 'outlook.com', 'outlook.live.com', 'outlook.office.com', 'mail.yahoo.com', 'proton.me', 'protonmail.com', 'icloud.com', 'zoho.com'],
  },
  {
    name: 'Development',
    aliases: ['development', 'dev', 'coding', 'code', 'programming', 'developer', 'tech'],
    sites: ['github.com', 'gitlab.com', 'bitbucket.org', 'stackoverflow.com', 'vercel.com', 'netlify.com', 'render.com', 'cloudflare.com', 'heroku.com', 'npmjs.com', 'developer.mozilla.org', 'w3schools.com', 'freecodecamp.org', 'leetcode.com', 'codepen.io', 'replit.com', 'codesandbox.io', 'supabase.com', 'firebase.google.com', 'console.firebase.google.com', 'aws.amazon.com', 'digitalocean.com', 'docker.com', 'figma.com', 'dev.to', 'hashnode.com', 'tailwindcss.com', 'react.dev'],
  },
  {
    name: 'Shopping',
    aliases: ['shopping', 'shop', 'stores', 'buy'],
    sites: ['shopee.ph', 'shopee.com', 'lazada.com.ph', 'lazada.com', 'amazon.com', 'ebay.com', 'aliexpress.com', 'temu.com', 'shein.com', 'etsy.com', 'walmart.com', 'zalora.com.ph', 'carousell.ph', 'carousell.com'],
    keywords: /(^|[.-])(shop|store)([.-]|$)/,
  },
  {
    name: 'News',
    aliases: ['news', 'reading', 'articles'],
    sites: ['bbc.com', 'bbc.co.uk', 'cnn.com', 'nytimes.com', 'theguardian.com', 'reuters.com', 'apnews.com', 'rappler.com', 'inquirer.net', 'gmanetwork.com', 'abs-cbn.com', 'philstar.com', 'theverge.com', 'techcrunch.com', 'wired.com', 'medium.com', 'substack.com', 'news.ycombinator.com', 'news.google.com'],
    keywords: /(^|[.-])news([.-]|$)/,
  },
  {
    name: 'Sports',
    aliases: ['sports', 'sport', 'fitness', 'cycling', 'running', 'workout'],
    sites: ['strava.com', 'komoot.com', 'garmin.com', 'connect.garmin.com', 'statshunters.com', 'nba.com', 'espn.com', 'fifa.com', 'flashscore.com', 'myfitnesspal.com', 'zwift.com', 'trainingpeaks.com'],
  },
];

const hostOf = (url) => {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; }
};

// Most specific match wins: "music.youtube.com" is Music even though "youtube.com" is Streaming.
const siteIndex = new Map(CATEGORIES.flatMap((category) => category.sites.map((site) => [site, category])));

function findCategory(url) {
  const host = hostOf(url);
  if (!host) return null;
  const labels = host.split('.');
  for (let start = 0; start < labels.length - 1; start += 1) {
    const match = siteIndex.get(labels.slice(start).join('.'));
    if (match) return match;
  }
  return CATEGORIES.find((category) => category.keywords?.test(host)) || null;
}

// The board this link belongs in: the user's own board for that type if they have one, else the type's default name.
// boards: the boards to choose from (the caller decides which ones it may add to). Returns { title, board } or null.
export function suggestBoard(url, boards = []) {
  const category = findCategory(url);
  if (!category) return null;
  const board = boards.find((item) => category.aliases.includes(item.title.trim().toLowerCase())) || null;
  return { title: board ? board.title : category.name, board };
}

// For bookmark import: links of a recognised type move to a folder named after it (an existing board's name when
// there is one, so they merge into it); everything else stays in its original folder.
export function groupFoldersByType(folders, ownBoards) {
  const byType = new Map();
  const rest = [];
  let sorted = 0;
  for (const folder of folders) {
    const remaining = [];
    for (const link of folder.links) {
      const suggestion = suggestBoard(link.url, ownBoards);
      if (!suggestion) { remaining.push(link); continue; }
      sorted += 1;
      if (!byType.has(suggestion.title)) byType.set(suggestion.title, []);
      byType.get(suggestion.title).push(link);
    }
    if (remaining.length) rest.push({ ...folder, links: remaining });
  }
  const typeFolders = [...byType].map(([title, links]) => ({ title, links }));
  return { folders: [...typeFolders, ...rest], sorted, counts: typeFolders.map(({ title, links }) => ({ title, count: links.length })) };
}
