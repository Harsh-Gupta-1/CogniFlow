# CogniFlow

CogniFlow is an AI-powered browser extension that dynamically simplifies and restructures web pages to create a neuro-inclusive browsing experience for individuals with ADHD, Autism, and Dyslexia.

## Features
- **Dynamic Text Simplification**: Uses Groq-powered AI (Llama-3-70B) to restructure sentences, translate idioms literally, or emphasize keywords depending on the selected cognitive profile.
- **Smart DOM Patching**: Modifies page content securely via custom ID mapping instead of unstable XPaths, preserving native semantics and interactive elements.
- **Layout Clarity & Sensory Management**: Intelligently scores and trims out visually distracting CSS elements (banners, overlays) directly via the Llama layout engine.
- **Resilient AI Pipeline**: Includes a robust queueing system, rate limit throttling, and exponential backoff retry mechanisms to respect API boundaries (such as Groq's 6,000 TPM limit).

## Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)
- Google Chrome or a Chromium-based browser
- A free [Groq API Key](https://console.groq.com/) for LLM inference

## Environment Setup & Installation

1. **Clone the extension repository:**
   ```bash
   git clone https://github.com/Harsh-Gupta-1/CogniFlow.git
   cd CogniFlow
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Build the extension:**
   To generate the production bundle for the browser:
   ```bash
   npm run build
   ```
   *This command outputs the compiled JavaScript and assets into the `/dist` directory.*

## Loading the Extension in Chrome

1. Open Google Chrome.
2. Navigate to `chrome://extensions/` in your address bar.
3. Enable **Developer mode** (toggle switch in the top right corner).
4. Click on **Load unpacked**.
5. Select the `dist/` directory located inside your `CogniFlow` folder.
6. The CogniFlow extension icon will now appear in your browser toolbar!

## How to Run & Use the Extension
1. Click the CogniFlow extension icon in your browser toolbar.
2. In the setup screen, enter your personal **Groq API Key**.
3. Select your desired cognitive profile (e.g., ADHD, Autism, Dyslexia, or Custom).
4. Navigate to any complex webpage (e.g., Wikipedia or a dense news article).
5. Click **Activate CogniFlow**. The AI agents will automatically extract, analyze, and seamlessly patch the page's structure and language to match the profile.

## Technology Stack
- **Frontend/Popup UI**: React, Tailwind CSS, Vite
- **Background Logic**: Modern Vanilla JS (Service Workers, Content Scripts, Fetch API) 
- **AI Processing**: Groq inference via `llama3-70b-8192` LLMs
