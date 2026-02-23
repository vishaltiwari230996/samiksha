'use client';

export default function BookMetadataForm({ metadata, onMetadataChange }) {
    const examCategories = [
        'JEE Main', 'JEE Advanced', 'NEET', 'BITSAT', 'CUET',
        'Class 10 CBSE', 'Class 12 CBSE',
        'SSC CGL', 'SSC CHSL', 'SSC GD', 'SSC MTS',
        'IBPS PO', 'IBPS Clerk', 'SBI PO', 'SBI Clerk',
        'Railways RRB', 'TET', 'CTET', 'UPTET',
        'CDS', 'NDA', 'UPSC', 'State PSC',
        'Olympiad', 'NTSE', 'KVPY',
        'Other',
    ];

    const subjects = [
        'Physics', 'Chemistry', 'Mathematics', 'Biology',
        'English', 'Reasoning', 'General Knowledge', 'Quantitative Aptitude',
        'Science', 'Social Science', 'Computer Aptitude', 'Pedagogy',
        'Hindi', 'History', 'Geography', 'Economics', 'Polity',
        'Other',
    ];

    const bookTypes = [
        'Theory + Questions',
        'Only Questions',
        'Questions + Answers',
        'Questions + Answers + Solutions',
        'Mock Test',
        'Practice Set',
        'Chapter Notes',
        'Complete Book',
        'Full Book or Chapter',
    ];

    const handleChange = (field, value) => {
        onMetadataChange({ ...metadata, [field]: value });
    };

    return (
        <div className="space-y-3">
            <h3 className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
                </svg>
                Document Metadata
            </h3>

            {/* Exam Category */}
            <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                    Exam Category *
                </label>
                <select
                    value={metadata.examCategory || ''}
                    onChange={(e) => handleChange('examCategory', e.target.value)}
                    className="input-field text-xs"
                >
                    <option value="">Select exam category...</option>
                    {examCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                    ))}
                </select>
            </div>

            {/* Subject */}
            <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                    Subject *
                </label>
                <select
                    value={metadata.subject || ''}
                    onChange={(e) => handleChange('subject', e.target.value)}
                    className="input-field text-xs"
                >
                    <option value="">Select subject...</option>
                    {subjects.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                    ))}
                </select>
            </div>

            {/* Book Type */}
            <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                    Book / Paper Type *
                </label>
                <select
                    value={metadata.bookType || ''}
                    onChange={(e) => handleChange('bookType', e.target.value)}
                    className="input-field text-xs"
                >
                    <option value="">Select type...</option>
                    {bookTypes.map((type) => (
                        <option key={type} value={type}>{type}</option>
                    ))}
                </select>
            </div>

            {/* Book Features */}
            <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                    Book Features (optional)
                </label>
                <input
                    type="text"
                    value={metadata.bookFeatures || ''}
                    onChange={(e) => handleChange('bookFeatures', e.target.value)}
                    placeholder="e.g., 5 papers, mind maps, detailed theory..."
                    className="input-field text-xs"
                />
            </div>

            {/* Custom Review Parameters */}
            <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                    Custom Review Parameters (optional)
                </label>
                <textarea
                    value={metadata.customParameters || ''}
                    onChange={(e) => handleChange('customParameters', e.target.value)}
                    placeholder="Add custom parameters for review, one per line..."
                    className="input-field text-xs resize-none"
                    rows={3}
                />
            </div>
        </div>
    );
}
