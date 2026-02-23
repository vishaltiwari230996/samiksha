'use client';

import { useState, useCallback, useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { extractTextFromImage, analyzeText, VISION_MODELS } from '@/lib/openrouter';
import { loadPdf, renderPageToBase64, generateAllThumbnails } from '@/lib/pdfUtils';
import { processImageFile, isPdf, isSupportedImage, fileToBase64 } from '@/lib/imageUtils';
import { DEFAULT_MASTER_PROMPT } from '@/lib/masterPrompt';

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
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [extractedTexts, setExtractedTexts] = useState([]);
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

    // Main processing pipeline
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
        setAnalysisResult('');

        try {
            // === Step 1: Extract text from images ===
            setCurrentStep('extract');
            setIsExtracting(true);

            const texts = [];

            if (pdfDoc && selectedPages.length > 0) {
                // Process PDF pages
                for (const pageNum of selectedPages) {
                    setCurrentPage(`${pageNum} of ${selectedPages.length}`);
                    const { base64 } = await renderPageToBase64(pdfDoc, pageNum, 1.5);
                    const text = await extractTextFromImage(apiKey, selectedModel, base64);
                    texts.push(text);
                }
            } else {
                // Process image files
                for (const file of files) {
                    if (isSupportedImage(file)) {
                        setCurrentPage(file.name);
                        const base64 = await processImageFile(file);
                        const text = await extractTextFromImage(apiKey, selectedModel, base64);
                        texts.push(text);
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

            // === Step 2: Analyze text ===
            setCurrentStep('analyze');
            setIsAnalyzing(true);

            const combinedText = texts
                .map((text, i) => `=== Page ${i + 1} ===\n${text}`)
                .join('\n\n');

            const analysis = await analyzeText(
                apiKey,
                selectedModel,
                combinedText,
                masterPrompt,
                metadata
            );

            setAnalysisResult(analysis);
            setIsAnalyzing(false);

            // === Step 3: Results ===
            setCurrentStep('results');
        } catch (err) {
            setIsExtracting(false);
            setIsAnalyzing(false);
            setError(err.message || 'An unexpected error occurred.');
        }
    }, [apiKey, files, pdfDoc, selectedPages, selectedModel, masterPrompt, metadata]);

    const canRun = files.length > 0 && apiKey.trim().length > 0;
    const isProcessing = isExtracting || isAnalyzing;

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
            <WorkflowIndicator currentStep={currentStep} error={error} />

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

                {/* Center Panel — Extracted Text */}
                <div className="flex-1 glass-panel p-4 flex flex-col min-h-0 overflow-hidden">
                    <TextViewer
                        extractedTexts={extractedTexts}
                        isExtracting={isExtracting}
                        currentPage={currentPage}
                    />
                </div>

                {/* Right Panel — Analysis Results */}
                <div className="w-[420px] flex-shrink-0 glass-panel p-4 flex flex-col min-h-0 overflow-hidden">
                    <AnalysisResults
                        analysisResult={analysisResult}
                        isAnalyzing={isAnalyzing}
                    />
                </div>
            </div>
        </div>
    );
}
