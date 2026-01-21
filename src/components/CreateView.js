const IMAGE_STYLES = [
    "Digital Painting", "Hyper Realistic", "Photorealistic", "3D Render", 
    "Concept Art", "Anime / Manga", "Cartoon / Comic Style", "Watercolor", 
    "Oil Painting", "Pencil Sketch / Line Art", "Low Poly", 
    "Isometric Illustration", "Surreal / Dreamlike", "Fantasy Art", 
    "Sci-Fi Illustration", "Minimalist", "Matte Painting", "Pixel Art",
    "Coloring Book (B&W Outline)"
];

window.CreateView = function({ onSaved, initialData }) {
    const { useState, useEffect } = window.React;
    const { generateCreatureDescription, generateCreatureImage } = window.AI;
    const { saveCard, getSpeciesData, saveSpeciesData } = window.Storage;
    const Card = window.Card;

    const [speciesList, setSpeciesList] = useState([]);
    const [selectedSpecies, setSelectedSpecies] = useState("");
    const [selectedVariant, setSelectedVariant] = useState("");
    
    const [imageStyle, setImageStyle] = useState(IMAGE_STYLES[0]);
    const [details, setDetails] = useState("");
    const [sourceImage, setSourceImage] = useState(null);

    const [loadingStep, setLoadingStep] = useState(0); 
    const [generatedData, setGeneratedData] = useState(null);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('edit');

    // Populate from Remix data if available
    useEffect(() => {
        if (initialData && speciesList.length > 0) {
            // Attempt to match species
            const speciesExists = speciesList.some(s => s.name === initialData.species);
            if (speciesExists) {
                setSelectedSpecies(initialData.species);
                // Delay setting variant slightly to bypass the validation effect below
                setTimeout(() => {
                    const species = speciesList.find(s => s.name === initialData.species);
                    if (species && species.variants.includes(initialData.breed || initialData.variant)) {
                        setSelectedVariant(initialData.breed || initialData.variant);
                    }
                }, 50);
            }
            
            setDetails(initialData.description || "");
            setSourceImage(initialData.imageUrl);
        }
    }, [initialData, speciesList]);

    // Modal state for adding new species/variant
    const [showAddModal, setShowAddModal] = useState(null); // 'species' | 'variant' | null
    const [newItemName, setNewItemName] = useState("");
    const [newItemContext, setNewItemContext] = useState("");
    const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'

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

    // Update variant when species changes (robustly)
    useEffect(() => {
        const species = speciesList.find(s => s.name === selectedSpecies);
        if (species) {
            // Only change variant if current selection is invalid for this species
            if (!species.variants.includes(selectedVariant)) {
                if (species.variants.length > 0) {
                    setSelectedVariant(species.variants[0]);
                } else {
                    setSelectedVariant("");
                }
            }
        } else {
            setSelectedVariant("");
        }
    }, [selectedSpecies, speciesList]); // Removed selectedVariant dependency to prevent overwriting remix data

    const getCurrentVariants = () => {
        const species = speciesList.find(s => s.name === selectedSpecies);
        return species ? species.variants : [];
    };

    const openModal = (type, mode = 'add') => {
        setModalMode(mode);
        setShowAddModal(type);
        
        if (mode === 'edit') {
            if (type === 'species') {
                const current = speciesList.find(s => s.name === selectedSpecies);
                if (current) {
                    setNewItemName(current.name);
                    setNewItemContext(current.context || "");
                }
            } else if (type === 'variant') {
                setNewItemName(selectedVariant);
                setNewItemContext("");
            }
        } else {
            setNewItemName("");
            setNewItemContext("");
        }
    };

    const handleDeleteItem = async () => {
        if (!confirm(`Are you sure you want to delete this ${showAddModal === 'species' ? 'species' : 'variant'}?`)) return;

        let newList = [...speciesList];
        
        if (showAddModal === 'species') {
            newList = newList.filter(s => s.name !== selectedSpecies);
            await saveSpeciesData(newList);
            setSpeciesList(newList);
            if (newList.length > 0) setSelectedSpecies(newList[0].name);
            else setSelectedSpecies("");
        } else if (showAddModal === 'variant') {
             const speciesIndex = newList.findIndex(s => s.name === selectedSpecies);
             if (speciesIndex === -1) return;
             
             const variants = newList[speciesIndex].variants.filter(v => v !== selectedVariant);
             newList[speciesIndex] = { ...newList[speciesIndex], variants };
             
             await saveSpeciesData(newList);
             setSpeciesList(newList);
             if (variants.length > 0) setSelectedVariant(variants[0]);
             else setSelectedVariant("");
        }
        setShowAddModal(null);
    };

    const handleSaveItem = async () => {
        if (!newItemName.trim()) return;
        const newName = newItemName.trim();
        let newList = [...speciesList];

        if (showAddModal === 'species') {
            if (modalMode === 'add') {
                if (newList.some(s => s.name.toLowerCase() === newName.toLowerCase())) {
                    alert("Species already exists!");
                    return;
                }
                newList.push({ name: newName, context: newItemContext.trim(), variants: ["Standard"] });
                await saveSpeciesData(newList);
                setSpeciesList(newList);
                setSelectedSpecies(newName);
            } else {
                // Edit
                const index = newList.findIndex(s => s.name === selectedSpecies);
                if (index !== -1) {
                    if (selectedSpecies.toLowerCase() !== newName.toLowerCase() && 
                        newList.some(s => s.name.toLowerCase() === newName.toLowerCase())) {
                        alert("Species name already exists!");
                        return;
                    }
                    newList[index] = { ...newList[index], name: newName, context: newItemContext.trim() };
                    await saveSpeciesData(newList);
                    setSpeciesList(newList);
                    setSelectedSpecies(newName);
                }
            }
        } else if (showAddModal === 'variant') {
            const speciesIndex = newList.findIndex(s => s.name === selectedSpecies);
            if (speciesIndex === -1) return;
            
            let variants = [...newList[speciesIndex].variants];
            
            if (modalMode === 'add') {
                if (variants.some(v => v.toLowerCase() === newName.toLowerCase())) {
                    alert("Variant already exists!");
                    return;
                }
                variants.push(newName);
                newList[speciesIndex] = { ...newList[speciesIndex], variants };
                await saveSpeciesData(newList);
                setSpeciesList(newList);
                setSelectedVariant(newName);
            } else {
                // Edit
                const vIndex = variants.findIndex(v => v === selectedVariant);
                if (vIndex !== -1) {
                    if (selectedVariant.toLowerCase() !== newName.toLowerCase() && 
                        variants.some(v => v.toLowerCase() === newName.toLowerCase())) {
                        alert("Variant name already exists!");
                        return;
                    }
                    variants[vIndex] = newName;
                    newList[speciesIndex] = { ...newList[speciesIndex], variants };
                    await saveSpeciesData(newList);
                    setSpeciesList(newList);
                    setSelectedVariant(newName);
                }
            }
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
            
            // Generate image, passing sourceImage if it exists (for remixing)
            const imageUrl = await generateCreatureImage(textData.visual_prompt, imageStyle, sourceImage);
            
            setGeneratedData(prev => ({ ...prev, imageUrl }));
            setLoadingStep(0);
        } catch (err) {
            console.error(err);
            setError(err.message || "Generation failed");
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
            
            {/* Add/Edit Item Modal */}
            {showAddModal && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-charcoal">
                                {modalMode === 'add' ? 'Add New' : 'Edit'} {showAddModal === 'species' ? 'Species' : 'Variant'}
                            </h3>
                            {modalMode === 'edit' && (
                                <button onClick={handleDeleteItem} className="text-red-400 hover:text-red-600 text-xs font-bold px-2 py-1 rounded hover:bg-red-50">
                                    🗑️ Delete
                                </button>
                            )}
                        </div>
                        
                        <input
                            type="text"
                            autoFocus
                            placeholder={showAddModal === 'species' ? "Species Name (e.g. Tree Frog)..." : "Variant Name (e.g. Amazonian)..."}
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveItem()}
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
                                onClick={handleSaveItem}
                                className="flex-1 py-2 bg-coral text-white font-bold rounded-lg hover:bg-orange-600"
                            >
                                {modalMode === 'add' ? 'Add +' : 'Save Changes'}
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
                                    <div className="flex gap-2">
                                        <button onClick={() => openModal('species', 'edit')} className="text-gray-400 hover:text-charcoal text-[10px] md:text-xs font-bold flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-full hover:bg-gray-100 transition-colors" title="Edit current species">
                                            ✏️ Edit
                                        </button>
                                        <button onClick={() => openModal('species', 'add')} className="text-coral hover:text-orange-700 text-[10px] md:text-xs font-bold flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded-full hover:bg-orange-100 transition-colors">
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
                                            <button onClick={() => openModal('variant', 'edit')} className="text-gray-400 hover:text-charcoal text-[10px] font-bold px-1 rounded hover:bg-gray-100" title="Edit current variant">✏️</button>
                                            <button onClick={() => openModal('variant', 'add')} className="text-coral hover:text-orange-700 text-[10px] font-bold px-1 rounded hover:bg-orange-100">+</button>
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
                                    className="w-full h-20 md:h-24 p-3 bg-mint rounded-lg border-none focus:ring-2 focus:ring-coral resize-none text-sm placeholder-gray-400 mb-2"
                                />
                                
                                {sourceImage && (
                                    <div className="bg-lavender/50 rounded-lg p-2 flex items-center gap-3 border border-lavender">
                                        <img src={sourceImage} className="w-10 h-10 rounded-md object-cover bg-white" />
                                        <div className="flex-1">
                                            <div className="text-[10px] font-bold text-charcoal uppercase">Remixing Source</div>
                                            <div className="text-[10px] text-gray-500">Image will guide generation</div>
                                        </div>
                                        <button 
                                            onClick={() => setSourceImage(null)}
                                            className="text-gray-400 hover:text-red-400 p-1"
                                            title="Remove source image"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                )}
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
                                {loadingStep === 0 ? (sourceImage ? '🎨 Remix & Generate' : '✨ Generate') : 'Creating Magic...'}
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