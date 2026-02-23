'use client';

import { useState } from 'react';

export default function AnalysisResults({ analysisResult, isAnalyzing }) {
    const [expandedSections, setExpandedSections] = useState({});

    const toggleSection = (section) => {
        setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
    };

    if (isAnalyzing) {
        return (
            <div className="flex flex-col h-full">
                <h3 className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
                    </svg>
                    Analysis Results
                </h3>
                <div className="flex-1 flex flex-col items-center justify-center gap-3 animate-fade-in">
                    <div className="relative">
                        <div className="w-12 h-12 rounded-full border-3 border-purple-200 border-t-purple-500 animate-spin" style={{ borderWidth: '3px' }} />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-lg">🧠</span>
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Analyzing document...
                        </p>
                        <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                            Generating faculty-level review
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (!analysisResult) {
        return (
            <div className="flex flex-col h-full">
                <h3 className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
                    </svg>
                    Analysis Results
                </h3>
                <div className="flex-1 flex flex-col items-center justify-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <svg className="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
                    </svg>
                    <p className="text-xs text-center">
                        Analysis results will appear here after processing
                    </p>
                </div>
            </div>
        );
    }

    // Parse the analysis result into sections
    const sections = parseAnalysisResult(analysisResult);

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
                    </svg>
                    Analysis Results
                </h3>
                <span className="badge badge-success text-[10px]">Complete</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 min-h-0 pr-1">
                {sections.map((section, index) => (
                    <div
                        key={index}
                        className="rounded-xl overflow-hidden animate-slide-in"
                        style={{
                            background: 'var(--bg-tertiary)',
                            border: '1px solid var(--border)',
                            animationDelay: `${index * 50}ms`,
                        }}
                    >
                        <button
                            onClick={() => toggleSection(index)}
                            className="w-full flex items-center gap-2 p-3 text-left transition-colors hover:opacity-80"
                        >
                            <span className="text-sm">{section.icon}</span>
                            <span className="text-xs font-semibold flex-1" style={{ color: 'var(--text-primary)' }}>
                                {section.title}
                            </span>
                            <svg
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${expandedSections[index] !== false ? 'rotate-180' : ''}`}
                                style={{ color: 'var(--text-muted)' }}
                                fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                            </svg>
                        </button>
                        {expandedSections[index] !== false && (
                            <div className="px-3 pb-3">
                                <div
                                    className="text-xs leading-relaxed prose-sm"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <MarkdownRenderer content={section.content} />
                                </div>
                            </div>
                        )}
                    </div>
                ))}

                {/* Raw output fallback */}
                {sections.length === 0 && (
                    <div
                        className="rounded-xl p-4 text-xs leading-relaxed whitespace-pre-wrap"
                        style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                    >
                        {analysisResult}
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * Minimal Markdown renderer for analysis output
 */
function MarkdownRenderer({ content }) {
    const lines = content.split('\n');
    const elements = [];
    let inTable = false;
    let tableRows = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Table detection
        if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
            if (!inTable) {
                inTable = true;
                tableRows = [];
            }
            // Skip separator lines
            if (!/^\|[\s\-:|]+\|$/.test(line.trim())) {
                const cells = line.split('|').filter(Boolean).map(c => c.trim());
                tableRows.push(cells);
            }
            continue;
        } else if (inTable) {
            elements.push(
                <div key={`table-${i}`} className="overflow-x-auto my-2">
                    <table className="w-full text-[11px] border-collapse">
                        <thead>
                            <tr>
                                {tableRows[0]?.map((cell, ci) => (
                                    <th key={ci} className="text-left p-2 font-semibold border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                                        {cell}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {tableRows.slice(1).map((row, ri) => (
                                <tr key={ri}>
                                    {row.map((cell, ci) => (
                                        <td key={ci} className="p-2 border-b" style={{ borderColor: 'var(--border)' }}>
                                            {cell}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
            inTable = false;
            tableRows = [];
        }

        // Headers
        if (line.startsWith('### ')) {
            elements.push(
                <h4 key={i} className="text-xs font-bold mt-3 mb-1" style={{ color: 'var(--text-primary)' }}>
                    {line.replace('### ', '')}
                </h4>
            );
        } else if (line.startsWith('## ')) {
            elements.push(
                <h3 key={i} className="text-sm font-bold mt-3 mb-1" style={{ color: 'var(--text-primary)' }}>
                    {line.replace('## ', '')}
                </h3>
            );
        } else if (line.startsWith('# ')) {
            elements.push(
                <h2 key={i} className="text-base font-bold mt-3 mb-1" style={{ color: 'var(--text-primary)' }}>
                    {line.replace('# ', '')}
                </h2>
            );
        }
        // Bullet points
        else if (line.trim().startsWith('- ') || line.trim().startsWith('* ') || line.trim().startsWith('• ')) {
            const text = line.trim().replace(/^[-*•]\s/, '');
            elements.push(
                <div key={i} className="flex items-start gap-1.5 ml-2 my-0.5">
                    <span className="text-brand-500 mt-0.5 text-[10px]">●</span>
                    <span>{formatInlineText(text)}</span>
                </div>
            );
        }
        // Numbered items
        else if (/^\d+[\.\)]\s/.test(line.trim())) {
            elements.push(
                <div key={i} className="ml-2 my-0.5">
                    {formatInlineText(line.trim())}
                </div>
            );
        }
        // Checkmarks
        else if (line.trim().startsWith('✔') || line.trim().startsWith('✅')) {
            elements.push(
                <div key={i} className="flex items-start gap-1.5 ml-2 my-0.5 text-emerald-600 dark:text-emerald-400">
                    <span className="mt-0.5">✔</span>
                    <span>{formatInlineText(line.trim().replace(/^[✔✅]\s*/, ''))}</span>
                </div>
            );
        }
        // Cross marks
        else if (line.trim().startsWith('❌') || line.trim().startsWith('✗')) {
            elements.push(
                <div key={i} className="flex items-start gap-1.5 ml-2 my-0.5 text-red-600 dark:text-red-400">
                    <span className="mt-0.5">❌</span>
                    <span>{formatInlineText(line.trim().replace(/^[❌✗]\s*/, ''))}</span>
                </div>
            );
        }
        // Empty line
        else if (line.trim() === '') {
            elements.push(<div key={i} className="h-1.5" />);
        }
        // Regular text
        else {
            elements.push(
                <p key={i} className="my-0.5">
                    {formatInlineText(line)}
                </p>
            );
        }
    }

    // Flush remaining table
    if (inTable && tableRows.length > 0) {
        elements.push(
            <div key="table-end" className="overflow-x-auto my-2">
                <table className="w-full text-[11px] border-collapse">
                    <thead>
                        <tr>
                            {tableRows[0]?.map((cell, ci) => (
                                <th key={ci} className="text-left p-2 font-semibold border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                                    {cell}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {tableRows.slice(1).map((row, ri) => (
                            <tr key={ri}>
                                {row.map((cell, ci) => (
                                    <td key={ci} className="p-2 border-b" style={{ borderColor: 'var(--border)' }}>
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return <div>{elements}</div>;
}

function formatInlineText(text) {
    // Bold
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} style={{ color: 'var(--text-primary)' }}>{part.slice(2, -2)}</strong>;
        }
        return part;
    });
}

/**
 * Parse analysis result into sections based on markdown headers
 */
function parseAnalysisResult(text) {
    const sectionIcons = {
        'review parameters': '📋',
        'ratings': '📊',
        'rating': '📊',
        'detailed review': '📝',
        'error': '❌',
        'issue': '⚠️',
        'improvement': '💡',
        'suggestion': '💡',
        'faculty summary': '🎓',
        'final summary': '🎓',
        'summary': '📋',
        'spelling': '✏️',
        'grammar': '📖',
        'conceptual': '🔬',
        'formatting': '📐',
        'correction': '✅',
        'quality score': '⭐',
        'overall': '⭐',
        'conclusion': '🏁',
    };

    const lines = text.split('\n');
    const sections = [];
    let currentSection = null;

    for (const line of lines) {
        // Match any markdown header
        const headerMatch = line.match(/^#{1,3}\s+(.+)/);
        if (headerMatch) {
            if (currentSection) {
                sections.push(currentSection);
            }

            const title = headerMatch[1].replace(/^[\d.]+\s*/, '').replace(/^[📋📊📝❌💡🎓✏️📖🔬📐✅⭐🏁⚠️]\s*/, '');
            const titleLower = title.toLowerCase();
            let icon = '📄';

            for (const [keyword, emoji] of Object.entries(sectionIcons)) {
                if (titleLower.includes(keyword)) {
                    icon = emoji;
                    break;
                }
            }

            currentSection = {
                title,
                icon,
                content: '',
            };
        } else if (currentSection) {
            currentSection.content += line + '\n';
        } else {
            // Content before first header
            if (line.trim()) {
                if (!currentSection) {
                    currentSection = {
                        title: 'Overview',
                        icon: '📋',
                        content: '',
                    };
                }
                currentSection.content += line + '\n';
            }
        }
    }

    if (currentSection) {
        sections.push(currentSection);
    }

    // Trim content
    sections.forEach((s) => {
        s.content = s.content.trim();
    });

    return sections.filter((s) => s.content.length > 0);
}
