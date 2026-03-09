/**
 * PDF utility functions using PDF.js
 * Uses npm pdfjs-dist with CDN worker to avoid webpack issues
 */

let pdfjsLib = null;

/**
 * Get PDF.js library (lazy loaded, client-side only)
 */
async function getPdfjs() {
    if (pdfjsLib) return pdfjsLib;

    // Dynamic import with specific entry point
    const pdfjs = await import('pdfjs-dist/build/pdf.mjs');

    // Use CDN for the worker to avoid webpack bundling issues
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

    pdfjsLib = pdfjs;
    return pdfjsLib;
}

/**
 * Load a PDF file and return the document proxy
 * @param {File|ArrayBuffer} source - PDF file or ArrayBuffer
 * @returns {Promise<PDFDocumentProxy>}
 */
export async function loadPdf(source) {
    const pdfjs = await getPdfjs();

    let data;
    if (source instanceof File) {
        data = await source.arrayBuffer();
    } else {
        data = source;
    }

    const loadingTask = pdfjs.getDocument({ data });
    const pdf = await loadingTask.promise;
    return pdf;
}

/**
 * Get the total number of pages in a PDF
 * @param {PDFDocumentProxy} pdf
 * @returns {number}
 */
export function getPageCount(pdf) {
    return pdf.numPages;
}

/**
 * Render a specific PDF page to a canvas and return as base64 image
 * @param {PDFDocumentProxy} pdf
 * @param {number} pageNumber - 1-indexed page number
 * @param {number} scale - Render scale (default 2 for good quality)
 * @returns {Promise<{base64: string, width: number, height: number}>}
 */
export async function renderPageToBase64(pdf, pageNumber, scale = 2) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
        canvasContext: context,
        viewport: viewport,
    }).promise;

    const base64 = canvas.toDataURL('image/jpeg', 0.85);

    canvas.width = 0;
    canvas.height = 0;

    return {
        base64,
        width: viewport.width,
        height: viewport.height,
    };
}

/**
 * Generate thumbnail for a PDF page (lower quality/size)
 * @param {PDFDocumentProxy} pdf
 * @param {number} pageNumber
 * @returns {Promise<string>} - base64 thumbnail
 */
export async function renderPageThumbnail(pdf, pageNumber) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 0.4 });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
        canvasContext: context,
        viewport: viewport,
    }).promise;

    const base64 = canvas.toDataURL('image/jpeg', 0.6);

    canvas.width = 0;
    canvas.height = 0;

    return base64;
}

/**
 * Generate thumbnails for all pages of a PDF
 * @param {PDFDocumentProxy} pdf
 * @returns {Promise<string[]>} - Array of base64 thumbnails
 */
export async function generateAllThumbnails(pdf) {
    const thumbnails = [];
    const numPages = pdf.numPages;

    for (let i = 1; i <= numPages; i++) {
        const thumb = await renderPageThumbnail(pdf, i);
        thumbnails.push(thumb);
    }

    return thumbnails;
}

/**
 * Extract embedded text from a PDF page using PDF.js getTextContent().
 * This is lossless for digitally-created PDFs (not scanned images).
 * @param {PDFDocumentProxy} pdf
 * @param {number} pageNumber - 1-indexed page number
 * @returns {Promise<string>} - Extracted text from the page
 */
export async function extractPageText(pdf, pageNumber) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();

    if (!textContent || !textContent.items || textContent.items.length === 0) {
        return '';
    }

    // Group text items by their Y position to reconstruct lines
    const lines = [];
    let currentLine = [];
    let lastY = null;

    for (const item of textContent.items) {
        if (!item.str && item.str !== '') continue;

        const y = Math.round(item.transform[5]); // Y position

        if (lastY !== null && Math.abs(y - lastY) > 3) {
            // New line detected
            if (currentLine.length > 0) {
                lines.push(currentLine.map(i => i.str).join(''));
            }
            currentLine = [];
        }

        currentLine.push(item);
        lastY = y;
    }

    // Push last line
    if (currentLine.length > 0) {
        lines.push(currentLine.map(i => i.str).join(''));
    }

    return lines.join('\n');
}

/**
 * Extract embedded text from all selected pages of a PDF.
 * Returns per-page text array. Pages with no embedded text return empty strings.
 * @param {PDFDocumentProxy} pdf
 * @param {number[]} pageNumbers - Array of 1-indexed page numbers
 * @returns {Promise<string[]>} - Array of extracted text per page
 */
export async function extractAllPagesText(pdf, pageNumbers) {
    const texts = [];
    for (const pageNum of pageNumbers) {
        const text = await extractPageText(pdf, pageNum);
        texts.push(text);
    }
    return texts;
}

/**
 * Determine if a page has enough embedded text to skip OCR.
 * A threshold of 50 chars indicates the page likely has real text content.
 * @param {string} pageText - Text extracted via getTextContent
 * @returns {boolean}
 */
export function pageHasEmbeddedText(pageText) {
    const cleaned = (pageText || '').replace(/\s+/g, '').trim();
    return cleaned.length >= 50;
}

/**
 * Detect if a page likely contains mathematical content.
 * Checks for math-related Unicode characters, keywords, and patterns.
 * Used to decide whether to render at higher resolution and run math refinement.
 * @param {string} pageText - Text from native extraction or OCR
 * @returns {boolean}
 */
export function pageHasMathContent(pageText) {
    if (!pageText) return false;
    const text = pageText.toLowerCase();

    // Check for math-related Unicode characters
    const mathUnicode = /[∫∑∏√∂∇∆∞≤≥≠≈±×÷∈∉⊂⊃∪∩∀∃αβγδεζηθλμνπρσφψωΣΔΩ]/;
    if (mathUnicode.test(pageText)) return true;

    // Check for common math expression patterns
    const mathPatterns = [
        /x\s*[²³⁴⁵]/,           // x², x³ etc.
        /\^\s*\d/,               // ^2, ^3 power notation
        /\d+\/\d+/,             // fractions like 3/4
        /\\frac/,                // LaTeX frac
        /\\sqrt/,                // LaTeX sqrt
        /\\int/,                 // LaTeX integral
        /\\sum/,                 // LaTeX sum
        /\\lim/,                 // LaTeX limit
        /\\theta|\\alpha|\\beta|\\pi/, // LaTeX Greek
        /\$[^$]+\$/,            // Inline LaTeX $ ... $
        /sin|cos|tan|log|ln/i,  // Trig/log functions in math context
        /d[xy]\/d[xy]/,         // Derivatives dy/dx
        /\bintegrat/,           // "integrate", "integration"
        /\bdifferentiat/,       // "differentiate"
        /\bequation/,
        /\bformula/,
        /\bmatrix|\bdeterminant/,
        /\bpolynomial/,
        /\bquadratic/,
        /\btrigonometr/,
        /\bcalculus/,
    ];

    let mathHits = 0;
    for (const pattern of mathPatterns) {
        if (pattern.test(text) || pattern.test(pageText)) mathHits++;
    }

    return mathHits >= 2;
}
