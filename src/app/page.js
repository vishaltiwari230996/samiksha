'use client';

import { useState, useCallback, useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { extractTextFromImage, refineMathExpressions, analyzeStructure, tagQuestions, validateQuestion, generateSummary, VISION_MODELS } from '@/lib/openrouter';
import { loadPdf, renderPageToBase64, generateAllThumbnails, extractPageText, pageHasEmbeddedText, pageHasMathContent } from '@/lib/pdfUtils';
import { processImageFile, isPdf, isSupportedImage, fileToBase64 } from '@/lib/imageUtils';
import { DEFAULT_MASTER_PROMPT } from '@/lib/masterPrompt';
import {
    buildStructureAnalysisPrompt,
    buildQuestionTaggingPrompt,
    buildPerQuestionValidationPrompt,
    parseStructureAnalysis,
    parseQuestionTagging,
    parseQuestionValidation,
    formatQuestionBankForDisplay,
    buildValidationSummary,
} from '@/lib/questionExtractor';

import TopBar from '@/components/TopBar';
import WorkflowIndicator from '@/components/WorkflowIndicator';
import FileUploadPanel from '@/components/FileUploadPanel';
import BookMetadataForm from '@/components/BookMetadataForm';
import TextViewer from '@/components/TextViewer';
import PromptEditor from '@/components/PromptEditor';
import AnalysisResults from '@/components/AnalysisResults';
import ExportPanel from '@/components/ExportPanel';

export default function HomePage() {
    // Dark mode
    const [darkMode, setDarkMode] = useLocalStorage('pw-samiksha-dark-mode', false);

    // API & Model
    const [apiKey, setApiKey] = useLocalStorage('pw-samiksha-api-key', '');
    const [selectedModel, setSelectedModel] = useLocalStorage(
        'pw-samiksha-model',
        VISION_MODELS[0].id
    );

    // Prompt
    const [masterPrompt, setMasterPrompt] = useLocalStorage(
        'pw-samiksha-prompt',
        DEFAULT_MASTER_PROMPT
    );

    // Files
    const [files, setFiles] = useState([]);
    const [pdfDoc, setPdfDoc] = useState(null);
    const [pdfThumbnails, setPdfThumbnails] = useState([]);
    const [selectedPages, setSelectedPages] = useState([]);
    const [currentPreview, setCurrentPreview] = useState(null);

    // Metadata
    const [metadata, setMetadata] = useLocalStorage('pw-samiksha-metadata', {
        examCategory: '',
        subject: '',
        bookType: '',
        bookFeatures: '',
        customParameters: '',
    });

    // Processing state
    const [currentStep, setCurrentStep] = useState('upload');
    const [isExtracting, setIsExtracting] = useState(false);
    const [isAnalyzingStructure, setIsAnalyzingStructure] = useState(false);
    const [isTagging, setIsTagging] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [extractedTexts, setExtractedTexts] = useState([]);
    const [documentStructure, setDocumentStructure] = useState(null);
    const [questionBank, setQuestionBank] = useState(null);
    const [validationResults, setValidationResults] = useState([]);
    const [validationProgress, setValidationProgress] = useState({ current: 0, total: 0 });
    const [analysisResult, setAnalysisResult] = useState('');
    const [error, setError] = useState('');
    const [currentPage, setCurrentPage] = useState(null);

    // Left panel tab
    const [leftTab, setLeftTab] = useState('upload'); // 'upload' | 'metadata' | 'prompt'

    // Apply dark mode
    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);

    // Handle files added
    const handleFilesAdded = useCallback(
        async (newFiles) => {
            setFiles((prev) => [...prev, ...newFiles]);
            setError('');
            setCurrentStep('upload');

            // If a PDF is added, load it
            const pdfFile = newFiles.find((f) => isPdf(f));
            if (pdfFile) {
                try {
                    const pdf = await loadPdf(pdfFile);
                    setPdfDoc(pdf);
                    const thumbnails = await generateAllThumbnails(pdf);
                    setPdfThumbnails(thumbnails);
                    // Select all pages by default
                    const allPages = Array.from({ length: pdf.numPages }, (_, i) => i + 1);
                    setSelectedPages(allPages);
                } catch (err) {
                    setError('Failed to load PDF: ' + err.message);
                }
            }

            // If an image is added, show preview
            const imgFile = newFiles.find((f) => isSupportedImage(f));
            if (imgFile) {
                const base64 = await fileToBase64(imgFile);
                setCurrentPreview(base64);
            }
        },
        []
    );

    const handleFileRemove = useCallback(
        (index) => {
            setFiles((prev) => {
                const updated = [...prev];
                const removed = updated.splice(index, 1)[0];
                if (isPdf(removed)) {
                    setPdfDoc(null);
                    setPdfThumbnails([]);
                    setSelectedPages([]);
                }
                return updated;
            });
        },
        []
    );

    const handlePageToggle = useCallback((pageNum) => {
        setSelectedPages((prev) =>
            prev.includes(pageNum)
                ? prev.filter((p) => p !== pageNum)
                : [...prev, pageNum].sort((a, b) => a - b)
        );
    }, []);

    const handleSelectAllPages = useCallback(() => {
        if (!pdfDoc) return;
        setSelectedPages((prev) =>
            prev.length === pdfDoc.numPages
                ? []
                : Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1)
        );
    }, [pdfDoc]);

    // Main processing pipeline — 4 phases
    const handleRun = useCallback(async () => {
        if (!apiKey.trim()) {
            setError('Please enter your OpenRouter API key.');
            return;
        }
        if (files.length === 0) {
            setError('Please upload a document first.');
            return;
        }

        setError('');
        setExtractedTexts([]);
        setDocumentStructure(null);
        setQuestionBank(null);
        setValidationResults([]);
        setValidationProgress({ current: 0, total: 0 });
        setAnalysisResult('');

        try {
            // ═══════════════════════════════════════════════════
            // PHASE 1: OCR — Extract raw text from each page
            // ═══════════════════════════════════════════════════
            setCurrentStep('extract');
            setIsExtracting(true);

            const texts = [];

            if (pdfDoc && selectedPages.length > 0) {
                for (const pageNum of selectedPages) {
                    setCurrentPage(`Page ${pageNum} of ${selectedPages[selectedPages.length - 1]} — checking embedded text...`);
                    
                    // Step A: Try native text extraction first (lossless)
                    const nativeText = await extractPageText(pdfDoc, pageNum);
                    
                    if (pageHasEmbeddedText(nativeText)) {
                        // Native text has content — check if it has math that needs enhancement
                        if (pageHasMathContent(nativeText)) {
                            // Math detected in native text — render at high res and do OCR for better math extraction
                            setCurrentPage(`Page ${pageNum} of ${selectedPages[selectedPages.length - 1]} — math-aware OCR (high-res)...`);
                            const { base64 } = await renderPageToBase64(pdfDoc, pageNum, 3.0);
                            const ocrText = await extractTextFromImage(apiKey, selectedModel, base64);
                            
                            // Run math refinement pass
                            setCurrentPage(`Page ${pageNum} of ${selectedPages[selectedPages.length - 1]} — refining math expressions...`);
                            const refinedText = await refineMathExpressions(apiKey, selectedModel, base64, ocrText);
                            texts.push(refinedText);
                        } else {
                            // No math content — native text is good enough
                            texts.push(nativeText);
                        }
                    } else {
                        // Scanned/image page — fall back to Vision OCR at higher resolution
                        setCurrentPage(`Page ${pageNum} of ${selectedPages[selectedPages.length - 1]} — OCR (scanned page)...`);
                        const { base64 } = await renderPageToBase64(pdfDoc, pageNum, 3.0);
                        const ocrText = await extractTextFromImage(apiKey, selectedModel, base64);
                        
                        // Check if the OCR'd text contains math — if so, refine
                        if (pageHasMathContent(ocrText)) {
                            setCurrentPage(`Page ${pageNum} of ${selectedPages[selectedPages.length - 1]} — refining math expressions...`);
                            const refinedText = await refineMathExpressions(apiKey, selectedModel, base64, ocrText);
                            texts.push(refinedText);
                        } else {
                            texts.push(ocrText);
                        }
                    }
                }
            } else {
                for (const file of files) {
                    if (isSupportedImage(file)) {
                        setCurrentPage(file.name);
                        const base64 = await processImageFile(file);
                        const ocrText = await extractTextFromImage(apiKey, selectedModel, base64);
                        
                        // Check if OCR text has math — if so, refine
                        if (pageHasMathContent(ocrText)) {
                            setCurrentPage(`${file.name} — refining math expressions...`);
                            const refinedText = await refineMathExpressions(apiKey, selectedModel, base64, ocrText);
                            texts.push(refinedText);
                        } else {
                            texts.push(ocrText);
                        }
                    }
                }
            }

            setExtractedTexts(texts);
            setIsExtracting(false);
            setCurrentPage(null);

            if (texts.length === 0 || texts.every((t) => !t || t.trim().length === 0)) {
                setError('No text could be extracted. Try a different model or clearer document.');
                setCurrentStep('extract');
                return;
            }

            const combinedText = texts
                .map((text, i) => `=== Page ${i + 1} ===\n${text}`)
                .join('\n\n');

            // ═══════════════════════════════════════════════════
            // PHASE 2: Structure Analysis — Identify document layout
            // ═══════════════════════════════════════════════════
            setCurrentStep('structure');
            setIsAnalyzingStructure(true);
            setCurrentPage('Analyzing document structure...');

            const structurePrompt = buildStructureAnalysisPrompt(combinedText);
            const structureResponse = await analyzeStructure(apiKey, selectedModel, structurePrompt);
            const { structure, error: structError } = parseStructureAnalysis(structureResponse);

            if (structError) {
                console.warn('Structure analysis parse error:', structError);
            }

            setDocumentStructure(structure);
            setIsAnalyzingStructure(false);
            setCurrentPage(null);

            // ═══════════════════════════════════════════════════
            // PHASE 3: Question Tagging + Answer Key Matching
            // (Chunked for large documents to avoid truncation)
            // ═══════════════════════════════════════════════════
            setCurrentStep('tagging');
            setIsTagging(true);

            const CHUNK_SIZE = 10; // pages per chunk
            let allQuestions = [];
            let mergedAnswerKeyRaw = {};
            let mergedMeta = null;

            if (texts.length <= CHUNK_SIZE) {
                // Small document — process as a single chunk
                setCurrentPage('Extracting questions & matching answer keys...');
                const taggingPrompt = buildQuestionTaggingPrompt(combinedText, structure || {});
                const taggingResponse = await tagQuestions(apiKey, selectedModel, taggingPrompt);
                const { questions: qs, answerKeyRaw: ak, metadata: qMeta, error: tagError } = parseQuestionTagging(taggingResponse);
                if (tagError) console.warn('Question tagging parse error:', tagError);
                allQuestions = qs;
                mergedAnswerKeyRaw = ak;
                mergedMeta = qMeta;
            } else {
                // Large document — process in chunks to prevent text loss
                const totalChunks = Math.ceil(texts.length / CHUNK_SIZE);
                for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
                    const start = chunkIdx * CHUNK_SIZE;
                    const end = Math.min(start + CHUNK_SIZE, texts.length);
                    const chunkTexts = texts.slice(start, end);
                    const chunkCombined = chunkTexts
                        .map((text, i) => `=== Page ${start + i + 1} ===\n${text}`)
                        .join('\n\n');

                    setCurrentPage(`Extracting questions — chunk ${chunkIdx + 1}/${totalChunks} (pages ${start + 1}-${end})...`);

                    const taggingPrompt = buildQuestionTaggingPrompt(chunkCombined, structure || {});
                    const taggingResponse = await tagQuestions(apiKey, selectedModel, taggingPrompt);
                    const { questions: qs, answerKeyRaw: ak, metadata: qMeta, error: tagError } = parseQuestionTagging(taggingResponse);
                    if (tagError) console.warn(`Question tagging parse error (chunk ${chunkIdx + 1}):`, tagError);

                    allQuestions = [...allQuestions, ...qs];
                    mergedAnswerKeyRaw = { ...mergedAnswerKeyRaw, ...ak };
                    if (!mergedMeta) {
                        mergedMeta = qMeta;
                    } else {
                        // Merge metadata
                        mergedMeta.totalQuestions = (mergedMeta.totalQuestions || 0) + (qMeta?.totalQuestions || 0);
                        mergedMeta.totalAnswersFound = (mergedMeta.totalAnswersFound || 0) + (qMeta?.totalAnswersFound || 0);
                        mergedMeta.matchedCount = (mergedMeta.matchedCount || 0) + (qMeta?.matchedCount || 0);
                        mergedMeta.unmatchedCount = (mergedMeta.unmatchedCount || 0) + (qMeta?.unmatchedCount || 0);
                        if (qMeta?.topicsCovered) {
                            mergedMeta.topicsCovered = [...new Set([...(mergedMeta.topicsCovered || []), ...qMeta.topicsCovered])];
                        }
                        if (qMeta?.questionTypes) {
                            for (const [type, count] of Object.entries(qMeta.questionTypes)) {
                                mergedMeta.questionTypes[type] = (mergedMeta.questionTypes[type] || 0) + count;
                            }
                        }
                    }
                }

                // De-duplicate questions by number (in case chunks overlap)
                const seen = new Set();
                allQuestions = allQuestions.filter(q => {
                    const key = `${q.section || ''}_${q.number}`;
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                });
            }

            const questions = allQuestions;
            const answerKeyRaw = mergedAnswerKeyRaw;
            const qMeta = mergedMeta;

            setQuestionBank({ questions, answerKeyRaw, metadata: qMeta });
            setIsTagging(false);
            setCurrentPage(null);

            if (questions.length === 0) {
                setError('Could not identify any questions in the document. The document may contain theory only, or the format is not recognized.');
                setCurrentStep('tagging');
                return;
            }

            // ═══════════════════════════════════════════════════
            // PHASE 4: Per-Question Validation
            // ═══════════════════════════════════════════════════
            setCurrentStep('validate');
            setIsValidating(true);

            const totalQ = questions.length;
            setValidationProgress({ current: 0, total: totalQ });
            const allValidations = [];

            for (let i = 0; i < totalQ; i++) {
                const q = questions[i];
                setCurrentPage(`Validating ${q.originalLabel} (${i + 1}/${totalQ})`);
                setValidationProgress({ current: i + 1, total: totalQ });

                try {
                    const valPrompt = buildPerQuestionValidationPrompt(q, metadata, masterPrompt);
                    const valResponse = await validateQuestion(apiKey, selectedModel, valPrompt);
                    const { validation, error: valError } = parseQuestionValidation(valResponse);

                    allValidations.push({
                        question: q,
                        validation: validation || { questionNumber: q.number, originalLabel: q.originalLabel, status: 'warning', issues: [], overallComment: 'Could not parse validation' },
                        error: valError,
                    });
                } catch (valErr) {
                    allValidations.push({
                        question: q,
                        validation: { questionNumber: q.number, originalLabel: q.originalLabel, status: 'warning', issues: [], overallComment: `Validation API error: ${valErr.message}` },
                        error: valErr.message,
                    });
                }

                // Update results incrementally so UI updates live
                setValidationResults([...allValidations]);
            }

            setIsValidating(false);
            setCurrentPage(null);

            // ═══════════════════════════════════════════════════
            // FINAL: Generate Summary Report
            // ═══════════════════════════════════════════════════
            setCurrentStep('summary');

            const summary = buildValidationSummary(allValidations);
            const summaryPrompt = buildFinalSummaryPrompt(questions, allValidations, summary, metadata, structure);
            const summaryResponse = await generateSummary(apiKey, selectedModel, summaryPrompt);

            setAnalysisResult(summaryResponse);

            // ═══════════════════════════════════════════════════
            setCurrentStep('results');
        } catch (err) {
            setIsExtracting(false);
            setIsAnalyzingStructure(false);
            setIsTagging(false);
            setIsValidating(false);
            setError(err.message || 'An unexpected error occurred.');
        }
    }, [apiKey, files, pdfDoc, selectedPages, selectedModel, masterPrompt, metadata]);

    const canRun = files.length > 0 && apiKey.trim().length > 0;
    const isProcessing = isExtracting || isAnalyzingStructure || isTagging || isValidating;

    return (
        <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>
            {/* Top Bar */}
            <TopBar
                apiKey={apiKey}
                onApiKeyChange={setApiKey}
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
                onRun={handleRun}
                isProcessing={isProcessing}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode(!darkMode)}
                canRun={canRun}
            />

            {/* Workflow Indicator */}
            <WorkflowIndicator
                currentStep={currentStep}
                error={error}
                validationProgress={validationProgress}
            />

            {/* Export Panel */}
            <ExportPanel analysisResult={analysisResult} extractedTexts={extractedTexts} />

            {/* Main Content */}
            <div className="flex-1 flex gap-3 px-4 pb-4 min-h-0">
                {/* Left Panel — Upload + Metadata + Prompt */}
                <div className="w-80 flex-shrink-0 glass-panel p-4 flex flex-col overflow-hidden">
                    {/* Tab Switcher */}
                    <div className="flex gap-1 mb-3 p-0.5 rounded-lg" style={{ background: 'var(--bg-tertiary)' }}>
                        {[
                            { id: 'upload', label: 'Upload', icon: '📄' },
                            { id: 'metadata', label: 'Metadata', icon: '🏷️' },
                            { id: 'prompt', label: 'Prompt', icon: '✏️' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setLeftTab(tab.id)}
                                className={`
                  flex-1 px-2 py-1.5 rounded-md text-[10px] font-semibold
                  transition-all duration-200
                  ${leftTab === tab.id ? 'shadow-sm' : 'hover:opacity-80'}
                `}
                                style={
                                    leftTab === tab.id
                                        ? { background: 'var(--bg-secondary)', color: 'var(--text-primary)' }
                                        : { color: 'var(--text-muted)' }
                                }
                            >
                                {tab.icon} {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="flex-1 min-h-0 overflow-y-auto">
                        {leftTab === 'upload' && (
                            <FileUploadPanel
                                files={files}
                                onFilesAdded={handleFilesAdded}
                                onFileRemove={handleFileRemove}
                                pdfThumbnails={pdfThumbnails}
                                selectedPages={selectedPages}
                                onPageToggle={handlePageToggle}
                                onSelectAllPages={handleSelectAllPages}
                                currentPreview={currentPreview}
                                onPreviewSelect={(idx) => { }}
                            />
                        )}
                        {leftTab === 'metadata' && (
                            <BookMetadataForm
                                metadata={metadata}
                                onMetadataChange={setMetadata}
                            />
                        )}
                        {leftTab === 'prompt' && (
                            <PromptEditor
                                prompt={masterPrompt}
                                onPromptChange={setMasterPrompt}
                                onReset={() => setMasterPrompt(DEFAULT_MASTER_PROMPT)}
                            />
                        )}
                    </div>
                </div>

                {/* Center Panel — Extracted Text + Question Bank */}
                <div className="flex-1 glass-panel p-4 flex flex-col min-h-0 overflow-hidden">
                    <TextViewer
                        extractedTexts={extractedTexts}
                        isExtracting={isExtracting}
                        isAnalyzingStructure={isAnalyzingStructure}
                        isTagging={isTagging}
                        currentPage={currentPage}
                        questionBank={questionBank}
                        documentStructure={documentStructure}
                    />
                </div>

                {/* Right Panel — Validation Results */}
                <div className="w-[420px] flex-shrink-0 glass-panel p-4 flex flex-col min-h-0 overflow-hidden">
                    <AnalysisResults
                        analysisResult={analysisResult}
                        validationResults={validationResults}
                        isValidating={isValidating}
                        validationProgress={validationProgress}
                        questionBank={questionBank}
                    />
                </div>
            </div>
        </div>
    );
}

/**
 * Build the final summary prompt from all per-question validation results.
 * This creates the faculty-level report.
 */
function buildFinalSummaryPrompt(questions, validations, summary, metadata, structure) {
    const metaLines = [];
    if (metadata.examCategory) metaLines.push(`Exam: ${metadata.examCategory}`);
    if (metadata.subject) metaLines.push(`Subject: ${metadata.subject}`);
    if (metadata.bookType) metaLines.push(`Book Type: ${metadata.bookType}`);
    if (metadata.bookFeatures) metaLines.push(`Features: ${metadata.bookFeatures}`);

    // Build per-question result summary
    let perQuestionResults = '';
    for (const v of validations) {
        const val = v.validation;
        if (!val) continue;
        const statusIcon = val.status === 'pass' ? '✔' : val.status === 'fail' ? '❌' : '⚠️';
        perQuestionResults += `${statusIcon} ${val.originalLabel || val.questionNumber} — Status: ${val.status}`;
        if (val.answerMatch === false) {
            perQuestionResults += ` | ANSWER MISMATCH: Given (${val.givenAnswer}) → Correct (${val.verifiedAnswer})`;
        }
        if (val.issues && val.issues.length > 0) {
            perQuestionResults += `\n`;
            for (const issue of val.issues) {
                perQuestionResults += `   [${issue.severity}] ${issue.category}: ${issue.description}\n`;
            }
        }
        if (val.overallComment) {
            perQuestionResults += `   Comment: ${val.overallComment}\n`;
        }
        perQuestionResults += '\n';
    }

    return `You are a senior Academic Reviewer generating a FINAL faculty-level summary report for a publishing team.

## Document Context
${metaLines.join(' | ')}
Document Type: ${structure?.documentType || 'Question Paper'}
Total Questions: ${questions.length}

## Validation Summary (auto-generated)
- Total Questions Validated: ${summary.total}
- ✔ Passed: ${summary.passed}
- ❌ Failed: ${summary.failed}
- ⚠️ Warnings: ${summary.warnings}
- Answer Key Mismatches: ${summary.answerMismatches}
- Conceptual Errors: ${summary.conceptualErrors}
- Total Issues Found: ${summary.totalIssues} (Critical: ${summary.criticalIssues}, Minor: ${summary.minorIssues})

${summary.answerMismatchDetails.length > 0 ? `## Answer Key Mismatches
${summary.answerMismatchDetails.map(m => `- ${m.label}: Given answer (${m.given}) → Correct answer should be (${m.correct})`).join('\n')}
` : ''}

## Per-Question Validation Results
${perQuestionResults}

## YOUR TASK
Using the per-question validation data above, generate a comprehensive, publication-ready faculty review report.

### Required Output Structure:

### 1. 📋 Review Parameters Summary
Generate 5-10 review parameters based on the document type and rate each 1-10:
| Sl. No | Parameter | Score | Comment |
|--------|-----------|-------|---------|

**Mandatory parameter:** "Did you find the majority of these questions in any other books available in the market/any modules or in any other online resources?"

### 2. 📊 Overall Ratings Table
| Parameter | Rating |
|-----------|--------|

### 3. 📝 Detailed Review
For each parameter, provide 2-4 paragraphs with specific question references from the validation data.

### 4. ❌ Error Log
List ALL errors found during per-question validation. Format:
- [OriginalLabel] — [Category] — [Description] — [Suggestion]
Include ALL answer key mismatches, conceptual errors, language issues.

### 5. 💡 Suggested Improvements
Specific, actionable improvements tied to question numbers:
- Group by category (Answer Key Fixes, Conceptual Fixes, Language Fixes, etc.)

### 6. 🏷️ Question-wise Status Table
| Q.No | Type | Topic | Status | Issues |
|------|------|-------|--------|--------|

### 7. 📋 Final Faculty Summary
5-8 line crisp summary on print-readiness. Mention pass rate, critical issues count, and overall recommendation.

Use professional, authoritative faculty tone. Reference specific question numbers throughout.`;
}