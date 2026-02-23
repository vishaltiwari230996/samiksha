'use client';

import { useState } from 'react';

export default function PromptEditor({ prompt, onPromptChange, onReset }) {
    const [isExpanded, setIsExpanded] = useState(false);

    const wordCount = prompt ? prompt.split(/\s+/).filter(Boolean).length : 0;

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                    </svg>
                    Master Prompt
                </h3>
                <div className="flex items-center gap-2">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {wordCount} words
                    </span>
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="text-[10px] font-medium text-brand-500 hover:text-brand-600 transition"
                    >
                        {isExpanded ? 'Collapse' : 'Expand'}
                    </button>
                    <button
                        onClick={onReset}
                        className="text-[10px] font-medium text-red-500 hover:text-red-600 transition"
                        title="Reset to default prompt"
                    >
                        Reset
                    </button>
                </div>
            </div>

            <textarea
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                className="input-field text-xs font-mono resize-none leading-relaxed"
                rows={isExpanded ? 20 : 5}
                placeholder="Enter your analysis prompt..."
            />

            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                This prompt instructs the AI how to analyze the extracted text. Changes save automatically.
            </p>
        </div>
    );
}
