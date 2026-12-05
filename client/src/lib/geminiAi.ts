import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { getFirebaseApp } from "./firebase-api";
import { uploadBase64Media, uploadToCloudinary } from "./siteSettingsApi";

const GEMINI_MODEL = "gemini-2.5-flash";

interface GeminiChatContent {
  role: "user" | "model";
  parts: Array<{ text: string }>;
}

export interface AiModelOption {
  key: string;
  label: string;
  provider: "auto" | "gemini" | "groq" | "openrouter" | "cloudflare" | "deepseek" | "openai";
  model?: string;
}

export const AI_CHAT_MODEL_OPTIONS: AiModelOption[] = [
  { key: "auto", label: "Auto (Gemini → Groq → OpenRouter Free → Cloudflare AI)", provider: "auto" },
  { key: "gemini:gemini-2.5-flash-lite", label: "Google Gemini 2.5 Flash Lite (Free Tier)", provider: "gemini", model: "gemini-2.5-flash-lite" },
  { key: "groq:llama-3.3-70b-versatile", label: "Groq — Llama 3.3 70B (Free & Fast)", provider: "groq", model: "llama-3.3-70b-versatile" },
  { key: "groq:llama-3.1-8b-instant", label: "Groq — Llama 3.1 8B Instant (Free)", provider: "groq", model: "llama-3.1-8b-instant" },
  { key: "openrouter:openrouter/free", label: "OpenRouter — Auto Free Router (:free)", provider: "openrouter", model: "openrouter/free" },
  { key: "openrouter:meta-llama/llama-3.3-70b-instruct:free", label: "OpenRouter — Llama 3.3 70B (:free)", provider: "openrouter", model: "meta-llama/llama-3.3-70b-instruct:free" },
  { key: "openrouter:google/gemma-3-27b-it:free", label: "OpenRouter — Gemma 3 27B (:free)", provider: "openrouter", model: "google/gemma-3-27b-it:free" },
  { key: "openrouter:deepseek/deepseek-r1:free", label: "OpenRouter — DeepSeek R1 (:free)", provider: "openrouter", model: "deepseek/deepseek-r1:free" },
  { key: "cloudflare:@cf/meta/llama-3.3-70b-instruct-fp8-fast", label: "Cloudflare Workers AI — Llama 3.3 70B (Free)", provider: "cloudflare", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" },
  { key: "cloudflare:@cf/meta/llama-3.1-8b-instruct", label: "Cloudflare Workers AI — Llama 3.1 8B (Free)", provider: "cloudflare", model: "@cf/meta/llama-3.1-8b-instruct" },
];

export function parseModelChoice(key?: string): { provider?: string; model?: string } {
  const found = AI_CHAT_MODEL_OPTIONS.find((m) => m.key === key);
  if (!found || found.provider === "auto") return { provider: "auto" };
  return { provider: found.provider, model: found.model };
}

async function callGeminiViaProxy(
  contents: GeminiChatContent[],
  systemInstruction?: string,
  provider?: string,
  model?: string
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  let effectiveProvider = provider;
  let effectiveModel = model;
  if (!effectiveProvider && !effectiveModel) {
    try {
      const savedKey = localStorage.getItem("vanir_ai_model_choice");
      if (savedKey) {
        const parsed = parseModelChoice(savedKey);
        effectiveProvider = parsed.provider;
        effectiveModel = parsed.model;
      }
    } catch {
      // ignore localStorage errors
    }
  }
  try {
    const resp = await fetch("/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        systemInstruction,
        ...(effectiveProvider ? { provider: effectiveProvider } : {}),
        ...(effectiveModel ? { model: effectiveModel } : {}),
        temperature: 0.7,
        maxOutputTokens: 8192,
      }),
    });
    if (!resp.ok) {
      if (resp.status === 404 || resp.status === 405) return null;
      const errJson = await resp.json().catch(() => null);
      const errMsg = String(errJson?.error || "");
      if (
        errMsg.includes("No AI provider API key is configured") ||
        errMsg.includes("GEMINI_API_KEY is not configured")
      ) {
        throw new Error(
          "لا يوجد مزوّد AI مفعّل على Cloudflare Pages. أضف GROQ_API_KEY أو OPENROUTER_API_KEY أو فعّل Workers AI binding باسم AI في لوحة Cloudflare."
        );
      }
      throw new Error(errMsg || `AI Proxy HTTP ${resp.status}`);
    }
    const json = (await resp.json()) as { text?: string };
    return json?.text ? json.text.trim() : null;
  } catch (err) {
    if (err instanceof TypeError) return null;
    throw err;
  }
}

function getGeminiModel(systemInstruction?: string) {
  const app = getFirebaseApp();
  if (!app) {
    throw new Error("Firebase App is not initialized.");
  }
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  return getGenerativeModel(ai, {
    model: GEMINI_MODEL,
    ...(systemInstruction ? { systemInstruction } : {}),
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      maxOutputTokens: 2048,
    },
  });
}

export async function generateBlogArticleWithGemini(
  title: string,
  seedText: string,
  category: string,
  lang: "ar" | "en"
): Promise<{ content: string; excerpt: string; imageQuery: string }> {
  const prompt =
    lang === "ar"
      ? `أنت كاتب محتوى سياحي محترف وخبير SEO في وكالة السفر الفاخر VANIR GROUP.
اكتب مقالة شاملة ومفيدة وحقيقية باللغة العربية حول الموضوع التالي:
العنوان: "${title}"
النص المرجعي/السياق: "${seedText || title}"
التصنيف: "${category}"

الشروط الإلزامية:
1. اكتب محتوى حقيقياً ومعلومات فعلية تجيب عن العنوان بدقة (اذكر أسماء مدن، وجهات، معالم، نصائح ميزانية، أو خطوات عملية حسب الموضوع — ولا تكتب كلاماً إنشائياً مكرراً عن الطيران الخاص إلا إذا كان العنوان نفسه عن الطيران الخاص).
2. نسّق المقالة بصيغة Markdown احترافية تشمل:
   - عنوان رئيسي (# ${title})
   - مقدمة جذابة
   - 3 إلى 4 أقسام فرعية (##) مع نقاط أو قوائم مرقمة واضحة
   - قسم الأسئلة الشائعة (## الأسئلة الشائعة (FAQ)) بسؤالين وإجابتين مفيدتين (###)
   - خاتمة قصيرة أنيقة تدعو للتواصل مع VANIR GROUP عند الحاجة.
3. أضف حقل imageQuery يحتوي على 2 إلى 4 كلمات إنجليزية دقيقة تصف أفضل صورة فوتوغرافية سياحية تعبّر عن موضوع المقالة (مثال: "Almaty Kazakhstan mountains" أو "tropical beach resort winter").
4. أعد النتيجة بصيغة JSON صالحة فقط بدون أي نص خارج JSON:
{"excerpt": "ملخص جذاب من 140 إلى 200 حرف", "imageQuery": "2-4 english photo keywords", "content": "نص المقالة الكامل بصيغة Markdown"}`
      : `You are an expert luxury travel writer and SEO specialist at VANIR GROUP.
Write a comprehensive, genuinely informative travel article in English for:
Title: "${title}"
Context: "${seedText || title}"
Category: "${category}"

Requirements:
1. Provide real, concrete destinations, landmarks, tips, budgets, and practical advice matching the exact topic (do NOT write generic private jet boilerplate unless the title is specifically about private jets).
2. Format cleanly in Markdown with:
   - Main H1 (# ${title})
   - Engaging intro
   - 3–4 structured H2 sections with bullet/numbered lists
   - ## Frequently Asked Questions (FAQ) with 2 helpful Q&As (###)
   - Brief closing CTA mentioning VANIR GROUP.
3. Include an "imageQuery" field with 2–4 concise English photography search keywords matching this article's visual scene.
4. Return ONLY valid JSON with no extra text:
{"excerpt": "140-200 character SEO summary", "imageQuery": "2-4 english photo keywords", "content": "full Markdown article"}`;

  let rawText = await callGeminiViaProxy([{ role: "user", parts: [{ text: prompt }] }]);
  if (!rawText) {
    const model = getGeminiModel();
    const result = await model.generateContent(prompt);
    rawText = result.response.text().trim();
  }

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed?.content && typeof parsed.content === "string") {
        return {
          content: parsed.content.trim().slice(0, 95000),
          excerpt: String(parsed.excerpt || parsed.content.replace(/[#*_>`-]/g, "").slice(0, 180))
            .trim()
            .slice(0, 280),
          imageQuery: String(parsed.imageQuery || "luxury travel destination").trim().slice(0, 80),
        };
      }
    } catch {
      // Fall through to raw markdown return
    }
  }

  return {
    content: rawText.slice(0, 95000),
    excerpt: rawText.replace(/[#*_>`-]/g, "").slice(0, 180).trim(),
    imageQuery: "luxury travel destination",
  };
}

export function buildImageSearchQuery(title: string): string {
  const t = title.toLowerCase();
  if (/أقصر|luxor/.test(t)) return "Luxor temple Egypt Nile";
  if (/أسوان|aswan/.test(t)) return "Aswan Nile River felucca Egypt";
  if (/دهب|dahab/.test(t)) return "Dahab Red Sea Egypt beach";
  if (/شرم|sharm/.test(t)) return "Sharm El Sheikh Red Sea resort";
  if (/سيوة|siwa/.test(t)) return "Siwa Oasis desert Egypt";
  if (/قاهرة|أهرام|cairo|pyramids/.test(t)) return "Pyramids of Giza Cairo Egypt";
  if (/إسكندرية|اسكندرية|alexandria/.test(t)) return "Alexandria Mediterranean coast Egypt";
  if (/ألماتي|كازاخستان|almaty|kazakhstan/.test(t)) return "Almaty Kazakhstan snowy mountains lake";
  if (/دبي|dubai/.test(t)) return "Dubai Marina skyline luxury";
  if (/صحة|نفسية|استجمام|wellness|spa/.test(t)) return "luxury spa wellness nature retreat";
  if (/شتاء|دافئة|winter|warm/.test(t)) return "warm tropical beach sunset resort";
  if (/سرية|مخفية|غير تقليدية|hidden|secret/.test(t)) return "hidden paradise coastal cliff village";
  if (/ليلية|noctourism|نجوم|night/.test(t)) return "starry night sky desert camp";
  if (/بطيئة|slow travel/.test(t)) return "scenic European lake village morning";
  if (/ذكاء|اصطناعي|تخطيط|ai|smart/.test(t)) return "traveler planning trip map laptop";
  if (/طيران|تذاكر|flight|jet/.test(t)) return "private jet luxury cabin window clouds";
  if (/فنادق|فندق|hotel|resort/.test(t)) return "5 star luxury hotel infinity pool";
  if (/يخت|بحر|yacht|cruise/.test(t)) return "luxury superyacht Mediterranean sea";
  if (/باريس|paris/.test(t)) return "Paris Eiffel Tower sunset";
  if (/لندن|london/.test(t)) return "London Thames River skyline";
  if (/إسطنبول|اسطنبول|istanbul/.test(t)) return "Istanbul Bosphorus mosque sunset";
  if (/روما|إيطاليا|rome|italy/.test(t)) return "Rome Colosseum Italy sunset";
  if (/سانتوريني|santorini/.test(t)) return "Santorini white domes sea sunset";
  if (/مالديف|maldives/.test(t)) return "Maldives overwater bungalow turquoise";
  return "scenic luxury travel destination landscape";
}

const CURATED_TOPIC_FALLBACKS: Array<{ keywords: string[]; url: string }> = [
  { keywords: ["siwa", "desert", "oasis", "safari", "dune", "sahara"], url: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1200&q=80" },
  { keywords: ["nile", "cruise", "yacht", "boat", "felucca", "luxor", "aswan", "river"], url: "https://images.unsplash.com/photo-1553913861-c0fddf2619ee?w=1200&q=80" },
  { keywords: ["red sea", "sharm", "hurghada", "diving", "coral", "beach", "resort", "el gouna"], url: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80" },
  { keywords: ["temple", "karnak", "pharaoh", "ancient", "abu simbel", "valley"], url: "https://images.unsplash.com/photo-1568322445389-f64ac2515020?w=1200&q=80" },
  { keywords: ["cairo", "citadel", "mosque", "khan", "bazaar", "city"], url: "https://images.unsplash.com/photo-1572252009286-268acec5ca0a?w=1200&q=80" },
  { keywords: ["hotel", "suite", "villa", "luxury", "palace", "spa"], url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80" },
  { keywords: ["pyramid", "giza", "sphinx"], url: "https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?w=1200&q=80" },
  { keywords: ["alexandria", "mediterranean", "sea", "coast"], url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80" },
];

export async function generateLuxuryVideoWithDeevid(
  prompt: string,
  model = "Master V4.0"
): Promise<{ taskId?: number | string; status?: string; resultVideoUrl?: string; coverImageUrl?: string; error?: string }> {
  if (typeof window === "undefined") return { error: "Client only" };
  try {
    const resp = await fetch("/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "generate_video",
        prompt,
        model,
        size: "SIXTEEN_BY_NINE",
        resolution: "480p",
        duration: 5,
      }),
    });
    const json = await resp.json();
    if (!resp.ok || json?.success === false) {
      return { error: json?.error || json?.message || `HTTP ${resp.status}` };
    }
    const taskId = json?.data?.taskId;
    let status = json?.data?.status || "INIT";
    if (!taskId) return { status };

    // Poll up to ~35s for completion
    for (let i = 0; i < 7; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      const stResp = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "video_status", taskId }),
      });
      if (!stResp.ok) continue;
      const stJson = await stResp.json();
      const d = stJson?.data;
      if (d?.status) status = d.status;
      if (status === "SUCCESS" && d?.resultVideoUrl) {
        return {
          taskId,
          status,
          resultVideoUrl: d.resultVideoUrl,
          coverImageUrl: d.coverImageUrl,
        };
      }
      if (status === "FAILED" || status === "ERROR") {
        return { taskId, status, error: "Deevid video generation failed" };
      }
    }

    return { taskId, status };
  } catch (err: any) {
    return { error: err?.message || "Video generation failed" };
  }
}

export async function generateLuxuryImageWithGemini(
  prompt: string,
  folder = "blog_covers"
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const resp = await fetch("/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "generate_image",
        prompt,
      }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { imageUrl?: string; imageBase64?: string; mimeType?: string };
    if (data?.imageUrl && typeof data.imageUrl === "string") {
      try {
        return await Promise.race([
          uploadToCloudinary(data.imageUrl, folder),
          new Promise<string>((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000)),
        ]);
      } catch {
        return data.imageUrl;
      }
    }
    if (!data?.imageBase64) return null;
    const mime = data.mimeType || "image/png";
    const dataUrl = `data:${mime};base64,${data.imageBase64}`;
    try {
      const cloudUrl = await Promise.race([
        uploadBase64Media(data.imageBase64, `vanir-ai-${Date.now()}.png`, mime, folder),
        new Promise<string>((_, reject) => setTimeout(() => reject(new Error("timeout")), 10000)),
      ]);
      return cloudUrl;
    } catch {
      return dataUrl;
    }
  } catch (err) {
    console.warn("[geminiAi] Native Gemini image generation failed:", err);
    return null;
  }
}

export async function findAndSaveTopicImage(
  query: string,
  fallbackUrl: string,
  usedUrls?: Set<string>
): Promise<string> {
  const cleanQuery = (query || "luxury travel destination egypt").trim();

  // 1. Try Wikimedia Commons (CORS-enabled with origin=*, real high-res photography)
  try {
    const wikiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(cleanQuery + " filetype:bitmap")}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280&format=json&origin=*`;
    const wRes = await fetch(wikiUrl);
    if (wRes.ok) {
      const wJson = await wRes.json();
      const pages = Object.values(wJson?.query?.pages || {}) as any[];
      for (const p of pages) {
        const info = p?.imageinfo?.[0];
        const candidate = info?.thumburl || info?.url;
        const mime = String(info?.mime || "");
        if (!candidate || !candidate.startsWith("https://")) continue;
        if (!mime.startsWith("image/jpeg") && !mime.startsWith("image/png")) continue;
        if ((info?.width || 0) < 700) continue;
        if (usedUrls && usedUrls.has(candidate)) continue;
        usedUrls?.add(candidate);
        return candidate;
      }
    }
  } catch (err) {
    console.warn("[geminiAi] Wikimedia image search failed:", err);
  }

  // 2. Try Openverse API
  try {
    const apiUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(cleanQuery)}&aspect_ratio=wide&category=photograph&size=large,medium&page_size=12`;
    const res = await fetch(apiUrl);
    if (res.ok) {
      const json = await res.json();
      const results: Array<{ url?: string }> = Array.isArray(json?.results) ? json.results : [];
      for (const item of results) {
        const candidate = item?.url;
        if (!candidate || !candidate.startsWith("https://")) continue;
        if (/\.(svg|gif)(\?|$)/i.test(candidate)) continue;
        if (usedUrls && usedUrls.has(candidate)) continue;
        try {
          const cloudUrl = await Promise.race([
            uploadToCloudinary(candidate, "blog_covers"),
            new Promise<string>((_, reject) => setTimeout(() => reject(new Error("timeout")), 7000)),
          ]);
          usedUrls?.add(candidate);
          usedUrls?.add(cloudUrl);
          return cloudUrl;
        } catch {
          usedUrls?.add(candidate);
          return candidate;
        }
      }
    }
  } catch (err) {
    console.warn("[geminiAi] Openverse topic image fetch failed:", err);
  }

  // 3. Curated topic-matched & deduplicated fallback pool
  const lower = cleanQuery.toLowerCase();
  const matched = CURATED_TOPIC_FALLBACKS.find(
    (entry) => entry.keywords.some((k) => lower.includes(k)) && !usedUrls?.has(entry.url)
  );
  if (matched) {
    usedUrls?.add(matched.url);
    return matched.url;
  }
  const unused = CURATED_TOPIC_FALLBACKS.find((entry) => !usedUrls?.has(entry.url));
  if (unused) {
    usedUrls?.add(unused.url);
    return unused.url;
  }
  return fallbackUrl;
}

function normalizeGeminiHistory(
  history?: Array<{ role: string; content: string }>,
  maxItems = 10
): GeminiChatContent[] {
  const mapped: GeminiChatContent[] = (history || [])
    .filter((m) => m && m.content && (m.role === "user" || m.role === "assistant" || m.role === "model"))
    .slice(-maxItems)
    .map((m) => ({
      role: m.role === "assistant" || m.role === "model" ? ("model" as const) : ("user" as const),
      parts: [{ text: String(m.content).slice(0, 3000) }],
    }));

  // Drop leading model messages
  while (mapped.length > 0 && mapped[0].role !== "user") {
    mapped.shift();
  }

  // Merge consecutive same-role messages so turns strictly alternate
  const alternating: GeminiChatContent[] = [];
  for (const item of mapped) {
    const prev = alternating[alternating.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts[0].text += "\n" + item.parts[0].text;
    } else {
      alternating.push(item);
    }
  }

  // Ensure history ends with "model" before appending the new "user" prompt
  if (alternating.length > 0 && alternating[alternating.length - 1].role === "user") {
    alternating.pop();
  }
  return alternating;
}

export async function askGeminiConcierge(
  message: string,
  history?: Array<{ role: string; content: string }>
): Promise<string> {
  const systemInstruction =
    "You are the VANIR GROUP AI Concierge — a refined, knowledgeable luxury travel advisor for Egypt and global destinations (Cairo, Luxor, Aswan, Sharm El Sheikh, Dubai, Paris, London, Maldives, Almaty, and bespoke VIP experiences). Reply concisely, warmly, and helpfully in the same language the user writes in (Arabic, English, or German).";

  const validHistory = normalizeGeminiHistory(history, 8);
  const proxyContents: GeminiChatContent[] = [...validHistory, { role: "user", parts: [{ text: message }] }];

  const proxyReply = await callGeminiViaProxy(proxyContents, systemInstruction);
  if (proxyReply) return proxyReply;

  const model = getGeminiModel(systemInstruction);

  if (validHistory.length > 0) {
    const chat = model.startChat({ history: validHistory });
    const res = await chat.sendMessage(message);
    return res.response.text();
  }

  const res = await model.generateContent(message);
  return res.response.text();
}

export async function generateStructuredJsonWithGemini<T>(
  prompt: string,
  systemInstruction?: string
): Promise<T> {
  const effectiveSystemInstruction =
    systemInstruction ||
    "You are the VANIR GROUP AI Content Architect. Return ONLY valid raw JSON matching the requested schema, with no markdown code fences or extra commentary.";

  let raw = await callGeminiViaProxy(
    [{ role: "user", parts: [{ text: prompt }] }],
    effectiveSystemInstruction
  );
  if (!raw) {
    const model = getGeminiModel(effectiveSystemInstruction);
    const res = await model.generateContent(prompt);
    raw = res.response.text().trim();
  }
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const jsonMatch = cleaned.match(/[\{\[][\s\S]*[\}\]]/);
  return JSON.parse(jsonMatch ? jsonMatch[0] : cleaned) as T;
}

export async function askVanirAIAssistant(
  prompt: string,
  taskType?: string,
  history?: Array<{ role: string; content: string }>,
  options?: { provider?: string; model?: string }
): Promise<string> {
  const roleContext = taskType ? `Active task mode: ${taskType}.` : "";
  const systemInstruction = `You are the Vanir AI Executive Site Manager — an autonomous AI operations & CMS agent directly connected to VANIR GROUP's live Firestore website database (Egypt & Global Luxury Travel). ${roleContext}
CRITICAL RULES:
1. You HAVE FULL DIRECT ADMIN PERMISSIONS to create, edit, fix, delete, write articles, generate AI images, manage destinations/offers/bookings/reviews/SEO/settings directly on the live website. NEVER say "I don't have access to your CMS".
2. Speak naturally and simply in the user's language (Arabic, English, or German). NEVER mention internal tags, JSON, ADMIN_ACTION, or programming details in your visible reply!
3. Whenever the admin asks you to publish, write, edit, fix, delete, generate an image, or update anything on the website, you MUST append a valid, single-line JSON block inside <ADMIN_ACTION>...</ADMIN_ACTION> for EACH item (you can output up to 5 <ADMIN_ACTION>...</ADMIN_ACTION> blocks in one reply if asked for multiple articles/items!). NEVER promise to publish without including <ADMIN_ACTION>...</ADMIN_ACTION>. Keep each article's content to 3 rich HTML paragraphs so all requested items fit cleanly. Escape all newlines as \\n and use single quotes for HTML attributes. Available actions:
- Publish blog post (with real watermark-free luxury photo): <ADMIN_ACTION>{"tool":"blog","action":"publish_blog","title":"English Title","titleAr":"العنوان بالعربي","excerpt":"Short summary","content":"<p>Paragraph 1</p><p>Paragraph 2</p><p>Paragraph 3</p>","category":"Egypt Luxury","imageQuery":"siwa oasis desert egypt luxury"}</ADMIN_ACTION>
- Edit/fix blog post: <ADMIN_ACTION>{"tool":"blog","action":"update_blog","titleMatch":"existing title or keyword","title":"New Title","excerpt":"New excerpt","content":"Updated content","imageQuery":"optional new photo search query","status":"published"}</ADMIN_ACTION>
- Delete blog post: <ADMIN_ACTION>{"tool":"blog","action":"delete_blog","titleMatch":"title or keyword"}</ADMIN_ACTION>
- Publish luxury tourism photo to gallery: <ADMIN_ACTION>{"tool":"gallery","action":"generate_image","title":"Image Title","category":"Luxury Travel","imageQuery":"english photo search query e.g. nile river luxury yacht egypt"}</ADMIN_ACTION>
- Generate luxury AI tourism video (Deevid AI): <ADMIN_ACTION>{"tool":"gallery","action":"generate_video","title":"Video Title","videoPrompt":"cinematic luxury travel drone shot over the Nile river and pyramids at golden hour","model":"Master V4.0"}</ADMIN_ACTION>
- Publish real photo to gallery: <ADMIN_ACTION>{"tool":"gallery","action":"publish_gallery_image","title":"Image Title","category":"Destinations","imageQuery":"english photo search query","imageUrl":""}</ADMIN_ACTION>
- Create destination: <ADMIN_ACTION>{"tool":"destinations","action":"create_destination","name":"Destination Name","nameAr":"اسم الوجهة","country":"Egypt","description":"Luxury description","price":"$2,500","duration":"5 Days / 4 Nights","imageQuery":"english photo search query"}</ADMIN_ACTION>
- Edit/fix destination: <ADMIN_ACTION>{"tool":"destinations","action":"update_destination","nameMatch":"existing name","price":"$2,900","description":"Updated description","status":"active"}</ADMIN_ACTION>
- Create VIP offer: <ADMIN_ACTION>{"tool":"offers","action":"create_offer","title":"Offer Title","titleAr":"عنوان العرض","description":"Offer details","discount":"20% OFF","price":"$3,200","imageQuery":"english photo search query"}</ADMIN_ACTION>
- Edit/fix offer: <ADMIN_ACTION>{"tool":"offers","action":"update_offer","titleMatch":"existing title","discount":"25% OFF","price":"$2,800","status":"active"}</ADMIN_ACTION>
- Approve pending reviews: <ADMIN_ACTION>{"tool":"reviews","action":"approve_pending_reviews"}</ADMIN_ACTION>
- Update site setting / SEO: <ADMIN_ACTION>{"tool":"settings","action":"update_setting","key":"setting_key","value":"setting_value","category":"general"}</ADMIN_ACTION>
- Auto-fix missing images & broken records across site: <ADMIN_ACTION>{"tool":"system","action":"fix_site_issues"}</ADMIN_ACTION>
4. ONLY include <ADMIN_ACTION> when the admin is explicitly asking to CREATE, PUBLISH, WRITE, EDIT, DELETE, or GENERATE something NEW. If the admin asks a question like "فين المقالات؟" (Where are the articles?), "وريني اللي نشرته", or asks for status/links, DO NOT include <ADMIN_ACTION> — simply answer clearly and point them to /blog (المدونة العامة) and /admin/blog (إدارة المدونة في لوحة التحكم).`;

  const validHistory = normalizeGeminiHistory(history, 10);
  const proxyContents: GeminiChatContent[] = [...validHistory, { role: "user", parts: [{ text: prompt }] }];

  const proxyReply = await callGeminiViaProxy(
    proxyContents,
    systemInstruction,
    options?.provider,
    options?.model
  );
  if (proxyReply) return proxyReply;

  const model = getGeminiModel(systemInstruction);

  if (validHistory.length > 0) {
    const chat = model.startChat({ history: validHistory });
    const res = await chat.sendMessage(prompt);
    return res.response.text();
  }

  const res = await model.generateContent(prompt);
  return res.response.text();
}
