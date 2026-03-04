/**
 * OpenRouter API integration for Vision LLM calls
 * 4-Phase Pipeline:
 *   Phase 1: OCR — extractTextFromImage()
 *   Phase 2: Structure Analysis — analyzeStructure()
 *   Phase 3: Question Tagging + Answer Matching — tagQuestions()
 *   Phase 4: Per-Question Validation — validateQuestion()
 *   Final: Summary Generation — generateSummary()
 */

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Available vision models for OpenRouter
 */
export const VISION_MODELS = [
    { id: 'openai/gpt-4.1', name: 'GPT-4.1', provider: 'OpenAI' },
    { id: 'openai/o4-mini', name: 'o4-mini (Reasoning)', provider: 'OpenAI' },
    { id: 'anthropic/claude-opus-4', name: 'Claude Opus 4', provider: 'Anthropic' },
    { id: 'anthropic/claude-sonnet-4', name: 'Claude Sonnet 4', provider: 'Anthropic' },
    { id: 'google/gemini-2.5-pro-preview', name: 'Gemini 2.5 Pro', provider: 'Google' },
];

// ============================================================
// PHASE 1: OCR — Extract raw text from image
// ============================================================

/**
 * @param {string} apiKey
 * @param {string} model
 * @param {string} base64Image
 * @returns {Promise<string>} Raw extracted text
 */
export async function extractTextFromImage(apiKey, model, base64Image) {
    const ocrPrompt = `You are an expert OCR assistant. Extract ALL text from this image with maximum accuracy.

CRITICAL RULES:
- Output the text EXACTLY as it appears in the image — do NOT reformat, restructure, or re-number anything
- Preserve every question number exactly as printed (Q1, Q.1, 1., Question 1, etc.)
- Preserve every option label exactly as printed: (a), (b), (A), (B), (1), (2), etc.
- Preserve answer keys exactly as they appear
- Preserve solution/explanation text exactly as it appears
- Preserve the original formatting, structure, and layout as much as possible
- Extract ALL text including headers, section names, body text, footnotes, captions, labels
- For tables, preserve table structure using markdown table format
- For mathematical expressions, use standard notation
- For chemical formulas, use proper notation (subscripts, superscripts)
- Mark any text that is unclear or illegible as [UNCLEAR]
- Preserve paragraph breaks and section separators
- Include page headers/footers if visible
- Do NOT add any commentary, summarization, or formatting — just output the raw extracted text exactly as it appears in the image`;

    return await callOpenRouter(apiKey, model, ocrPrompt, base64Image);
}

// ============================================================
// PHASE 2: Structure Analysis
// ============================================================

/**
 * @param {string} apiKey
 * @param {string} model
 * @param {string} prompt - Structure analysis prompt from questionExtractor
 * @returns {Promise<string>} JSON structure analysis
 */
export async function analyzeStructure(apiKey, model, prompt) {
    return await callOpenRouter(apiKey, model, prompt, null, 8000);
}

// ============================================================
// PHASE 3: Question Tagging + Answer Key Matching
// ============================================================

/**
 * @param {string} apiKey
 * @param {string} model
 * @param {string} prompt - Question tagging prompt from questionExtractor
 * @returns {Promise<string>} JSON question bank
 */
export async function tagQuestions(apiKey, model, prompt) {
    return await callOpenRouter(apiKey, model, prompt, null, 16000);
}

// ============================================================
// PHASE 4: Per-Question Validation
// ============================================================

/**
 * @param {string} apiKey
 * @param {string} model
 * @param {string} prompt - Per-question validation prompt from questionExtractor
 * @returns {Promise<string>} JSON validation result
 */
export async function validateQuestion(apiKey, model, prompt) {
    return await callOpenRouter(apiKey, model, prompt, null, 2000);
}

// ============================================================
// FINAL: Summary Generation
// ============================================================

/**
 * Generate a faculty-level summary report from all validation results.
 * @param {string} apiKey
 * @param {string} model
 * @param {string} prompt - Summary prompt
 * @returns {Promise<string>} Markdown summary
 */
export async function generateSummary(apiKey, model, prompt) {
    return await callOpenRouter(apiKey, model, prompt, null, 16000);
}

// ============================================================
// Core API Call
// ============================================================

/**
 * @param {string} apiKey
 * @param {string} model
 * @param {string} textContent
 * @param {string|null} imageBase64
 * @param {number} maxTokens
 * @returns {Promise<string>}
 */
async function callOpenRouter(apiKey, model, textContent, imageBase64 = null, maxTokens = 16000) {
    if (!apiKey) throw new Error('API key is required');
    if (!model) throw new Error('Model selection is required');

    const content = [{ type: 'text', text: textContent }];

    if (imageBase64) {
        content.push({
            type: 'image_url',
            image_url: {
                url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`,
            },
        });
    }

    const body = {
        model,
        messages: [{ role: 'user', content }],
        max_tokens: maxTokens,
        temperature: 0.15,
    };

    const response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://pw-samiksha.vercel.app',
            'X-Title': 'PW Samiksha - Document Review',
        },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData?.error?.message || response.statusText;

        if (response.status === 401) throw new Error('Invalid API key. Please check your OpenRouter API key.');
        if (response.status === 402) throw new Error('Insufficient credits. Please add credits to your OpenRouter account.');
        if (response.status === 429) throw new Error('Rate limit exceeded. Please wait a moment and try again.');
        if (response.status === 413) throw new Error('Payload too large. Try processing fewer pages or compressing images more.');
        throw new Error(`API Error (${response.status}): ${errorMessage}`);
    }

    const data = await response.json();
    if (!data.choices || data.choices.length === 0) {
        throw new Error('Empty response from model.');
    }

    const result = data.choices[0]?.message?.content;
    if (!result || result.trim().length === 0) {
        throw new Error('Model returned empty text. Try a different model.');
    }

    return result;
}
