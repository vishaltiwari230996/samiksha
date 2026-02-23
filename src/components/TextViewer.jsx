'use client';

import { useState } from 'react';

export default function TextViewer({ extractedTexts, isExtracting, currentPage }) {
    const [activeTab, setActiveTab] = useState(0);

    const texts = extractedTexts || [];
    const hasContent = texts.length > 0 && texts.some((t) => t && t.trim().length > 0);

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
                    <span className="badge badge-success text-[10px]">
                        {texts.length} page{texts.length !== 1 ? 's' : ''} extracted
                    </span>
                )}
            </div>

            {/* Page Tabs */}
            {texts.length > 1 && (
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

            {/* Text Content Area */}
            <div
                className="flex-1 rounded-xl p-4 overflow-y-auto font-mono text-xs leading-relaxed min-h-0"
                style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
            >
                {isExtracting ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3 animate-fade-in">
                        <div className="relative">
                            <div className="w-10 h-10 rounded-full border-2 border-brand-200 border-t-brand-500 animate-spin" />
                        </div>
                        <div className="text-center">
                            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                                Extracting text...
                            </p>
                            {currentPage && (
                                <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                                    Processing page {currentPage}
                                </p>
                            )}
                        </div>
                    </div>
                ) : hasContent ? (
                    <pre className="whitespace-pre-wrap break-words">
                        {texts[activeTab] || 'No text extracted for this page.'}
                    </pre>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full gap-2"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        <svg className="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                        </svg>
                        <p className="text-xs">
                            Upload a document and click <strong>Run Analysis</strong> to extract text
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
