/**
 * OpenRouter API integration for Vision LLM calls
 * All calls happen client-side via browser fetch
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

/**
 * Send a vision request to OpenRouter to extract text from an image
 * @param {string} apiKey - OpenRouter API key
 * @param {string} model - Model ID
 * @param {string} base64Image - Base64 encoded image (data URL)
 * @param {string} instruction - Text instruction for OCR
 * @returns {Promise<string>} - Extracted text
 */
export async function extractTextFromImage(apiKey, model, base64Image, instruction = null) {
    const ocrPrompt = instruction || `You are an expert OCR assistant. Extract ALL text from this image with maximum accuracy.

CRITICAL RULES:
- QUESTION NUMBERS ARE THE MOST IMPORTANT DATA: Always extract the exact question number as printed (e.g., Q1, Q.1, 1., Question 1, etc.). NEVER renumber or skip question numbers.
- Format each question clearly as: "Q.[original number] [question text]"
- Extract ALL options exactly as labeled: (a), (b), (c), (d) OR (A), (B), (C), (D) OR (1), (2), (3), (4)
- If answer keys exist, extract them with their exact question number mapping: "Q.[number] → [answer]"
- If solutions exist, keep them tagged with their question number: "Solution Q.[number]: ..."
- Preserve the original formatting, structure, and layout as much as possible
- Extract ALL text including headers, section names, body text, footnotes, captions, labels
- For tables, preserve table structure using markdown table format
- For mathematical expressions, use standard notation
- For chemical formulas, use proper notation (subscripts, superscripts)
- Mark any text that is unclear or illegible as [UNCLEAR]
- Preserve paragraph breaks and section separators
- Include page headers/footers if visible
- Do NOT add any commentary or renumber anything, just output the extracted text exactly as it appears`;

    const response = await callOpenRouter(apiKey, model, ocrPrompt, base64Image);
    return response;
}

/**
 * Send extracted text for analysis/proofreading
 * @param {string} apiKey - OpenRouter API key
 * @param {string} model - Model ID
 * @param {string} extractedText - Text to analyze
 * @param {string} masterPrompt - The analysis prompt
 * @param {object} metadata - Book metadata (exam, subject, type)
 * @returns {Promise<string>} - Analysis results
 */
export async function analyzeText(apiKey, model, extractedText, masterPrompt, metadata = {}) {
    let fullPrompt = masterPrompt;

    if (metadata.examCategory || metadata.subject || metadata.bookType) {
        fullPrompt += `\n\n--- DOCUMENT METADATA ---\n`;
        if (metadata.examCategory) fullPrompt += `Exam Category: ${metadata.examCategory}\n`;
        if (metadata.subject) fullPrompt += `Subject: ${metadata.subject}\n`;
        if (metadata.bookType) fullPrompt += `Book/Paper Type: ${metadata.bookType}\n`;
        if (metadata.bookFeatures) fullPrompt += `Book Features: ${metadata.bookFeatures}\n`;
        if (metadata.customParameters) fullPrompt += `Review Parameters: ${metadata.customParameters}\n`;
    }

    fullPrompt += `\n\n--- EXTRACTED DOCUMENT TEXT ---\n\n${extractedText}\n\n--- END OF DOCUMENT TEXT ---\n\nIMPORTANT INSTRUCTIONS FOR YOUR REVIEW:
1. When referencing ANY question in your review, you MUST use the EXACT question number as it appears in the extracted text above (e.g., "Q.6", "Question 14", "Q.21").
2. In the Error Log section, format each error as: "Q.[exact number from document] — [issue description]"
3. In the Suggested Improvements section, tie EVERY suggestion to a specific question number from the document.
4. Do NOT use generic references like "Question 1" if the document uses "Q.1" — match the original numbering format exactly.
5. If you find issues with answer keys, reference both the question number and the specific option.

Please provide your complete structured review now, following ALL the guidelines in your instructions above. Include: Review Parameters Summary with scores, Ratings Table, Detailed Review, Error Log (with exact question numbers), Suggested Improvements (with exact question numbers), and Final Faculty Summary.`;

    const response = await callOpenRouter(apiKey, model, fullPrompt);
    return response;
}

/**
 * Core OpenRouter API call
 * @param {string} apiKey
 * @param {string} model
 * @param {string} textContent - Text prompt
 * @param {string|null} imageBase64 - Optional base64 image
 * @returns {Promise<string>}
 */
async function callOpenRouter(apiKey, model, textContent, imageBase64 = null) {
    if (!apiKey) throw new Error('API key is required');
    if (!model) throw new Error('Model selection is required');

    const messages = [];
    const content = [];

    content.push({
        type: 'text',
        text: textContent,
    });

    if (imageBase64) {
        content.push({
            type: 'image_url',
            image_url: {
                url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`,
            },
        });
    }

    messages.push({
        role: 'user',
        content: content,
    });

    const body = {
        model: model,
        messages: messages,
        max_tokens: 16000,
        temperature: 0.2,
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

        if (response.status === 401) {
            throw new Error('Invalid API key. Please check your OpenRouter API key.');
        }
        if (response.status === 402) {
            throw new Error('Insufficient credits. Please add credits to your OpenRouter account.');
        }
        if (response.status === 429) {
            throw new Error('Rate limit exceeded. Please wait a moment and try again.');
        }
        if (response.status === 413) {
            throw new Error('Payload too large. Try processing fewer pages or compressing images more.');
        }

        throw new Error(`API Error (${response.status}): ${errorMessage}`);
    }

    const data = await response.json();

    if (!data.choices || data.choices.length === 0) {
        throw new Error('Empty response from model. The model may not support this type of content.');
    }

    const result = data.choices[0]?.message?.content;
    if (!result || result.trim().length === 0) {
        throw new Error('Model returned empty text. Try a different model or re-upload the document.');
    }

    return result;
}
