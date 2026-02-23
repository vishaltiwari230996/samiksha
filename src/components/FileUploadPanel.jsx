'use client';

import { useState, useCallback, useRef } from 'react';
import { isSupportedImage, isPdf } from '@/lib/imageUtils';

export default function FileUploadPanel({
    files,
    onFilesAdded,
    onFileRemove,
    pdfThumbnails,
    selectedPages,
    onPageToggle,
    onSelectAllPages,
    currentPreview,
    onPreviewSelect,
}) {
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef(null);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    }, []);

    const handleDrop = useCallback(
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver(false);

            const droppedFiles = Array.from(e.dataTransfer.files);
            const validFiles = droppedFiles.filter(
                (f) => isSupportedImage(f) || isPdf(f)
            );

            if (validFiles.length === 0) {
                alert('Unsupported file type. Please upload JPG, PNG, or PDF files.');
                return;
            }

            onFilesAdded(validFiles);
        },
        [onFilesAdded]
    );

    const handleFileSelect = useCallback(
        (e) => {
            const selectedFiles = Array.from(e.target.files);
            const validFiles = selectedFiles.filter(
                (f) => isSupportedImage(f) || isPdf(f)
            );

            if (validFiles.length > 0) {
                onFilesAdded(validFiles);
            }

            e.target.value = '';
        },
        [onFilesAdded]
    );

    const hasPdf = files.some((f) => isPdf(f));
    const totalPages = pdfThumbnails.length;
    const selectedCount = selectedPages.length;

    return (
        <div className="flex flex-col h-full">
            {/* Upload Zone */}
            <div
                className={`
          relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer
          transition-all duration-200 mb-3
          ${isDragOver
                        ? 'border-brand-400 bg-brand-50 dark:bg-brand-900/20 scale-[1.01]'
                        : 'hover:border-brand-300 hover:bg-brand-50/50 dark:hover:bg-brand-900/10'
                    }
        `}
                style={!isDragOver ? { borderColor: 'var(--border)' } : {}}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                />

                <div className="flex flex-col items-center gap-2">
                    <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${isDragOver ? 'bg-brand-100 dark:bg-brand-900/40' : ''
                            }`}
                        style={!isDragOver ? { background: 'var(--bg-tertiary)' } : {}}
                    >
                        <svg className="w-6 h-6" style={{ color: isDragOver ? '#6366f1' : 'var(--text-muted)' }} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Drop files here or <span className="text-brand-500">browse</span>
                        </p>
                        <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                            JPG, PNG, PDF — Multi-page PDF supported
                        </p>
                    </div>
                </div>
            </div>

            {/* Uploaded Files List */}
            {files.length > 0 && (
                <div className="mb-3">
                    <h3 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Uploaded Files ({files.length})
                    </h3>
                    <div className="space-y-1.5 max-h-24 overflow-y-auto">
                        {files.map((file, index) => (
                            <div
                                key={index}
                                className="flex items-center gap-2 p-2 rounded-lg text-xs group cursor-pointer transition-colors"
                                style={{ background: 'var(--bg-tertiary)' }}
                                onClick={() => onPreviewSelect(index)}
                            >
                                <div className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                                    style={{ background: isPdf(file) ? '#ef4444' : '#3b82f6', color: 'white' }}
                                >
                                    {isPdf(file) ? (
                                        <span className="text-[8px] font-bold">PDF</span>
                                    ) : (
                                        <span className="text-[8px] font-bold">IMG</span>
                                    )}
                                </div>
                                <span className="flex-1 truncate font-medium" style={{ color: 'var(--text-primary)' }}>
                                    {file.name}
                                </span>
                                <span style={{ color: 'var(--text-muted)' }}>
                                    {(file.size / 1024).toFixed(0)} KB
                                </span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onFileRemove(index);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30 transition"
                                >
                                    <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* PDF Page Thumbnails */}
            {hasPdf && totalPages > 0 && (
                <div className="flex-1 min-h-0">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            Pages ({selectedCount}/{totalPages} selected)
                        </h3>
                        <button
                            onClick={onSelectAllPages}
                            className="text-[10px] font-medium text-brand-500 hover:text-brand-600 transition"
                        >
                            {selectedCount === totalPages ? 'Deselect All' : 'Select All'}
                        </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 overflow-y-auto max-h-[calc(100vh-480px)] pr-1">
                        {pdfThumbnails.map((thumb, index) => {
                            const pageNum = index + 1;
                            const isSelected = selectedPages.includes(pageNum);

                            return (
                                <div
                                    key={index}
                                    className={`
                    relative rounded-lg overflow-hidden cursor-pointer border-2 
                    transition-all duration-200 group
                    ${isSelected
                                            ? 'border-brand-500 shadow-md ring-1 ring-brand-300'
                                            : 'hover:border-brand-300'
                                        }
                  `}
                                    style={!isSelected ? { borderColor: 'var(--border)' } : {}}
                                    onClick={() => onPageToggle(pageNum)}
                                >
                                    <img
                                        src={thumb}
                                        alt={`Page ${pageNum}`}
                                        className="w-full h-auto"
                                    />
                                    {/* Page Number Badge */}
                                    <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                        {pageNum}
                                    </div>
                                    {/* Selection Checkbox */}
                                    <div className={`
                    absolute top-1 left-1 w-5 h-5 rounded-md flex items-center justify-center
                    transition-all duration-200
                    ${isSelected
                                            ? 'bg-brand-500 text-white'
                                            : 'bg-white/80 border border-gray-300 group-hover:border-brand-400'
                                        }
                  `}>
                                        {isSelected && (
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                            </svg>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Image Preview */}
            {files.length > 0 && !hasPdf && currentPreview && (
                <div className="flex-1 min-h-0 mt-2">
                    <h3 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Preview
                    </h3>
                    <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                        <img
                            src={currentPreview}
                            alt="Preview"
                            className="w-full h-auto max-h-[300px] object-contain"
                            style={{ background: 'var(--bg-tertiary)' }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
