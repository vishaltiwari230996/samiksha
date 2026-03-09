/**
 * Question Extractor — 4-Phase Pipeline
 * 
 * Phase 1: OCR — Extract raw text from images (handled in openrouter.js)
 * Phase 2: Structure Analysis — Identify document sections (questions zone, answer key zone, solutions zone)
 * Phase 3: Question Tagging + Answer Key Matching — Extract each question, match to its answer
 * Phase 4: Per-Question Validation — Run analysis prompt on each individual question
 */

// ============================================================
// PHASE 2: Structure Analysis Prompt
// ============================================================

/**
 * Build the prompt that asks the LLM to analyze the document structure.
 * This identifies WHERE questions are, WHERE the answer key is, WHERE solutions are, etc.
 * 
 * @param {string} rawText - Combined raw OCR text from all pages
 * @returns {string}
 */
export function buildStructureAnalysisPrompt(rawText) {
    return `You are a document structure analyzer for educational books/papers used in Indian competitive exams.

Your ONLY job is to analyze the structure/layout of the document text below and identify its sections. Do NOT extract individual questions yet.

## WHAT TO IDENTIFY

1. **Document Sections** — What zones/regions exist in this document?
   - Questions Zone (where the questions are)
   - Answer Key Zone (where answer keys are listed, if any)
   - Solutions Zone (where detailed solutions/explanations are, if any)
   - Theory/Content Zone (if there is theory/reading material before questions)
   - Instructions Zone (exam instructions, if any)
   - Any other sections (headers, footers, etc.)

2. **Question Numbering Format** — How are questions numbered?
   - e.g., "Q.1", "1.", "Question 1", "(1)", etc.
   - Are there sub-sections like Section A, Section B with separate numbering?

3. **Answer Key Format** — How are answers presented?
   - e.g., "1. (b)", "Q1 → B", table format, inline after each question, separate section at end, etc.
   - Is the answer key at the end, inline with questions, or on a separate page?

4. **Question count estimate** — Approximately how many questions are there?

5. **Question Types present** — MCQ, Numerical, Assertion-Reason, Match-the-Following, Subjective, etc.

## REQUIRED OUTPUT FORMAT
Respond with ONLY valid JSON (no markdown code fences). Follow this schema exactly:

{
  "sections": [
    {
      "type": "instructions",
      "description": "Exam instructions at the top",
      "startMarker": "First few words of this section...",
      "pageNumbers": [1]
    },
    {
      "type": "questions",
      "description": "Main question section with MCQs",
      "startMarker": "First few words...",
      "pageNumbers": [1, 2, 3],
      "estimatedQuestionCount": 30,
      "numberingFormat": "Q.1, Q.2, ...",
      "questionTypes": ["MCQ", "Assertion-Reason"]
    },
    {
      "type": "answer_key",
      "description": "Answer key table at the end",
      "startMarker": "First few words...",
      "pageNumbers": [4],
      "format": "tabular"
    },
    {
      "type": "solutions",
      "description": "Detailed solutions",
      "startMarker": "First few words...",
      "pageNumbers": [5, 6]
    }
  ],
  "documentType": "Question Paper with Answer Key",
  "estimatedTotalQuestions": 30,
  "numberingFormat": "Q.1",
  "hasAnswerKey": true,
  "answerKeyLocation": "end",
  "hasSolutions": true,
  "hasTheory": false,
  "multiSection": false,
  "sectionNames": []
}

## FIELD RULES
- "type": One of: "instructions", "questions", "answer_key", "solutions", "theory", "header", "other"
- "answerKeyLocation": One of: "end", "inline", "separate_page", "interleaved", "none"
- "multiSection": true if document has Section A / Section B / Part I / Part II etc.
- "sectionNames": List of section/part names if multiSection is true

## DOCUMENT TEXT:

${rawText}

Output ONLY the JSON. No extra text.`;
}

// ============================================================
// PHASE 3: Question Tagging + Answer Key Matching Prompt
// ============================================================

/**
 * Build the prompt that extracts every question and matches it to its answer key.
 * Uses the structure analysis from Phase 2 to guide extraction.
 * 
 * @param {string} rawText - Combined raw OCR text
 * @param {object} structure - Parsed structure from Phase 2
 * @returns {string}
 */
export function buildQuestionTaggingPrompt(rawText, structure) {
    const structureContext = JSON.stringify(structure, null, 2);

    return `You are a precise question extraction and answer-key matching engine for Indian educational books/papers.

## DOCUMENT STRUCTURE (pre-analyzed)
${structureContext}

## YOUR JOB
Using the structure analysis above as a guide:
1. Extract EVERY question from the questions zone(s)
2. Find the answer key zone and extract ALL answer mappings
3. MATCH each question to its corresponding answer from the answer key
4. If solutions/explanations exist, match those too
5. Classify each question by type and topic

## CRITICAL RULES
- Use the EXACT original question number as printed (e.g., "1", "Q.5", "17")
- DO NOT renumber or skip any question
- If the document has multiple sections (Section A, B, etc.), preserve that grouping
- Match answers from the answer key to questions by their number
- If an answer key says "1. (b)" then question 1's correctAnswer is "b"
- If answer key is inline (after each question), still extract it
- If NO answer key exists, set correctAnswer to null for all questions
- Extract ALL options exactly as written
- Identify the topic/concept EACH question tests (be specific: "Newton's Laws" not just "Physics")

## MATHEMATICAL EXPRESSIONS — CRITICAL
- ALL mathematical expressions in questionText, options, and solution fields MUST use LaTeX notation
- Inline math: wrap in $...$ (e.g., $x^{2} + 2x + 1 = 0$)
- Display math: wrap in $$...$$ (e.g., $$\\int_{0}^{1} x^{2}\\,dx$$)
- Fractions: use \\frac{}{} (e.g., $\\frac{1}{2}$)
- Greek letters: use LaTeX (e.g., $\\alpha$, $\\theta$, $\\pi$)
- Superscripts: use ^{} (e.g., $x^{2}$)
- Subscripts: use _{} (e.g., $a_{n}$)
- Square roots: use \\sqrt{} (e.g., $\\sqrt{x}$)
- Preserve the LaTeX notation from the source text if it's already in LaTeX
- If the source text has plain text math, convert it to LaTeX

## REQUIRED OUTPUT FORMAT
Respond with ONLY valid JSON (no markdown code fences). Follow this schema:

{
  "questions": [
    {
      "number": "1",
      "originalLabel": "Q.1",
      "section": "Section A",
      "type": "MCQ",
      "topic": "Kinematics - Projectile Motion",
      "questionText": "Full text of the question exactly as written...",
      "options": {
        "a": "Option A text",
        "b": "Option B text",
        "c": "Option C text",
        "d": "Option D text"
      },
      "correctAnswer": "b",
      "answerKeySource": "Answer key section, page 4",
      "solution": "Detailed solution text if available, otherwise null",
      "page": 1
    }
  ],
  "answerKeyRaw": {
    "1": "b",
    "2": "c",
    "3": "a"
  },
  "unmatchedAnswers": [],
  "unmatchedQuestions": [],
  "metadata": {
    "totalQuestions": 30,
    "totalAnswersFound": 30,
    "matchedCount": 30,
    "unmatchedCount": 0,
    "questionTypes": {"MCQ": 25, "Numerical": 3, "Assertion-Reason": 2},
    "topicsCovered": ["Kinematics", "Dynamics", "Work-Energy"],
    "sections": ["Section A", "Section B"]
  }
}

## FIELD RULES
- "number": Raw number only ("1", "5", "17")
- "originalLabel": Exactly as printed ("Q.1", "Question 5", "17.")
- "section": Section/part name if applicable, otherwise null
- "type": MCQ, Numerical, True/False, Assertion-Reason, Match-the-Following, Fill-in-the-blank, Subjective, Paragraph-based, Integer-type, Matrix-Match, Comprehension-based
- "topic": Specific concept tested (e.g., "Organic Chemistry - Aldol Condensation")
- "options": Object with a/b/c/d keys. null if no options.
- "correctAnswer": Matched answer from answer key. null if no answer key.
- "answerKeySource": Where the answer was found (e.g., "Answer key at end, page 4"). null if no answer key.
- "solution": Solution text if present. null otherwise.
- "answerKeyRaw": Complete raw answer key mapping (number → answer)
- "unmatchedAnswers": Answer key entries that couldn't be matched to a question
- "unmatchedQuestions": Questions that couldn't be matched to an answer

## DOCUMENT TEXT:

${rawText}

Output ONLY valid JSON. No extra text.`;
}

// ============================================================
// PHASE 4: Per-Question Validation Prompt Builder
// ============================================================

/**
 * Build a validation prompt for a SINGLE question.
 * This is run once per question for deep checking.
 * 
 * @param {object} question - Single question object from Phase 3
 * @param {object} metadata - Book metadata (exam, subject, type)
 * @param {string} masterPrompt - The user's analysis/review prompt
 * @returns {string}
 */
export function buildPerQuestionValidationPrompt(question, metadata, masterPrompt) {
    const metaContext = [];
    if (metadata.examCategory) metaContext.push(`Exam: ${metadata.examCategory}`);
    if (metadata.subject) metaContext.push(`Subject: ${metadata.subject}`);
    if (metadata.bookType) metaContext.push(`Book Type: ${metadata.bookType}`);

    let questionDisplay = `${question.originalLabel}`;
    if (question.section) questionDisplay += ` (${question.section})`;
    questionDisplay += ` [Type: ${question.type}] [Topic: ${question.topic}]`;
    questionDisplay += `\n\n${question.questionText}`;

    if (question.options) {
        questionDisplay += '\n';
        for (const [key, val] of Object.entries(question.options)) {
            if (val) {
                questionDisplay += `\n(${key}) ${val}`;
            }
        }
    }

    if (question.correctAnswer) {
        questionDisplay += `\n\nGiven Answer: (${question.correctAnswer})`;
        if (question.answerKeySource) {
            questionDisplay += ` [Source: ${question.answerKeySource}]`;
        }
    }

    if (question.solution) {
        questionDisplay += `\n\nGiven Solution:\n${question.solution}`;
    }

    return `You are a senior subject-matter expert reviewing a single question from an educational book for Indian competitive exams.
All mathematical expressions use LaTeX notation ($...$ for inline, $$...$$ for display). Interpret them correctly when verifying.

${metaContext.length > 0 ? `## Context\n${metaContext.join(' | ')}\n` : ''}

## Question Under Review
${questionDisplay}

## Your Task — Deep Validation of This Question

Check ALL of the following and report your findings:

### 1. Conceptual Correctness
- Is the question conceptually sound and scientifically/mathematically accurate?
- Are all facts, formulas, mechanisms, reactions, or logic steps correct?
- Does the question align with the stated topic (${question.topic})?

### 2. Answer Key Verification
${question.correctAnswer
        ? `- The given answer is **(${question.correctAnswer})**. Is this CORRECT?
- If wrong, what is the correct answer and why?
- Solve/verify the question yourself and compare with the given answer.`
        : `- No answer key provided. If you can determine the correct answer, state it.`}

### 3. Options Quality (if MCQ)
${question.options
        ? `- Are all options plausible (good distractors)?
- Is any option obviously wrong or trivially eliminable?
- Are there duplicate or overlapping options?
- Is there exactly ONE correct answer, or could multiple be correct?
- Are Options correctly labeled without typos?`
        : `- Not an MCQ, skip options check.`}

### 4. Language & Clarity
- Is the question clearly worded and unambiguous?
- Any grammatical errors, typos, or confusing phrasing?
- Is the language appropriate for the target exam (${metadata.examCategory || 'competitive exam'})?

### 5. Difficulty & Exam Alignment
- Is the difficulty level appropriate for ${metadata.examCategory || 'competitive exams'}?
- Does it match the pattern/style typically seen in this exam?

### 6. Solution Verification (if solution provided)
${question.solution
        ? `- Is the provided solution correct and complete?
- Are all steps clearly explained?
- Any errors in the solution logic or calculation?`
        : `- No solution provided.`}

## REQUIRED OUTPUT FORMAT
Respond with ONLY valid JSON:

{
  "questionNumber": "${question.number}",
  "originalLabel": "${question.originalLabel}",
  "status": "pass|fail|warning",
  "givenAnswer": ${question.correctAnswer ? `"${question.correctAnswer}"` : 'null'},
  "verifiedAnswer": "the correct answer option letter ONLY (a, b, c, or d)",
  "answerMatch": true,
  "issues": [
    {
      "severity": "error|warning|info",
      "category": "conceptual|answer_key|options|language|difficulty|solution",
      "description": "Clear description of the issue",
      "suggestion": "How to fix it"
    }
  ],
  "conceptCheck": "pass|fail",
  "optionsCheck": "pass|fail|na",
  "languageCheck": "pass|fail",
  "difficultyRating": "easy|medium|hard",
  "overallComment": "Brief 1-2 line summary of this question's quality"
}

## ANSWER MATCHING — VERY IMPORTANT
- "verifiedAnswer" must contain ONLY the option letter (a, b, c, d) — not the full option text or "(b)" format, just the letter like "b"
- "givenAnswer" is the answer from the answer key. Compare YOUR solved answer with this.
- "answerMatch": set to true if your verified answer is the SAME option letter as the given answer (case-insensitive: "b" = "B" = "(b)" = "(B)"). Set to false ONLY if they are genuinely different option letters.
- Do NOT mark answerMatch as false due to formatting differences (e.g., "b" vs "(b)" vs "B" are ALL the same answer)
- Only report an answer_key issue if the correct option letter is genuinely different from the given answer

## STATUS RULES
- "pass": No errors found, question is publication-ready
- "fail": Has critical errors (wrong answer, conceptual mistake, ambiguous wording)
- "warning": Minor issues found (typo, could be clearer, difficulty mismatch)
- "answerMatch": true if the given answer matches your verified answer, false if mismatch

Output ONLY valid JSON. No extra text.`;
}

// ============================================================
// JSON Parsing Helpers
// ============================================================

/**
 * Safely parse JSON from LLM response, handling common formatting issues.
 * @param {string} llmResponse
 * @returns {{ data: object|null, error: string|null }}
 */
export function safeParseJSON(llmResponse) {
    if (!llmResponse) {
        return { data: null, error: 'Empty response' };
    }

    let jsonStr = llmResponse.trim();

    // Remove markdown code fences if present
    jsonStr = jsonStr.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');

    // Find JSON boundaries
    const jsonStart = jsonStr.indexOf('{');
    const jsonEnd = jsonStr.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
        jsonStr = jsonStr.substring(jsonStart, jsonEnd + 1);
    }

    try {
        const data = JSON.parse(jsonStr);
        return { data, error: null };
    } catch (err) {
        return { data: null, error: `JSON parse failed: ${err.message}` };
    }
}

/**
 * Parse Phase 2 structure analysis response.
 * @param {string} llmResponse
 * @returns {{ structure: object, error: string|null }}
 */
export function parseStructureAnalysis(llmResponse) {
    const { data, error } = safeParseJSON(llmResponse);
    if (error) return { structure: null, error };

    // Normalize with defaults
    return {
        structure: {
            sections: data.sections || [],
            documentType: data.documentType || 'Unknown',
            estimatedTotalQuestions: data.estimatedTotalQuestions || 0,
            numberingFormat: data.numberingFormat || 'Unknown',
            hasAnswerKey: data.hasAnswerKey ?? false,
            answerKeyLocation: data.answerKeyLocation || 'none',
            hasSolutions: data.hasSolutions ?? false,
            hasTheory: data.hasTheory ?? false,
            multiSection: data.multiSection ?? false,
            sectionNames: data.sectionNames || [],
        },
        error: null,
    };
}

/**
 * Parse Phase 3 question tagging response.
 * @param {string} llmResponse
 * @returns {{ questions: Array, answerKeyRaw: object, metadata: object, error: string|null }}
 */
export function parseQuestionTagging(llmResponse) {
    const { data, error } = safeParseJSON(llmResponse);
    if (error) return { questions: [], answerKeyRaw: {}, metadata: {}, error };

    if (!data.questions || !Array.isArray(data.questions)) {
        return {
            questions: [],
            answerKeyRaw: data.answerKeyRaw || {},
            metadata: data.metadata || {},
            error: 'No "questions" array found in response',
        };
    }

    const questions = data.questions.map((q, idx) => ({
        number: String(q.number || idx + 1),
        originalLabel: q.originalLabel || `Q.${q.number || idx + 1}`,
        section: q.section || null,
        type: q.type || 'Unknown',
        topic: q.topic || 'Unclassified',
        questionText: q.questionText || '',
        options: q.options || null,
        correctAnswer: q.correctAnswer || null,
        answerKeySource: q.answerKeySource || null,
        solution: q.solution || null,
        page: q.page || null,
    }));

    return {
        questions,
        answerKeyRaw: data.answerKeyRaw || {},
        unmatchedAnswers: data.unmatchedAnswers || [],
        unmatchedQuestions: data.unmatchedQuestions || [],
        metadata: data.metadata || {
            totalQuestions: questions.length,
            totalAnswersFound: Object.keys(data.answerKeyRaw || {}).length,
            matchedCount: questions.filter(q => q.correctAnswer).length,
            unmatchedCount: questions.filter(q => !q.correctAnswer).length,
            questionTypes: {},
            topicsCovered: [],
            sections: [],
        },
        error: null,
    };
}

/**
 * Normalize an answer string for comparison (strip parens, whitespace, lowercase).
 * e.g. "(B)" → "b", "  a " → "a", "(d)" → "d", "Option C" → "c"
 */
function normalizeAnswer(ans) {
    if (!ans) return '';
    let s = String(ans).trim().toLowerCase();
    // Strip surrounding parentheses: (b) → b
    s = s.replace(/^\((.+)\)$/, '$1');
    // Strip trailing dot/paren: b) → b, b. → b
    s = s.replace(/[.)]+$/, '');
    // Strip leading "option" or "ans" prefix: "option b" → "b"
    s = s.replace(/^(option|ans|answer)[:\s]*/i, '');
    return s.trim();
}

/**
 * Parse Phase 4 per-question validation response.
 * Includes server-side answer match verification to prevent LLM false mismatches.
 * @param {string} llmResponse
 * @returns {{ validation: object|null, error: string|null }}
 */
export function parseQuestionValidation(llmResponse) {
    const { data, error } = safeParseJSON(llmResponse);
    if (error) return { validation: null, error };

    const givenAnswer = data.givenAnswer || null;
    const verifiedAnswer = data.verifiedAnswer || null;

    // Server-side answer match: normalize both answers and compare ourselves
    // instead of trusting the LLM's answerMatch field
    let answerMatch = data.answerMatch ?? null;
    if (givenAnswer && verifiedAnswer) {
        const normGiven = normalizeAnswer(givenAnswer);
        const normVerified = normalizeAnswer(verifiedAnswer);
        // If normalized forms match, it's NOT a mismatch regardless of what LLM said
        if (normGiven && normVerified && normGiven === normVerified) {
            answerMatch = true;
        }
    }

    // If answerMatch was corrected to true, also fix the status if it was set to fail
    // purely because of the (false) mismatch
    let status = data.status || 'warning';
    if (answerMatch === true && status === 'fail') {
        // Check if the only reason for failure was the answer mismatch
        const issues = Array.isArray(data.issues) ? data.issues : [];
        const nonAnswerIssues = issues.filter(i =>
            i.category !== 'answer_key' || !(/mismatch|incorrect|wrong answer/i.test(i.description || ''))
        );
        const hasRealErrors = nonAnswerIssues.some(i => i.severity === 'error');
        if (!hasRealErrors) {
            status = nonAnswerIssues.length > 0 ? 'warning' : 'pass';
        }
    }

    // Filter out false mismatch issues from the issues array
    let issues = Array.isArray(data.issues) ? data.issues : [];
    if (answerMatch === true) {
        issues = issues.filter(i => {
            if (i.category === 'answer_key' && /mismatch|does not match/i.test(i.description || '')) {
                return false;
            }
            return true;
        });
    }

    return {
        validation: {
            questionNumber: data.questionNumber || '',
            originalLabel: data.originalLabel || '',
            status,
            givenAnswer,
            verifiedAnswer,
            answerMatch,
            issues,
            conceptCheck: data.conceptCheck || 'pass',
            optionsCheck: data.optionsCheck || 'na',
            languageCheck: data.languageCheck || 'pass',
            difficultyRating: data.difficultyRating || 'medium',
            overallComment: data.overallComment || '',
        },
        error: null,
    };
}

// ============================================================
// Display Formatters
// ============================================================

/**
 * Format the question bank for display (human-readable summary in TextViewer).
 * @param {Array} questions - Array of question objects from Phase 3
 * @param {object} metadata - Metadata from Phase 3
 * @returns {string}
 */
export function formatQuestionBankForDisplay(questions, metadata) {
    let output = `📊 QUESTION BANK — ${questions.length} Questions Found\n`;
    output += `${'═'.repeat(50)}\n`;

    if (metadata?.totalAnswersFound) {
        output += `Answer Keys Found: ${metadata.totalAnswersFound} | Matched: ${metadata.matchedCount || 0} | Unmatched: ${metadata.unmatchedCount || 0}\n`;
    }
    if (metadata?.questionTypes && Object.keys(metadata.questionTypes).length > 0) {
        output += `Types: ${Object.entries(metadata.questionTypes).map(([t, c]) => `${t}(${c})`).join(' | ')}\n`;
    }
    if (metadata?.topicsCovered && metadata.topicsCovered.length > 0) {
        output += `Topics: ${metadata.topicsCovered.join(', ')}\n`;
    }
    output += `${'═'.repeat(50)}\n\n`;

    for (const q of questions) {
        const status = q.correctAnswer ? '✔' : '?';
        output += `${status} ${q.originalLabel}  [${q.type}] [${q.topic}]${q.section ? ` {${q.section}}` : ''}${q.page ? ` pg.${q.page}` : ''}\n`;
        output += `  ${q.questionText.substring(0, 150)}${q.questionText.length > 150 ? '...' : ''}\n`;

        if (q.options) {
            for (const [key, val] of Object.entries(q.options)) {
                if (val) {
                    const marker = q.correctAnswer && q.correctAnswer.toLowerCase() === key.toLowerCase() ? ' ← ✔' : '';
                    output += `    (${key}) ${val}${marker}\n`;
                }
            }
        }
        if (q.correctAnswer) {
            output += `    ➤ Answer: (${q.correctAnswer})${q.answerKeySource ? ` [${q.answerKeySource}]` : ''}\n`;
        }
        output += '\n';
    }

    return output;
}

/**
 * Format a single question for the per-question analysis prompt.
 * @param {object} question
 * @returns {string}
 */
export function formatSingleQuestion(question) {
    let output = `${question.originalLabel}`;
    if (question.section) output += ` (${question.section})`;
    output += ` [${question.type}] [${question.topic}]\n`;
    output += question.questionText;

    if (question.options) {
        output += '\n';
        for (const [key, val] of Object.entries(question.options)) {
            if (val) output += `(${key}) ${val}\n`;
        }
    }

    if (question.correctAnswer) {
        output += `Answer: (${question.correctAnswer})\n`;
    }

    if (question.solution) {
        output += `Solution: ${question.solution}\n`;
    }

    return output;
}

/**
 * Build validation summary from array of per-question validation results.
 * @param {Array} validations - Array of { question, validation } objects
 * @returns {object} Summary stats
 */
export function buildValidationSummary(validations) {
    const total = validations.length;
    const passed = validations.filter(v => v.validation?.status === 'pass').length;
    const failed = validations.filter(v => v.validation?.status === 'fail').length;
    const warnings = validations.filter(v => v.validation?.status === 'warning').length;
    const errors = validations.filter(v => v.error).length;

    const answerMismatches = validations.filter(v => v.validation?.answerMatch === false);
    const conceptFails = validations.filter(v => v.validation?.conceptCheck === 'fail');

    const allIssues = validations
        .filter(v => v.validation?.issues)
        .flatMap(v => v.validation.issues.map(issue => ({
            ...issue,
            questionNumber: v.validation.questionNumber,
            originalLabel: v.validation.originalLabel,
        })));

    const errorIssues = allIssues.filter(i => i.severity === 'error');
    const warningIssues = allIssues.filter(i => i.severity === 'warning');

    return {
        total,
        passed,
        failed,
        warnings,
        parseErrors: errors,
        answerMismatches: answerMismatches.length,
        conceptualErrors: conceptFails.length,
        totalIssues: allIssues.length,
        criticalIssues: errorIssues.length,
        minorIssues: warningIssues.length,
        answerMismatchDetails: answerMismatches.map(v => ({
            label: v.validation.originalLabel,
            given: v.validation.givenAnswer,
            correct: v.validation.verifiedAnswer,
        })),
        allIssues,
        errorIssues,
        warningIssues,
    };
}
