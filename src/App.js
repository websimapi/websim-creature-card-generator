window.App = function() {
    const { useState } = window.React;
    const CreateView = window.CreateView;
    const GalleryView = window.GalleryView;

    const [view, setView] = useState('create'); // 'create' | 'gallery'
    const [remixData, setRemixData] = useState(null);
    
    // Persistent draft state to prevent losing settings when switching views
    const [draft, setDraft] = useState({
        species: "",
        variant: "",
        style: "Digital Painting",
        details: "",
        sourceImage: null,
        sourceDescription: "",
        includeSourceDescription: true
    });

    const handleRemix = (card) => {
        setRemixData(card);
        // When remixing, we update the draft to match the card being remixed
        setDraft({
            species: card.species || "",
            variant: card.breed || card.variant || "",
            style: "Digital Painting",
            details: card.prompt_details || "",
            sourceImage: card.imageUrl,
            sourceDescription: card.description || "",
            includeSourceDescription: true
        });
        setView('create');
    };

    const handleCreateClick = () => {
        // Only clear if we aren't already on the create view
        // This allows clicking the logo/Create button to act as a "Back to Design"
        if (view !== 'create') {
            setRemixData(null);
            setView('create');
        }
    };

    const handleSaved = () => {
        setRemixData(null);
        // We can choose to clear draft here or keep it. Let's clear the source image at least.
        setDraft(prev => ({ ...prev, sourceImage: null, sourceDescription: "", details: "" }));
        setView('gallery');
    };

    return (
        <div className="h-screen w-full flex flex-col overflow-hidden bg-cream">
            {/* Header */}
            <header className="bg-white shadow-sm shrink-0 z-40">
                <div className="max-w-6xl mx-auto px-4 h-14 md:h-16 flex items-center justify-between">
                    <div 
                        className="flex items-center gap-2 cursor-pointer shrink-0" 
                        onClick={handleCreateClick}
                    >
                        <span className="text-2xl">🦁</span>
                        <h1 className="hidden sm:block text-xl font-bold tracking-tight text-charcoal">Creature Cards</h1>
                        <h1 className="sm:hidden text-lg font-bold tracking-tight text-charcoal">Creature Cards</h1>
                    </div>
                    
                    <nav className="flex items-center gap-1 md:gap-4">
                        <button 
                            onClick={handleCreateClick}
                            className={`px-3 md:px-4 py-2 text-sm md:text-base rounded-full font-semibold transition-colors
                                ${view === 'create' ? 'bg-lavender text-charcoal' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            Create
                        </button>
                        <button 
                            onClick={() => setView('gallery')}
                            className={`px-3 md:px-4 py-2 text-sm md:text-base rounded-full font-semibold transition-colors
                                ${view === 'gallery' ? 'bg-lavender text-charcoal' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            Collection
                        </button>
                    </nav>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 min-h-0 relative w-full max-w-6xl mx-auto overflow-hidden">
                {view === 'create' && (
                    <CreateView 
                        onSaved={handleSaved} 
                        initialData={remixData} 
                        draft={draft}
                        setDraft={setDraft}
                    />
                )}
                {view === 'gallery' && <GalleryView onRemix={handleRemix} />}
            </main>

            {/* Footer */}
            <footer className="bg-white py-1 border-t border-gray-100 shrink-0">
                <div className="text-center text-xs text-gray-400">
                    Made with 🧶 and 🐟 by AI
                </div>
            </footer>
        </div>
    );
}