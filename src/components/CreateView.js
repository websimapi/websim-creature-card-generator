const IMAGE_STYLES = [
    "Digital Painting", "Hyper Realistic", "Photorealistic", "3D Render", 
    "Concept Art", "Anime / Manga", "Cartoon / Comic Style", "Watercolor", 
    "Oil Painting", "Pencil Sketch / Line Art", "Low Poly", 
    "Isometric Illustration", "Surreal / Dreamlike", "Fantasy Art", 
    "Sci-Fi Illustration", "Minimalist", "Matte Painting", "Pixel Art",
    "Coloring Book (B&W Outline)"
];

window.CreateView = function({ onSaved }) {
    const { useState, useEffect } = window.React;
    const { generateCreatureDescription, generateCreatureImage } = window.AI;
    const { saveCard, getSpeciesData, saveSpeciesData } = window.Storage;
    const Card = window.Card;

    const [speciesList, setSpeciesList] = useState([]);
    const [selectedSpecies, setSelectedSpecies] = useState("");
    const [selectedVariant, setSelectedVariant] = useState("");
    
    const [imageStyle, setImageStyle] = useState(IMAGE_STYLES[0]);
    const [details, setDetails] = useState("");
    const [loadingStep, setLoadingStep] = useState(0); 
    const [generatedData, setGeneratedData] = useState(null);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('edit');

    // Modal state for adding new species/variant
    const [showAddModal, setShowAddModal] = useState(null); // 'species' | 'variant' | null
    const [newItemName, setNewItemName] = useState("");
    const [newItemContext, setNewItemContext] = useState("");

    useEffect(() => {
        const loadSpecies = async () => {
            const data = await getSpeciesData();
            setSpeciesList(data);
            if (data.length > 0) {
                setSelectedSpecies(data[0].name);
                if (data[0].variants.length > 0) {
                    setSelectedVariant(data[0].variants[0]);
                }
            }
        };
        loadSpecies();
    }, []);

    // Update variant when species changes
    useEffect(() => {
        const species = speciesList.find(s => s.name === selectedSpecies);
        if (species && species.variants.length > 0) {
            setSelectedVariant(species.variants[0]);
        } else {
            setSelectedVariant("");
        }
    }, [selectedSpecies, speciesList]);

    const getCurrentVariants = () => {
        const species = speciesList.find(s => s.name === selectedSpecies);
        return species ? species.variants : [];
    };

    const handleAddItem = async () => {
        if (!newItemName.trim()) return;
        
        const newName = newItemName.trim();
        let newList = [...speciesList];

        if (showAddModal === 'species') {
            // Check duplicate
            if (newList.some(s => s.name.toLowerCase() === newName.toLowerCase())) {
                alert("Species already exists!");
                return;
            }
            newList.push({ 
                name: newName, 
                context: newItemContext.trim(),
                variants: ["Standard"] 
            });
            await saveSpeciesData(newList);
            setSpeciesList(newList);
            setSelectedSpecies(newName);
        } else if (showAddModal === 'variant') {
            const speciesIndex = newList.findIndex(s => s.name === selectedSpecies);
            if (speciesIndex === -1) return;
            
            const variants = newList[speciesIndex].variants;
            if (variants.some(v => v.toLowerCase() === newName.toLowerCase())) {
                alert("Variant already exists!");
                return;
            }
            
            // Create deep copy for immutability
            const updatedSpecies = { ...newList[speciesIndex], variants: [...variants, newName] };
            newList[speciesIndex] = updatedSpecies;
            
            await saveSpeciesData(newList);
            setSpeciesList(newList);
            setSelectedVariant(newName);
        }

        setNewItemName("");
        setNewItemContext("");
        setShowAddModal(null);
    };

    const handleGenerate = async () => {
        if (!selectedSpecies || !selectedVariant) return;
        setError(null);
        setLoadingStep(1);
        setGeneratedData(null);
        setActiveTab('preview'); 

        try {
            const currentSpeciesObj = speciesList.find(s => s.name === selectedSpecies);
            const speciesContext = currentSpeciesObj ? currentSpeciesObj.context : "";

            const textData = await generateCreatureDescription(selectedSpecies, selectedVariant, details, imageStyle, speciesContext);
            setGeneratedData({ ...textData, species: selectedSpecies, variant: selectedVariant, imageUrl: null });
            setLoadingStep(2);
            const imageUrl = await generateCreatureImage(textData.visual_prompt, imageStyle);
            setGeneratedData(prev => ({ ...prev, imageUrl }));
            setLoadingStep(0);
        } catch (err) {
            setError(err.message);
            setLoadingStep(0);
            setActiveTab('edit'); 
        }
    };

    const handleSave = async () => {
        if (!generatedData || !generatedData.imageUrl) return;
        setLoadingStep(3);
        try {
            // Map generic structure to Card props
            // 'breed' prop is used for backward compatibility or display text
            const cardData = {
                ...generatedData,
                breed: generatedData.variant, // For backward compat with gallery
                species: generatedData.species
            };
            await saveCard(cardData);
            setLoadingStep(0);
            onSaved();
        } catch (err) {
            console.error(err);
            setError("Failed to save card.");
            setLoadingStep(0);
        }
    };

    return (
        <div className="h-full flex flex-col p-2 md:p-4 overflow-hidden relative">
            
            {/* Add Item Modal */}
            {showAddModal && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200">
                        <h3 className="text-lg font-bold text-charcoal mb-4">
                            Add New {showAddModal === 'species' ? 'Species' : 'Variant'}
                        </h3>
                        <input
                            type="text"
                            autoFocus
                            placeholder={showAddModal === 'species' ? "Species Name (e.g. Tree Frog)..." : "Variant Name (e.g. Amazonian)..."}
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
                            className="w-full p-3 bg-mint rounded-xl border-none focus:ring-2 focus:ring-coral mb-4"
                        />

                        {showAddModal === 'species' && (
                            <div className="mb-4">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                                    Species Context / Lore (Optional)
                                </label>
                                <textarea
                                    placeholder="Describe how this species generally looks, behaves, or where they live. This helps the AI understand your custom species better!"
                                    value={newItemContext}
                                    onChange={(e) => setNewItemContext(e.target.value)}
                                    className="w-full p-3 bg-mint rounded-xl border-none focus:ring-2 focus:ring-coral resize-none h-32 text-sm"
                                />
                            </div>
                        )}

                        <div className="flex gap-2">
                            <button 
                                onClick={() => { setShowAddModal(null); setNewItemName(""); setNewItemContext(""); }}
                                className="flex-1 py-2 text-gray-500 font-bold hover:bg-gray-100 rounded-lg"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleAddItem}
                                className="flex-1 py-2 bg-coral text-white font-bold rounded-lg hover:bg-orange-600"
                            >
                                Add +
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile Tabs */}
            <div className="md:hidden flex bg-white rounded-xl p-1 mb-2 shrink-0 shadow-sm border border-gray-100">
                <button 
                    onClick={() => setActiveTab('edit')}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'edit' ? 'bg-lavender text-charcoal shadow-sm' : 'text-gray-400'}`}
                >
                    ✏️ Edit
                </button>
                <button 
                    onClick={() => setActiveTab('preview')}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'preview' ? 'bg-peach text-charcoal shadow-sm' : 'text-gray-400'}`}
                >
                    🎨 Preview
                </button>
            </div>

            <div className="flex-1 flex flex-col md:flex-row gap-3 md:gap-6 min-h-0 overflow-hidden">
                
                {/* Input Section */}
                <div className={`flex-col md:flex bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-orange-50 overflow-y-auto no-scrollbar md:w-1/2 overscroll-contain
                    ${activeTab === 'edit' ? 'flex' : 'hidden'}`}>
                    
                    <div className="flex flex-col h-full">
                        <div className="flex-1 space-y-3">
                            <h2 className="text-lg font-bold text-charcoal">Design Creature</h2>
                            
                            {/* Species Selection */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Species</label>
                                    <button onClick={() => setShowAddModal('species')} className="text-coral hover:text-orange-700 text-xs font-bold">+ New Species</button>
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
                                        <button onClick={() => setShowAddModal('variant')} className="text-coral hover:text-orange-700 text-xs font-bold px-1 rounded hover:bg-orange-100">+</button>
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
                                        {IMAGE_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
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
                                    className="w-full h-24 md:h-32 p-3 bg-mint rounded-lg border-none focus:ring-2 focus:ring-coral resize-none text-sm placeholder-gray-400"
                                />
                                <div className="text-right text-[10px] text-gray-400 mt-1">{300 - details.length} chars left</div>
                            </div>
                        </div>

                        <div className="mt-4 pt-2 border-t border-gray-50 shrink-0">
                            <button
                                onClick={handleGenerate}
                                disabled={loadingStep > 0}
                                className={`w-full py-3 rounded-xl font-bold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2
                                    ${loadingStep > 0 ? 'bg-gray-100 text-gray-400' : 'bg-coral text-white hover:bg-orange-600'}`}
                            >
                                {loadingStep === 0 ? '✨ Generate' : 'Creating Magic...'}
                            </button>
                            {error && <div className="text-red-500 text-xs text-center mt-2">{error}</div>}
                        </div>
                    </div>
                </div>

                {/* Preview Section */}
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
                                    onClick={() => { setGeneratedData(null); setActiveTab('edit'); }}
                                    className="flex-1 py-3 text-gray-500 font-bold hover:bg-gray-200 rounded-lg text-sm"
                                >
                                    Discard
                                </button>
                                <button 
                                    onClick={handleSave}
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
            </div>
        </div>
    );
}