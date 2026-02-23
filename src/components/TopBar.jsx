'use client';

import { useState } from 'react';
import { VISION_MODELS } from '@/lib/openrouter';

export default function TopBar({
    apiKey,
    onApiKeyChange,
    selectedModel,
    onModelChange,
    onRun,
    isProcessing,
    darkMode,
    onToggleDarkMode,
    canRun,
}) {
    const [showKey, setShowKey] = useState(false);
    const [saveKey, setSaveKey] = useState(true);

    return (
        <header className="glass-panel flex items-center gap-4 px-5 py-3 mx-4 mt-4 mb-3">
            {/* Logo / Title */}
            <div className="flex items-center gap-3 mr-2">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-md">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                </div>
                <div>
                    <h1 className="text-base font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
                        PW Samiksha
                    </h1>
                    <p className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        Document Review Engine
                    </p>
                </div>
            </div>

            <div className="h-8 w-px mx-1" style={{ background: 'var(--border)' }} />

            {/* API Key Input */}
            <div className="flex items-center gap-2 flex-1 max-w-xs">
                <div className="relative flex-1">
                    <input
                        type={showKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={(e) => onApiKeyChange(e.target.value)}
                        placeholder="OpenRouter API Key"
                        className="input-field pr-9 text-xs"
                    />
                    <button
                        onClick={() => setShowKey(!showKey)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 transition"
                        title={showKey ? 'Hide key' : 'Show key'}
                    >
                        {showKey ? (
                            <svg className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                            </svg>
                        ) : (
                            <svg className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            {/* Model Selection */}
            <div className="flex items-center gap-2 flex-1 max-w-xs">
                <select
                    value={selectedModel}
                    onChange={(e) => onModelChange(e.target.value)}
                    className="input-field text-xs cursor-pointer"
                >
                    {VISION_MODELS.map((model) => (
                        <option key={model.id} value={model.id}>
                            {model.provider} — {model.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 ml-auto">
                {/* Dark Mode Toggle */}
                <button
                    onClick={onToggleDarkMode}
                    className="p-2 rounded-lg transition-all duration-200 hover:scale-105"
                    style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
                    title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                >
                    {darkMode ? (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                        </svg>
                    ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                        </svg>
                    )}
                </button>

                {/* Run Button */}
                <button
                    onClick={onRun}
                    disabled={!canRun || isProcessing}
                    className="btn-primary text-xs px-5"
                >
                    {isProcessing ? (
                        <>
                            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Processing...
                        </>
                    ) : (
                        <>
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                            </svg>
                            Run Analysis
                        </>
                    )}
                </button>
            </div>
        </header>
    );
}
