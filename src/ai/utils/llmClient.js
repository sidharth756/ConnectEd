import { config } from '../config.js';

let lastLlmSource = null;

/**
 * Returns the provider and model name used by the most recent successful LLM call.
 */
export function getLastLlmSource() {
  return lastLlmSource;
}

function buildGeminiEndpoints(apiKey) {
  const endpoints = [];
  if (config.geminiApiUrl) {
    const base = config.geminiApiUrl.trim();
    const url = base.endsWith('key=') ? `${base}${apiKey}` : `${base}${base.includes('?') ? '&' : '?'}key=${apiKey}`;
    endpoints.push({ model: config.modelName, url });
  }
  const models = config.geminiModels?.length ? config.geminiModels : [config.modelName];
  for (const model of models) {
    endpoints.push({
      model,
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    });
  }
  return endpoints;
}

/**
 * Call Gemini REST API across configured endpoint/models with optional JSON mode.
 */
async function callGemini(prompt, { jsonMode = false, temperature = 0.2 } = {}) {
  const apiKey = config.geminiApiKey;
  if (!apiKey) return null;

  const generationConfig = jsonMode
    ? { responseMimeType: 'application/json', temperature }
    : { temperature };

  const requestBody = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig,
  };

  for (const { model, url } of buildGeminiEndpoints(apiKey)) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.warn(`[AI Engine] Gemini (${model}) failed (${response.status}):`, errorText.slice(0, 200));
        continue;
      }

      const data = await response.json();
      const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (candidateText && candidateText.trim()) {
        lastLlmSource = { provider: 'gemini', model };
        console.log(`[AI Engine] Successfully generated response via Gemini (${model})`);
        return candidateText.trim();
      }
    } catch (err) {
      console.warn(`[AI Engine] Gemini (${model}) exception:`, err.message);
    }
  }

  return null;
}

/**
 * Attempt to query local Ollama instance.
 */
async function tryOllamaGenerate(prompt, schema) {
  try {
    const host = config.ollamaHost || 'http://localhost:11434';
    const model = config.ollamaModel || 'granite4.2:3b';

    const response = await fetch(`${host}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        format: 'json',
        stream: false,
        options: { temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.response) {
        const parsedData = JSON.parse(data.response);
        lastLlmSource = { provider: 'ollama', model };
        console.log(`[AI Engine] Successfully generated RAG response via Local Ollama (${model})`);
        if (schema && typeof schema.parse === 'function') {
          return schema.parse(parsedData);
        }
        return parsedData;
      }
    }
  } catch (e) {
    // Ollama server offline or model loading timeout
  }
  return null;
}

/**
 * Call Local Ollama or Gemini API with structured JSON response.
 */
export async function generateStructuredJson(prompt, schema) {
  if (config.preferOllama) {
    const ollamaResult = await tryOllamaGenerate(prompt, schema);
    if (ollamaResult) return ollamaResult;
  }

  if (!config.geminiApiKey) {
    console.warn('[AI Engine] Operating in local offline vector fallback mode.');
    return null;
  }

  try {
    const candidateText = await callGemini(prompt, { jsonMode: true, temperature: 0.2 });
    if (!candidateText) return null;

    const parsedData = JSON.parse(candidateText);
    if (schema && typeof schema.parse === 'function') {
      return schema.parse(parsedData);
    }
    return parsedData;
  } catch (error) {
    console.error('[AI Engine] Exception parsing structured JSON from Gemini:', error.message);
    return null;
  }
}

/**
 * Generate free-form natural language text via Local Ollama or Gemini.
 */
export async function generateText(prompt) {
  if (config.preferOllama) {
    try {
      const host = config.ollamaHost || 'http://localhost:11434';
      const model = config.ollamaModel || 'granite4.2:3b';

      const response = await fetch(`${host}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
          options: { temperature: 0.4 },
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.response && data.response.trim()) {
          lastLlmSource = { provider: 'ollama', model };
          console.log(`[AI Engine] Generated natural language response via Local Ollama (${model})`);
          return data.response.trim();
        }
      }
    } catch (e) {
      console.warn('[AI Engine] Ollama generateText offline or timed out:', e.message);
    }
  }

  return callGemini(prompt, { jsonMode: false, temperature: 0.4 });
}
