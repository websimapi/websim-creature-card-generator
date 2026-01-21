window.DesignForm = function({
    activeTab,
    speciesList,
    selectedSpecies, setSelectedSpecies,
    selectedVariant, setSelectedVariant,
    imageStyle, setImageStyle,
    details, setDetails,
    sourceImage, setSourceImage,
    onClearRemix,
    sourceDescription,
    includeSourceDescription, setIncludeSourceDescription,
    loadingStep,
    onGenerate,
    onOpenModal,
    error,
    imageStyles
}) {
    // Helper to get variants for the selected species
    const getCurrentVariants = () => {
        const species = speciesList.find(s => s.name === selectedSpecies);
        return species ? species.variants : [];
    };

    return (
        <div className={`flex-col md:flex bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-orange-50 overflow-y-auto no-scrollbar md:w-1/2 overscroll-contain
            ${activeTab === 'edit' ? 'flex' : 'hidden'}`}>
            
            <div className="flex flex-col h-full">
                <div className="flex-1 space-y-3">
                    <h2 className="text-lg font-bold text-charcoal">Design Creature</h2>
                    
                    {/* Species Selection */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Species</label>
                            <div className="flex gap-2">
                                <button onClick={() => onOpenModal('species', 'edit')} className="text-gray-400 hover:text-charcoal text-[10px] md:text-xs font-bold flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-full hover:bg-gray-100 transition-colors" title="Edit current species">
                                    ✏️ Edit
                                </button>
                                <button onClick={() => onOpenModal('species', 'add')} className="text-coral hover:text-orange-700 text-[10px] md:text-xs font-bold flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded-full hover:bg-orange-100 transition-colors">
                                    + New
                                </button>
                            </div>
                        </div>
                        <select 
                            value={selectedSpecies} 
                            onChange={(e) => setSelectedSpecies(e.target.value)}
                            className="w-full p-2 bg-mint rounded-lg border-none focus:ring-2 focus:ring-coral text-sm"
                        >
                            {speciesList.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                        </select>
                    </div>

                    {/* Variant Selection */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Variant</label>
                                <div className="flex gap-1">
                                    <button onClick={() => onOpenModal('variant', 'edit')} className="text-gray-400 hover:text-charcoal text-[10px] font-bold px-1 rounded hover:bg-gray-100" title="Edit current variant">✏️</button>
                                    <button onClick={() => onOpenModal('variant', 'add')} className="text-coral hover:text-orange-700 text-[10px] font-bold px-1 rounded hover:bg-orange-100">+</button>
                                </div>
                            </div>
                            <select 
                                value={selectedVariant} 
                                onChange={(e) => setSelectedVariant(e.target.value)}
                                className="w-full p-2 bg-mint rounded-lg border-none focus:ring-2 focus:ring-coral text-sm"
                            >
                                {getCurrentVariants().map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Style</label>
                            <select 
                                value={imageStyle} 
                                onChange={(e) => setImageStyle(e.target.value)}
                                className="w-full p-2 bg-mint rounded-lg border-none focus:ring-2 focus:ring-coral text-sm"
                            >
                                {imageStyles.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col min-h-0">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                            Personality / Details
                        </label>
                        <textarea
                            value={details}
                            onChange={(e) => setDetails(e.target.value.slice(0, 300))}
                            placeholder="E.g. Magical, loves sparkles, wears a tiny hat..."
                            className="w-full h-20 md:h-24 p-3 bg-mint rounded-lg border-none focus:ring-2 focus:ring-coral resize-none text-sm placeholder-gray-400 mb-2"
                        />
                        
                        {sourceImage && (
                            <div className="space-y-2 mb-2">
                                <div className="bg-lavender/50 rounded-lg p-2 flex items-center gap-3 border border-lavender">
                                    <img src={sourceImage} className="w-10 h-10 rounded-md object-cover bg-white" />
                                    <div className="flex-1">
                                        <div className="text-[10px] font-bold text-charcoal uppercase">Remixing Source</div>
                                        <div className="text-[10px] text-gray-500">Image will guide generation</div>
                                    </div>
                                    <button 
                                        onClick={onClearRemix || (() => setSourceImage(null))}
                                        className="text-gray-400 hover:text-red-400 p-1"
                                        title="Remove source image"
                                    >
                                        ✕
                                    </button>
                                </div>
                                {sourceDescription && (
                                    <div className="flex items-center gap-2 px-1">
                                        <input 
                                            type="checkbox" 
                                            id="includeDesc"
                                            checked={includeSourceDescription}
                                            onChange={(e) => setIncludeSourceDescription(e.target.checked)}
                                            className="accent-coral rounded cursor-pointer"
                                        />
                                        <label htmlFor="includeDesc" className="text-[10px] font-bold text-gray-500 uppercase tracking-wider cursor-pointer select-none">
                                            Include Original Personality
                                        </label>
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="text-right text-[10px] text-gray-400 mt-1">{300 - details.length} chars left</div>
                    </div>
                </div>

                <div className="mt-4 pt-2 border-t border-gray-50 shrink-0">
                    <button
                        onClick={onGenerate}
                        disabled={loadingStep > 0}
                        className={`w-full py-3 rounded-xl font-bold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2
                            ${loadingStep > 0 ? 'bg-gray-100 text-gray-400' : 'bg-coral text-white hover:bg-orange-600'}`}
                    >
                        {loadingStep === 0 ? (sourceImage ? '🎨 Remix & Generate' : '✨ Generate') : 'Creating Magic...'}
                    </button>
                    {error && <div className="text-red-500 text-xs text-center mt-2">{error}</div>}
                </div>
            </div>
        </div>
    );
};