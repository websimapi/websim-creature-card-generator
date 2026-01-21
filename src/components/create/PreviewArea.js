window.PreviewArea = function({
    activeTab,
    loadingStep,
    generatedData,
    onDiscard,
    onSave,
    setActiveTab // used to switch back to edit on discard if needed
}) {
    const Card = window.Card;

    return (
        <div className={`flex-col md:flex items-center justify-center bg-gray-50 rounded-2xl md:w-1/2 p-2 md:p-4 overflow-hidden
            ${activeTab === 'preview' ? 'flex h-full' : 'hidden'}`}>
            
            {loadingStep > 0 ? (
                <div className="text-center space-y-4">
                    <div className="text-5xl animate-bounce">🎨</div>
                    <h3 className="font-bold text-coral">
                        {loadingStep === 1 && "Dreaming up creature..."}
                        {loadingStep === 2 && "Drawing masterpiece..."}
                        {loadingStep === 3 && "Saving to collection..."}
                    </h3>
                </div>
            ) : generatedData ? (
                <div className="w-full max-w-sm flex flex-col h-full max-h-full">
                    <div className="flex-1 min-h-0 flex flex-col justify-center">
                        {/* Map generated data to card props */}
                        <Card data={{ 
                            ...generatedData, 
                            breed: generatedData.variant,
                            created_at: new Date().toISOString() 
                        }} />
                    </div>
                    <div className="flex gap-3 mt-3 shrink-0">
                        <button 
                            onClick={() => { onDiscard(); setActiveTab('edit'); }}
                            className="flex-1 py-3 text-gray-500 font-bold hover:bg-gray-200 rounded-lg text-sm"
                        >
                            Discard
                        </button>
                        <button 
                            onClick={onSave}
                            className="flex-1 py-3 bg-mint text-charcoal font-bold rounded-lg hover:bg-green-100 border border-green-200 text-sm"
                        >
                            💖 Save
                        </button>
                    </div>
                </div>
            ) : (
                <div className="text-center text-gray-400 opacity-60">
                    <div className="text-4xl mb-2">🐾</div>
                    <p className="text-sm">Preview area</p>
                </div>
            )}
        </div>
    );
};