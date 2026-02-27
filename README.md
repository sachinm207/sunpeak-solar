# SunPeak Solar & Roofing — Demo Website

Static demo website for a fictional solar company, showcasing the LeadQualifier chatbot widget integration.

**Live:** [sunpeak-solar-demo.netlify.app](https://sunpeak-solar-demo.netlify.app)
**Chatbot backend:** LeadQualifier on Railway (`https://web-production-c55c3.up.railway.app`)

## Tech Stack

- **Site:** Pure HTML + CSS (single `index.html`)
- **Chatbot:** `chatbot-widget.js` — embeddable LeadQualifier widget
- **Deployment:** Netlify (static hosting)

## Local Development

No build step — just serve the static files:

```bash
cd projects/sunpeak-solar

# Option 1: Python
python -m http.server 8080

# Option 2: npx
npx serve .

# Option 3: VS Code Live Server extension
```

Open http://localhost:8080 and click the chat bubble in the bottom-right corner.

> **Note:** The chatbot widget connects to the Railway backend. For local backend testing, change `serverUrl` in `index.html` to `http://localhost:8000`.

## Iterating & Redeploying

### Netlify CLI (from this directory)

```bash
cd projects/sunpeak-solar

# Deploy to production
netlify deploy --prod --dir=. --message "describe your changes"

# Preview deploy (staging URL)
netlify deploy --dir=. --message "testing changes"
```

### What to change

- **Website content/styling:** Edit `index.html`
- **Chat widget behavior:** Edit `chatbot-widget.js`
- **Chat widget config** (brand, color, backend URL): Edit the `LeadQualifierConfig` block in `index.html`

### Widget config reference

```html
<script>
  window.LeadQualifierConfig = {
    botId: "bot-sales",
    serverUrl: "https://web-production-c55c3.up.railway.app",
    brandName: "SunPeak Solar",
    brandColor: "#f59e0b",
    position: "right",
  };
</script>
```

## Files

```
sunpeak-solar/
├── index.html          # Full website (HTML + CSS + widget config)
├── chatbot-widget.js   # LeadQualifier embeddable chat widget
└── README.md
```
