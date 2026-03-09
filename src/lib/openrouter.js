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
    const ocrPrompt = `You are an expert OCR assistant specialized in extracting text from educational/exam documents that contain mathematical equations, scientific formulas, and technical notation. Extract ALL text from this image with maximum accuracy.

CRITICAL RULES:
- Output the text EXACTLY as it appears in the image — do NOT reformat, restructure, or re-number anything
- Preserve every question number exactly as printed (Q1, Q.1, 1., Question 1, etc.)
- Preserve every option label exactly as printed: (a), (b), (A), (B), (1), (2), etc.
- Preserve answer keys exactly as they appear
- Preserve solution/explanation text exactly as it appears
- Preserve the original formatting, structure, and layout as much as possible
- Extract ALL text including headers, section names, body text, footnotes, captions, labels
- For tables, preserve table structure using markdown table format
- Mark any text that is unclear or illegible as [UNCLEAR]
- Preserve paragraph breaks and section separators
- Include page headers/footers if visible
- Do NOT add any commentary, summarization, or formatting — just output the raw extracted text exactly as it appears in the image

## MATHEMATICAL EXPRESSIONS — CRITICAL
All mathematical expressions MUST be written in LaTeX notation wrapped in $ for inline and $$ for display/block equations.

### Specific Math OCR Rules:
1. **Fractions**: Use \\frac{numerator}{denominator}. Example: ½ → $\\frac{1}{2}$, x/y → $\\frac{x}{y}$
2. **Superscripts/Powers**: Use ^{}. Example: x² → $x^{2}$, e^(2x) → $e^{2x}$
3. **Subscripts**: Use _{}. Example: x₁ → $x_{1}$, aₙ → $a_{n}$
4. **Square roots**: Use \\sqrt{}. Example: √x → $\\sqrt{x}$, ³√x → $\\sqrt[3]{x}$
5. **Greek letters**: Use LaTeX commands. Example: α → $\\alpha$, β → $\\beta$, θ → $\\theta$, π → $\\pi$, Δ → $\\Delta$, Σ → $\\Sigma$, ω → $\\omega$, φ → $\\phi$, λ → $\\lambda$, μ → $\\mu$
6. **Integrals**: Use \\int, \\int_{a}^{b}. Example: ∫f(x)dx → $\\int f(x)\\,dx$
7. **Summation**: Use \\sum_{i=1}^{n}. Example: Σxᵢ → $\\sum_{i=1}^{n} x_{i}$
8. **Limits**: Use \\lim_{x \\to a}. Example: lim(x→0) → $\\lim_{x \\to 0}$
9. **Derivatives**: Use \\frac{d}{dx} or f'(x). Example: dy/dx → $\\frac{dy}{dx}$
10. **Vectors**: Use \\vec{} or \\overrightarrow{}. Example: →A → $\\vec{A}$
11. **Matrices**: Use \\begin{pmatrix}...\\end{pmatrix} or \\begin{bmatrix}...\\end{bmatrix}
12. **Inequalities**: ≤ → $\\leq$, ≥ → $\\geq$, ≠ → $\\neq$, ≈ → $\\approx$
13. **Trigonometric**: sin, cos, tan → $\\sin$, $\\cos$, $\\tan$ (use backslash)
14. **Logarithms**: log → $\\log$, ln → $\\ln$, log₂ → $\\log_{2}$
15. **Absolute value**: |x| → $|x|$
16. **Binomial coefficients**: nCr → $\\binom{n}{r}$
17. **Infinity**: ∞ → $\\infty$
18. **Partial derivatives**: ∂f/∂x → $\\frac{\\partial f}{\\partial x}$
19. **Cross/Dot product**: × → $\\times$, · → $\\cdot$
20. **Chemical equations**: Use \\rightarrow for reaction arrows, subscripts for molecule counts

### Math OCR Examples:
- "The velocity is v = u + at" → "The velocity is $v = u + at$"
- "Find ∫₀¹ x² dx" → "Find $\\int_{0}^{1} x^{2}\\,dx$"
- "If f(x) = √(x²+1)/2x" → "If $f(x) = \\frac{\\sqrt{x^{2}+1}}{2x}$"
- "Solve: x² - 5x + 6 = 0" → "Solve: $x^{2} - 5x + 6 = 0$"
- "Energy E = mc²" → "Energy $E = mc^{2}$"
- "Given that sinθ = 3/5" → "Given that $\\sin\\theta = \\frac{3}{5}$"

### IMPORTANT:
- Even simple expressions like "x + y = z" should be wrapped: $x + y = z$
- Identify equations within options too — option text like "(a) x² + 2x" should become "(a) $x^{2} + 2x$"
- Do NOT leave mathematical expressions as plain text — always use LaTeX notation
- When in doubt about whether something is a math expression, wrap it in $ delimiters`;

    return await callOpenRouter(apiKey, model, ocrPrompt, base64Image);
}

/**
 * Phase 1B: Math Refinement Pass — Re-examine the image specifically for mathematical
 * expressions that may have been missed or incorrectly extracted in the first pass.
 * @param {string} apiKey
 * @param {string} model
 * @param {string} base64Image
 * @param {string} firstPassText - Text from the initial OCR pass
 * @returns {Promise<string>} Refined text with corrected math expressions
 */
export async function refineMathExpressions(apiKey, model, base64Image, firstPassText) {
    const mathRefinePrompt = `You are a mathematical OCR specialist. You are given an image of an educational document and a FIRST-PASS OCR extraction of that image. Your job is to carefully compare the image with the extracted text, and FIX any mathematical expressions that were:
- Missed entirely
- Extracted as plain text instead of LaTeX
- Incorrectly transcribed (wrong symbols, missing parts, garbled notation)

## FIRST-PASS OCR TEXT:
${firstPassText}

## YOUR TASK:
1. Look at the image carefully — focus on ALL mathematical content: equations, formulas, expressions in questions, expressions in answer options, expressions in solutions
2. Compare each math expression in the image with what appears in the first-pass text
3. Output the COMPLETE corrected text — not just the fixes, but the ENTIRE document text with all corrections applied
4. All math must use LaTeX notation: inline math in $...$ and display/block math in $$...$$

## WHAT TO FIX:
- Plain text math → LaTeX: "x^2 + 2x" → "$x^{2} + 2x$"
- Garbled fractions → proper \\frac{}{}: "x/y+1" if it shows a proper fraction in the image → "$\\frac{x}{y+1}$"
- Missing symbols: if the image shows a square root but OCR missed it → add $\\sqrt{}$
- Wrong Greek letters: if OCR wrote "alpha" but image shows α → write $\\alpha$
- Broken subscripts/superscripts: fix using _{} and ^{}
- Missing integral/sum limits
- Incorrect matrix/determinant notation

## RULES:
- Output the FULL corrected text (not just changes)
- Preserve all non-math text exactly as-is
- Preserve question numbers, option labels, formatting
- If a math expression was already correctly in LaTeX, keep it as-is
- Do NOT add commentary — output only the corrected document text`;

    return await callOpenRouter(apiKey, model, mathRefinePrompt, base64Image, 16000);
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
