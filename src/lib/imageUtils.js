/**
 * Image utility functions for resizing and compression
 * Optimizes images before sending to Vision LLM
 */

const MAX_DIMENSION = 2048;
const JPEG_QUALITY = 0.8;

/**
 * Read a File object and return as base64 data URL
 * @param {File} file - Image file
 * @returns {Promise<string>} - base64 data URL
 */
export function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
}

/**
 * Resize an image to fit within max dimensions while maintaining aspect ratio
 * Also compresses to JPEG for smaller payload
 * @param {string} base64DataUrl - Original base64 data URL
 * @param {number} maxDim - Maximum dimension (width or height)
 * @param {number} quality - JPEG quality (0-1)
 * @returns {Promise<string>} - Resized base64 data URL
 */
export function resizeImage(base64DataUrl, maxDim = MAX_DIMENSION, quality = JPEG_QUALITY) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            let { width, height } = img;

            // Calculate new dimensions
            if (width > maxDim || height > maxDim) {
                const ratio = Math.min(maxDim / width, maxDim / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            const resized = canvas.toDataURL('image/jpeg', quality);

            canvas.width = 0;
            canvas.height = 0;

            resolve(resized);
        };
        img.onerror = reject;
        img.src = base64DataUrl;
    });
}

/**
 * Process an uploaded image file: read, resize, and compress
 * @param {File} file - Image file
 * @returns {Promise<string>} - Optimized base64 data URL
 */
export async function processImageFile(file) {
    const base64 = await fileToBase64(file);
    const optimized = await resizeImage(base64);
    return optimized;
}

/**
 * Get image dimensions from a data URL
 * @param {string} dataUrl
 * @returns {Promise<{width: number, height: number}>}
 */
export function getImageDimensions(dataUrl) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.width, height: img.height });
        img.onerror = reject;
        img.src = dataUrl;
    });
}

/**
 * Estimate the size of a base64 string in KB
 * @param {string} base64String
 * @returns {number} - Size in KB
 */
export function estimateBase64SizeKB(base64String) {
    const base64 = base64String.split(',')[1] || base64String;
    const sizeInBytes = (base64.length * 3) / 4;
    return Math.round(sizeInBytes / 1024);
}

/**
 * Check if a file is a supported image type
 * @param {File} file
 * @returns {boolean}
 */
export function isSupportedImage(file) {
    const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    return supportedTypes.includes(file.type);
}

/**
 * Check if a file is a PDF
 * @param {File} file
 * @returns {boolean}
 */
export function isPdf(file) {
    return file.type === 'application/pdf';
}
