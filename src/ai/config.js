import dotenv from 'dotenv';
dotenv.config();

const primaryGeminiModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export const config = {
  geminiApiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  geminiApiUrl: process.env.GEMINI_API_URL || '',
  modelName: primaryGeminiModel,
  geminiModels: Array.from(
    new Set([
      primaryGeminiModel,
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-flash-latest',
    ])
  ),
  ollamaHost: process.env.OLLAMA_HOST || 'http://localhost:11434',
  ollamaModel: process.env.OLLAMA_MODEL || 'granite4.2:3b',
  preferOllama: process.env.PREFER_OLLAMA !== 'false',
};
