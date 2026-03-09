'use client';

import { useState, useMemo } from 'react';

export default function AnalysisResults({ analysisResult, validationResults, isValidating, validationProgress, questionBank }) {
    const [expandedSections, setExpandedSections] = useState({});
    const [viewMode, setViewMode] = useState('validation'); // 'validation' | 'summary'
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pass' | 'fail' | 'warning'
    const [expandedCards, setExpandedCards] = useState({});

    const toggleSection = (section) => {
        setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
    };

    const toggleCard = (idx) => {
        setExpandedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
    };

    // Compute stats from validation results
    const stats = useMemo(() => {
        if (!validationResults || validationResults.length === 0) return null;
        let passed = 0, failed = 0, warnings = 0, mismatches = 0;
        for (const v of validationResults) {
            const val = v.validation;
            if (!val) continue;
            if (val.status === 'pass') passed++;
            else if (val.status === 'fail') failed++;
            else warnings++;
            if (val.answerMatch === false) mismatches++;
        }
        return { passed, failed, warnings, mismatches, total: validationResults.length };
    }, [validationResults]);

    // Filter validation results
    const filteredResults = useMemo(() => {
        if (!validationResults) return [];
        if (statusFilter === 'all') return validationResults;
        return validationResults.filter(v => v.validation?.status === statusFilter);
    }, [validationResults, statusFilter]);

    const SectionIcon = () => (
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
        </svg>
    );

    // ─── Validating (in progress) ───
    if (isValidating) {
        const pct = validationProgress.total > 0 ? Math.round((validationProgress.current / validationProgress.total) * 100) : 0;
        return (
            <div className="flex flex-col h-full">
                <h3 className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <SectionIcon /> Validation Progress
                </h3>

                {/* Progress bar */}
                <div className="mb-3">
                    <div className="flex items-center justify-between text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                        <span>Validating question {validationProgress.current} of {validationProgress.total}</span>
                        <span className="font-semibold">{pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-tertiary)' }}>
                        <div
                            className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-brand-500 to-purple-500"
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                </div>

                {/* Live validation cards */}
                <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0 pr-1">
                    {validationResults.map((v, idx) => {
                        const val = v.validation;
                        if (!val) return null;
                        return (
                            <ValidationCard
                                key={idx}
                                index={idx}
                                validation={v}
                                expanded={!!expandedCards[idx]}
                                onToggle={() => toggleCard(idx)}
                            />
                        );
                    })}
                    {validationProgress.current < validationProgress.total && (
                        <div className="flex items-center gap-2 p-2 rounded-lg animate-pulse" style={{ background: 'var(--bg-tertiary)' }}>
                            <div className="w-5 h-5 rounded-full border-2 border-brand-300 border-t-brand-600 animate-spin" />
                            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                Checking Q{validationProgress.current + 1}...
                            </span>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // ─── No results yet ───
    if (!analysisResult && (!validationResults || validationResults.length === 0)) {
        return (
            <div className="flex flex-col h-full">
                <h3 className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <SectionIcon /> Analysis Results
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

    // ─── Results available — tabbed view ───
    const hasValidation = validationResults && validationResults.length > 0;
    const hasSummary = !!analysisResult;
    const sections = hasSummary ? parseAnalysisResult(analysisResult) : [];

    return (
        <div className="flex flex-col h-full">
            {/* Header with tabs */}
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <SectionIcon /> Results
                </h3>
                <div className="flex items-center gap-1">
                    {hasValidation && (
                        <button
                            onClick={() => setViewMode('validation')}
                            className={`px-2 py-1 text-[10px] rounded-md font-semibold transition-colors ${viewMode === 'validation' ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : ''}`}
                            style={viewMode !== 'validation' ? { color: 'var(--text-muted)' } : {}}
                        >
                            Per-Question
                        </button>
                    )}
                    {hasSummary && (
                        <button
                            onClick={() => setViewMode('summary')}
                            className={`px-2 py-1 text-[10px] rounded-md font-semibold transition-colors ${viewMode === 'summary' ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : ''}`}
                            style={viewMode !== 'summary' ? { color: 'var(--text-muted)' } : {}}
                        >
                            Summary Report
                        </button>
                    )}
                </div>
            </div>

            {/* Stats bar */}
            {hasValidation && stats && viewMode === 'validation' && (
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <StatBadge label="Pass" count={stats.passed} color="emerald" active={statusFilter === 'pass'} onClick={() => setStatusFilter(statusFilter === 'pass' ? 'all' : 'pass')} />
                    <StatBadge label="Fail" count={stats.failed} color="red" active={statusFilter === 'fail'} onClick={() => setStatusFilter(statusFilter === 'fail' ? 'all' : 'fail')} />
                    <StatBadge label="Warn" count={stats.warnings} color="amber" active={statusFilter === 'warning'} onClick={() => setStatusFilter(statusFilter === 'warning' ? 'all' : 'warning')} />
                    {stats.mismatches > 0 && (
                        <span className="text-[10px] font-semibold text-red-600 dark:text-red-400 ml-auto">
                            {stats.mismatches} answer mismatch{stats.mismatches > 1 ? 'es' : ''}
                        </span>
                    )}
                </div>
            )}

            {/* Content area */}
            <div className="flex-1 overflow-y-auto space-y-2 min-h-0 pr-1">
                {viewMode === 'validation' && hasValidation && (
                    <>
                        {filteredResults.map((v, idx) => (
                            <ValidationCard
                                key={idx}
                                index={idx}
                                validation={v}
                                expanded={!!expandedCards[idx]}
                                onToggle={() => toggleCard(idx)}
                            />
                        ))}
                        {filteredResults.length === 0 && (
                            <p className="text-xs text-center py-8" style={{ color: 'var(--text-muted)' }}>
                                No questions match the filter &quot;{statusFilter}&quot;
                            </p>
                        )}
                    </>
                )}

                {viewMode === 'summary' && hasSummary && (
                    <>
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
                                        <div className="text-xs leading-relaxed prose-sm" style={{ color: 'var(--text-secondary)' }}>
                                            <MarkdownRenderer content={section.content} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}

                        {sections.length === 0 && (
                            <div
                                className="rounded-xl p-4 text-xs leading-relaxed whitespace-pre-wrap"
                                style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                            >
                                {analysisResult}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

/* ─── Stat Badge ─── */
function StatBadge({ label, count, color, active, onClick }) {
    const colorMap = {
        emerald: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-300', ring: 'ring-emerald-400' },
        red: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300', ring: 'ring-red-400' },
        amber: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300', ring: 'ring-amber-400' },
    };
    const c = colorMap[color] || colorMap.emerald;
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${c.bg} ${c.text} ${active ? `ring-1.5 ${c.ring}` : 'opacity-70 hover:opacity-100'}`}
        >
            {label}: {count}
        </button>
    );
}

/* ─── Validation Card ─── */
function ValidationCard({ index, validation, expanded, onToggle }) {
    const val = validation.validation;
    if (!val) return null;

    const statusStyles = {
        pass: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', icon: '✔', iconColor: 'text-emerald-600 dark:text-emerald-400' },
        fail: { bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', icon: '✗', iconColor: 'text-red-600 dark:text-red-400' },
        warning: { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', icon: '⚠', iconColor: 'text-amber-600 dark:text-amber-400' },
    };
    const style = statusStyles[val.status] || statusStyles.warning;
    const label = val.originalLabel || val.questionNumber || `Q${index + 1}`;
    const issueCount = val.issues?.length || 0;

    return (
        <div className={`rounded-lg border ${style.border} ${style.bg} overflow-hidden transition-all`}>
            <button
                onClick={onToggle}
                className="w-full flex items-center gap-2 px-3 py-2 text-left hover:opacity-80 transition-opacity"
            >
                <span className={`text-sm font-bold ${style.iconColor}`}>{style.icon}</span>
                <span className="text-xs font-semibold flex-1" style={{ color: 'var(--text-primary)' }}>
                    {label}
                </span>
                {val.answerMatch === false && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-200 text-red-800 dark:bg-red-800 dark:text-red-100">
                        ANS MISMATCH
                    </span>
                )}
                {issueCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                        {issueCount} issue{issueCount > 1 ? 's' : ''}
                    </span>
                )}
                <svg
                    className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-muted)' }}
                    fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
            </button>

            {expanded && (
                <div className="px-3 pb-2.5 space-y-1.5 border-t" style={{ borderColor: 'var(--border)' }}>
                    {/* Answer match info */}
                    {val.answerMatch === false && (
                        <div className="mt-1.5 p-2 rounded-md bg-red-100 dark:bg-red-900/40 text-[11px]">
                            <span className="font-semibold text-red-700 dark:text-red-300">Answer Mismatch: </span>
                            <span style={{ color: 'var(--text-secondary)' }}>
                                Book says: <strong>({val.givenAnswer || '?'})</strong> — Should be: <strong>({val.verifiedAnswer || '?'})</strong>
                            </span>
                        </div>
                    )}
                    {val.answerMatch === true && val.givenAnswer && (
                        <div className="mt-1.5 p-2 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-[11px]">
                            <span className="font-semibold text-emerald-700 dark:text-emerald-300">✔ Answer Correct: </span>
                            <span style={{ color: 'var(--text-secondary)' }}>({val.givenAnswer}) verified</span>
                        </div>
                    )}

                    {/* Issues list */}
                    {val.issues && val.issues.length > 0 && (
                        <div className="space-y-1 mt-1">
                            {val.issues.map((issue, ii) => (
                                <div key={ii} className="flex items-start gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                                    <span className={`mt-0.5 text-[9px] font-bold px-1 rounded ${issue.severity === 'error' ? 'bg-red-200 text-red-800 dark:bg-red-800 dark:text-red-100' : issue.severity === 'warning' ? 'bg-amber-200 text-amber-800 dark:bg-amber-800 dark:text-amber-100' : 'bg-blue-200 text-blue-800 dark:bg-blue-800 dark:text-blue-100'}`}>
                                        {issue.severity === 'error' ? 'ERR' : issue.severity === 'warning' ? 'WARN' : 'INFO'}
                                    </span>
                                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{issue.category}:</span>
                                    <span className="flex-1">{issue.description}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Overall comment */}
                    {val.overallComment && (
                        <p className="text-[11px] italic mt-1" style={{ color: 'var(--text-muted)' }}>
                            {val.overallComment}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

/* ─── Markdown Renderer (for summary report) ─── */
function MarkdownRenderer({ content }) {
    const lines = content.split('\n');
    const elements = [];
    let inTable = false;
    let tableRows = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
            if (!inTable) { inTable = true; tableRows = []; }
            if (!/^\|[\s\-:|]+\|$/.test(line.trim())) {
                tableRows.push(line.split('|').filter(Boolean).map(c => c.trim()));
            }
            continue;
        } else if (inTable) {
            elements.push(renderTable(tableRows, `table-${i}`));
            inTable = false;
            tableRows = [];
        }

        if (line.startsWith('### ')) {
            elements.push(<h4 key={i} className="text-xs font-bold mt-3 mb-1" style={{ color: 'var(--text-primary)' }}>{line.replace('### ', '')}</h4>);
        } else if (line.startsWith('## ')) {
            elements.push(<h3 key={i} className="text-sm font-bold mt-3 mb-1" style={{ color: 'var(--text-primary)' }}>{line.replace('## ', '')}</h3>);
        } else if (line.startsWith('# ')) {
            elements.push(<h2 key={i} className="text-base font-bold mt-3 mb-1" style={{ color: 'var(--text-primary)' }}>{line.replace('# ', '')}</h2>);
        } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ') || line.trim().startsWith('• ')) {
            elements.push(
                <div key={i} className="flex items-start gap-1.5 ml-2 my-0.5">
                    <span className="text-brand-500 mt-0.5 text-[10px]">●</span>
                    <span>{formatInlineText(line.trim().replace(/^[-*•]\s/, ''))}</span>
                </div>
            );
        } else if (/^\d+[\.\)]\s/.test(line.trim())) {
            elements.push(<div key={i} className="ml-2 my-0.5">{formatInlineText(line.trim())}</div>);
        } else if (line.trim().startsWith('✔') || line.trim().startsWith('✅')) {
            elements.push(
                <div key={i} className="flex items-start gap-1.5 ml-2 my-0.5 text-emerald-600 dark:text-emerald-400">
                    <span className="mt-0.5">✔</span>
                    <span>{formatInlineText(line.trim().replace(/^[✔✅]\s*/, ''))}</span>
                </div>
            );
        } else if (line.trim().startsWith('❌') || line.trim().startsWith('✗')) {
            elements.push(
                <div key={i} className="flex items-start gap-1.5 ml-2 my-0.5 text-red-600 dark:text-red-400">
                    <span className="mt-0.5">❌</span>
                    <span>{formatInlineText(line.trim().replace(/^[❌✗]\s*/, ''))}</span>
                </div>
            );
        } else if (line.trim() === '') {
            elements.push(<div key={i} className="h-1.5" />);
        } else {
            elements.push(<p key={i} className="my-0.5">{formatInlineText(line)}</p>);
        }
    }

    if (inTable && tableRows.length > 0) {
        elements.push(renderTable(tableRows, 'table-end'));
    }

    return <div>{elements}</div>;
}

function renderTable(rows, key) {
    return (
        <div key={key} className="overflow-x-auto my-2">
            <table className="w-full text-[11px] border-collapse">
                <thead>
                    <tr>
                        {rows[0]?.map((cell, ci) => (
                            <th key={ci} className="text-left p-2 font-semibold border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}>{cell}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.slice(1).map((row, ri) => (
                        <tr key={ri}>
                            {row.map((cell, ci) => (
                                <td key={ci} className="p-2 border-b" style={{ borderColor: 'var(--border)' }}>{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function formatInlineText(text) {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} style={{ color: 'var(--text-primary)' }}>{part.slice(2, -2)}</strong>;
        }
        return part;
    });
}

function parseAnalysisResult(text) {
    const sectionIcons = {
        'review parameters': '📋', 'ratings': '📊', 'rating': '📊', 'detailed review': '📝',
        'error': '❌', 'issue': '⚠️', 'improvement': '💡', 'suggestion': '💡',
        'faculty summary': '🎓', 'final summary': '🎓', 'summary': '📋',
        'spelling': '✏️', 'grammar': '📖', 'conceptual': '🔬', 'formatting': '📐',
        'correction': '✅', 'quality score': '⭐', 'overall': '⭐', 'conclusion': '🏁',
        'status': '🏷️',
    };

    const lines = text.split('\n');
    const sections = [];
    let currentSection = null;

    for (const line of lines) {
        const headerMatch = line.match(/^#{1,3}\s+(.+)/);
        if (headerMatch) {
            if (currentSection) sections.push(currentSection);
            const title = headerMatch[1].replace(/^[\d.]+\s*/, '').replace(/^[📋📊📝❌💡🎓✏️📖🔬📐✅⭐🏁⚠️🏷️]\s*/, '');
            const titleLower = title.toLowerCase();
            let icon = '📄';
            for (const [keyword, emoji] of Object.entries(sectionIcons)) {
                if (titleLower.includes(keyword)) { icon = emoji; break; }
            }
            currentSection = { title, icon, content: '' };
        } else if (currentSection) {
            currentSection.content += line + '\n';
        } else if (line.trim()) {
            currentSection = { title: 'Overview', icon: '📋', content: line + '\n' };
        }
    }
    if (currentSection) sections.push(currentSection);
    sections.forEach((s) => { s.content = s.content.trim(); });
    return sections.filter((s) => s.content.length > 0);
}
