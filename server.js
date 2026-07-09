const express = require('express');
const cors = require('cors');
const path = require('path');
const { YoutubeTranscript } = require('youtube-transcript');

const app = express();
const PORT = 3000;

const PROXY_URL = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
let proxyFetch = null;

if (PROXY_URL) {
  try {
    const { ProxyAgent, fetch: undiciFetch } = require('undici');
    const dispatcher = new ProxyAgent(PROXY_URL);
    proxyFetch = (url, opts = {}) => undiciFetch(url, { ...opts, dispatcher });
    console.log('Using proxy:', PROXY_URL);
  } catch (e) {
    console.warn('undici not available, proxy will not work. Install it: npm install undici');
  }
}

const fetchFn = proxyFetch || fetch;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function extractVideoId(url) {
  const patterns = [
    /(?:v=|\/embed\/|\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

app.get('/api/transcript/:videoId', async (req, res) => {
  const { videoId } = req.params;
  const { lang } = req.query;

  try {
    let transcript;
    const langOptions = lang ? [lang, 'en', 'zh-Hans', 'zh-Hant', 'zh'] : ['en', 'zh-Hans', 'zh-Hant', 'zh'];
    const fetchConfig = proxyFetch ? { fetch: proxyFetch } : {};

    let lastError;
    for (const l of langOptions) {
      try {
        transcript = await YoutubeTranscript.fetchTranscript(videoId, { ...fetchConfig, lang: l });
        if (transcript && transcript.length > 0) {
          return res.json({ success: true, transcript, lang: l });
        }
      } catch (e) {
        lastError = e;
      }
    }

    try {
      transcript = await YoutubeTranscript.fetchTranscript(videoId, fetchConfig);
      if (transcript && transcript.length > 0) {
        return res.json({ success: true, transcript, lang: 'auto' });
      }
    } catch (e) {
      lastError = e;
    }

    res.status(404).json({ success: false, error: 'No transcript available for this video', detail: lastError?.message });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/video-info', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ success: false, error: 'URL required' });

  const videoId = extractVideoId(url);
  if (!videoId) return res.status(400).json({ success: false, error: 'Invalid YouTube URL' });

  res.json({ success: true, videoId });
});

app.get('/api/youtube-iframe-api', async (req, res) => {
  try {
    const ytRes = await fetchFn('https://www.youtube.com/iframe_api');
    const body = await ytRes.text();
    res.set('Content-Type', 'application/javascript');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(body);
  } catch (e) {
    res.status(500).send('Failed to load YouTube IFrame API');
  }
});

app.get('/api/youtube-proxy', async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send('Missing url param');

  try {
    const ytRes = await fetchFn(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://www.youtube.com/',
        'Origin': 'https://www.youtube.com'
      }
    });
    const contentType = ytRes.headers.get('content-type') || '';
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Max-Age', '86400');
    if (contentType) res.set('Content-Type', contentType);
    const body = await ytRes.arrayBuffer();
    res.send(Buffer.from(body));
  } catch (e) {
    res.status(500).send('Proxy fetch failed: ' + e.message);
  }
});

app.options('/api/youtube-proxy', (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Access-Control-Max-Age', '86400');
  res.sendStatus(204);
});

app.use((req, res) => {
  const file = req.path === '/video' ? 'video.html' : 'index.html';
  res.sendFile(path.join(__dirname, 'public', file));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
