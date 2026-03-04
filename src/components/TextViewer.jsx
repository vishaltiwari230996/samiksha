'use client';

import { useState } from 'react';
import { formatQuestionBankForDisplay } from '@/lib/questionExtractor';

export default function TextViewer({ extractedTexts, isExtracting, isAnalyzingStructure, isTagging, currentPage, questionBank, documentStructure }) {
    const [activeTab, setActiveTab] = useState(0);
    const [viewMode, setViewMode] = useState('raw'); // 'raw' | 'tagged' | 'structure'

    const texts = extractedTexts || [];
    const hasContent = texts.length > 0 && texts.some((t) => t && t.trim().length > 0);
    const hasQuestionBank = questionBank && questionBank.questions && questionBank.questions.length > 0;
    const hasStructure = documentStructure && documentStructure.sections && documentStructure.sections.length > 0;

    // Auto-switch to tagged view when question bank is ready
    const effectiveViewMode = viewMode === 'tagged' && !hasQuestionBank ? 'raw' :
        viewMode === 'structure' && !hasStructure ? 'raw' : viewMode;

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                    Extracted Text
                </h3>
                {hasContent && (
                    <div className="flex items-center gap-2">
                        <div className="flex gap-0.5 p-0.5 rounded-md" style={{ background: 'var(--bg-tertiary)' }}>
                            <button
                                onClick={() => setViewMode('raw')}
                                className={`px-2 py-0.5 rounded text-[9px] font-semibold transition-all ${effectiveViewMode === 'raw' ? 'bg-brand-500 text-white' : ''}`}
                                style={effectiveViewMode !== 'raw' ? { color: 'var(--text-muted)' } : {}}
                            >
                                Raw
                            </button>
                            {hasStructure && (
                                <button
                                    onClick={() => setViewMode('structure')}
                                    className={`px-2 py-0.5 rounded text-[9px] font-semibold transition-all ${effectiveViewMode === 'structure' ? 'bg-brand-500 text-white' : ''}`}
                                    style={effectiveViewMode !== 'structure' ? { color: 'var(--text-muted)' } : {}}
                                >
                                    🗂️ Structure
                                </button>
                            )}
                            {hasQuestionBank && (
                                <button
                                    onClick={() => setViewMode('tagged')}
                                    className={`px-2 py-0.5 rounded text-[9px] font-semibold transition-all ${effectiveViewMode === 'tagged' ? 'bg-brand-500 text-white' : ''}`}
                                    style={effectiveViewMode !== 'tagged' ? { color: 'var(--text-muted)' } : {}}
                                >
                                    🏷️ Questions ({questionBank.questions.length})
                                </button>
                            )}
                        </div>
                        <span className="badge badge-success text-[10px]">
                            {texts.length} page{texts.length !== 1 ? 's' : ''}
                        </span>
                    </div>
                )}
            </div>

            {/* Page Tabs (only for raw view) */}
            {effectiveViewMode === 'raw' && texts.length > 1 && (
                <div className="flex gap-1 mb-2 overflow-x-auto pb-1">
                    {texts.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => setActiveTab(index)}
                            className={`
                px-2.5 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap
                transition-all duration-200
                ${activeTab === index
                                    ? 'bg-brand-500 text-white shadow-sm'
                                    : 'hover:bg-brand-50 dark:hover:bg-brand-900/20'
                                }
              `}
                            style={activeTab !== index ? { background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' } : {}}
                        >
                            Page {index + 1}
                        </button>
                    ))}
                </div>
            )}

            {/* Content Area */}
            <div
                className="flex-1 rounded-xl p-4 overflow-y-auto font-mono text-xs leading-relaxed min-h-0"
                style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
            >
                {/* Loading States */}
                {(isExtracting || isAnalyzingStructure || isTagging) ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3 animate-fade-in">
                        <div className="relative">
                            <div className="w-10 h-10 rounded-full border-2 border-brand-200 border-t-brand-500 animate-spin" />
                        </div>
                        <div className="text-center">
                            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {isExtracting ? 'Extracting text...' :
                                    isAnalyzingStructure ? 'Analyzing structure...' :
                                        'Tagging questions...'}
                            </p>
                            {currentPage && (
                                <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                                    {currentPage}
                                </p>
                            )}
                        </div>
                    </div>
                ) : effectiveViewMode === 'structure' && hasStructure ? (
                    /* Structure View */
                    <div className="space-y-3">
                        <div className="font-sans text-[11px]">
                            <div className="font-semibold text-sm mb-2" style={{ color: 'var(--text-primary)' }}>
                                📋 Document Structure: {documentStructure.documentType}
                            </div>
                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Questions:</span>{' '}
                                    <strong>{documentStructure.estimatedTotalQuestions}</strong>
                                </div>
                                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Format:</span>{' '}
                                    <strong>{documentStructure.numberingFormat}</strong>
                                </div>
                                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Answer Key:</span>{' '}
                                    <strong>{documentStructure.hasAnswerKey ? `✔ ${documentStructure.answerKeyLocation}` : '✗ None'}</strong>
                                </div>
                                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Solutions:</span>{' '}
                                    <strong>{documentStructure.hasSolutions ? '✔ Yes' : '✗ No'}</strong>
                                </div>
                            </div>
                            <div className="font-semibold mb-1">Sections Found:</div>
                            {documentStructure.sections.map((sec, i) => (
                                <div key={i} className="flex items-start gap-2 p-2 rounded-lg mb-1" style={{ background: 'var(--bg-secondary)' }}>
                                    <span className="text-sm">
                                        {sec.type === 'questions' ? '❓' :
                                            sec.type === 'answer_key' ? '🔑' :
                                                sec.type === 'solutions' ? '💡' :
                                                    sec.type === 'theory' ? '📖' :
                                                        sec.type === 'instructions' ? '📋' : '📄'}
                                    </span>
                                    <div>
                                        <div className="font-semibold capitalize">{sec.type.replace('_', ' ')}</div>
                                        <div style={{ color: 'var(--text-muted)' }}>{sec.description}</div>
                                        {sec.pageNumbers && <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Pages: {sec.pageNumbers.join(', ')}</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : effectiveViewMode === 'tagged' && hasQuestionBank ? (
                    /* Tagged Questions View */
                    <pre className="whitespace-pre-wrap break-words">
                        {formatQuestionBankForDisplay(questionBank.questions, questionBank.metadata)}
                    </pre>
                ) : hasContent ? (
                    /* Raw Text View */
                    <pre className="whitespace-pre-wrap break-words">
                        {texts[activeTab] || 'No text extracted for this page.'}
                    </pre>
                ) : (
                    /* Empty State */
                    <div className="flex flex-col items-center justify-center h-full gap-2"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <svg className="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                        </svg>
                        <p className="text-xs">
                            Upload a document and click <strong>Run Analysis</strong> to begin
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
