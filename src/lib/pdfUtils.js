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
