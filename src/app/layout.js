import './globals.css';

export const metadata = {
    title: 'PW Samiksha — Document Review & Proofreading',
    description: 'AI-powered OCR and proofreading tool for educational publication houses. Extract text from scanned documents and PDFs, detect errors, and generate structured review reports.',
    keywords: 'OCR, proofreading, document review, education, publishing, AI',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className="min-h-screen antialiased">
                {children}
            </body>
        </html>
    );
}
