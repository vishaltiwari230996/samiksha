'use client';

export default function WorkflowIndicator({ currentStep, error, validationProgress }) {
    const steps = [
        { id: 'upload', label: 'Upload', icon: '📄' },
        { id: 'extract', label: 'OCR', icon: '🔍' },
        { id: 'structure', label: 'Structure', icon: '🏗️' },
        { id: 'tagging', label: 'Tag & Match', icon: '🏷️' },
        { id: 'validate', label: 'Validate', icon: '🧪' },
        { id: 'summary', label: 'Summary', icon: '🧠' },
        { id: 'results', label: 'Results', icon: '✅' },
    ];

    const stepIndex = steps.findIndex((s) => s.id === currentStep);

    return (
        <div className="glass-panel px-5 py-3 mx-4 mb-3">
            <div className="flex items-center justify-between">
                {steps.map((step, index) => {
                    const isActive = index === stepIndex;
                    const isComplete = index < stepIndex;
                    const isError = error && isActive;

                    return (
                        <div key={step.id} className="flex items-center flex-1">
                            <div className="flex items-center gap-2">
                                <div
                                    className={`
                                        w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold
                                        transition-all duration-300
                                        ${isError
                                            ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 ring-2 ring-red-400'
                                            : isComplete
                                                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                : isActive
                                                    ? 'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400 ring-2 ring-brand-400 animate-pulse-slow'
                                                    : ''
                                        }
                                    `}
                                    style={
                                        !isError && !isComplete && !isActive
                                            ? { background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }
                                            : {}
                                    }
                                >
                                    {isComplete ? (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                        </svg>
                                    ) : isError ? (
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    ) : (
                                        <span className="text-[11px]">{step.icon}</span>
                                    )}
                                </div>
                                <div>
                                    <p
                                        className={`text-[11px] font-semibold whitespace-nowrap ${isActive ? 'text-brand-600 dark:text-brand-400' : isComplete ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
                                        style={!isActive && !isComplete ? { color: 'var(--text-muted)' } : {}}
                                    >
                                        {step.label}
                                    </p>
                                    {/* Show validation progress inline */}
                                    {step.id === 'validate' && isActive && validationProgress && validationProgress.total > 0 && (
                                        <p className="text-[9px] text-brand-500 dark:text-brand-400 font-medium">
                                            {validationProgress.current}/{validationProgress.total}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {index < steps.length - 1 && (
                                <div className="flex-1 mx-2">
                                    <div
                                        className="h-0.5 rounded-full transition-all duration-500"
                                        style={{
                                            background: index < stepIndex ? 'var(--accent)' : 'var(--border)',
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {error && (
                <div className="mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 animate-slide-in">
                    <div className="flex items-start gap-2">
                        <svg className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                        </svg>
                        <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
