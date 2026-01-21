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
    const EditModal = window.EditModal;
    const DesignForm = window.DesignForm;
    const PreviewArea = window.PreviewArea;

    const [speciesList, setSpeciesList] = useState([]);
    const [selectedSpecies, setSelectedSpecies] = useState("");
    const [selectedVariant, setSelectedVariant] = useState("");
    
    const [imageStyle, setImageStyle] = useState(IMAGE_STYLES[0]);
    const [details, setDetails] = useState("");
    const [sourceImage, setSourceImage] = useState(null);
    const [sourceDescription, setSourceDescription] = useState("");
    const [includeSourceDescription, setIncludeSourceDescription] = useState(true);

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
            
            // Remix Mode setup:
            setSourceDescription(initialData.description || "");
            setIncludeSourceDescription(true);
            setDetails(initialData.prompt_details || ""); // Populate with original prompt if available
            setSourceImage(initialData.imageUrl);
        }
    }, [initialData, speciesList]);

    // Modal state for adding new species/variant
    const [showAddModal, setShowAddModal] = useState(null); // 'species' | 'variant' | null
    // removed local state for newItemName/Context - managed by EditModal now
    const [modalInitialName, setModalInitialName] = useState("");
    const [modalInitialContext, setModalInitialContext] = useState("");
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

    // removed function getCurrentVariants() {} - moved to DesignForm

    const openModal = (type, mode = 'add') => {
        setModalMode(mode);
        setShowAddModal(type);
        
        if (mode === 'edit') {
            if (type === 'species') {
                const current = speciesList.find(s => s.name === selectedSpecies);
                if (current) {
                    setModalInitialName(current.name);
                    setModalInitialContext(current.context || "");
                }
            } else if (type === 'variant') {
                setModalInitialName(selectedVariant);
                setModalInitialContext("");
            }
        } else {
            setModalInitialName("");
            setModalInitialContext("");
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

    const handleClearRemix = () => {
        setSourceImage(null);
        setSourceDescription("");
        setIncludeSourceDescription(false);
    };

    const handleSaveItem = async (nameInput, contextInput) => {
        if (!nameInput.trim()) return;
        const newName = nameInput.trim();
        let newList = [...speciesList];

        if (showAddModal === 'species') {
            if (modalMode === 'add') {
                if (newList.some(s => s.name.toLowerCase() === newName.toLowerCase())) {
                    alert("Species already exists!");
                    return;
                }
                newList.push({ name: newName, context: contextInput.trim(), variants: ["Standard"] });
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
                    newList[index] = { ...newList[index], name: newName, context: contextInput.trim() };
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

        setModalInitialName("");
        setModalInitialContext("");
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

            const textData = await generateCreatureDescription(
                selectedSpecies, 
                selectedVariant, 
                details, 
                imageStyle, 
                speciesContext,
                includeSourceDescription ? sourceDescription : ""
            );
            setGeneratedData({ 
                ...textData, 
                species: selectedSpecies, 
                variant: selectedVariant, 
                imageUrl: null,
                prompt_details: details 
            });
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
            
            {/* Refactored: Moved modal logic/UI to EditModal */}
            <EditModal 
                isOpen={!!showAddModal}
                mode={modalMode}
                type={showAddModal}
                initialName={modalInitialName}
                initialContext={modalInitialContext}
                onClose={() => setShowAddModal(null)}
                onSave={handleSaveItem}
                onDelete={handleDeleteItem}
            />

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
                
                {/* Refactored: Moved Input Section to DesignForm */}
                <DesignForm 
                    activeTab={activeTab}
                    speciesList={speciesList}
                    selectedSpecies={selectedSpecies}
                    setSelectedSpecies={setSelectedSpecies}
                    selectedVariant={selectedVariant}
                    setSelectedVariant={setSelectedVariant}
                    imageStyle={imageStyle}
                    setImageStyle={setImageStyle}
                    details={details}
                    setDetails={setDetails}
                    sourceImage={sourceImage}
                    setSourceImage={setSourceImage} // Kept for prop compatibility if needed, but we use onClearRemix
                    onClearRemix={handleClearRemix}
                    sourceDescription={sourceDescription}
                    includeSourceDescription={includeSourceDescription}
                    setIncludeSourceDescription={setIncludeSourceDescription}
                    loadingStep={loadingStep}
                    onGenerate={handleGenerate}
                    onOpenModal={openModal}
                    error={error}
                    imageStyles={IMAGE_STYLES}
                />

                {/* Refactored: Moved Preview Section to PreviewArea */}
                <PreviewArea 
                    activeTab={activeTab}
                    loadingStep={loadingStep}
                    generatedData={generatedData}
                    onDiscard={() => setGeneratedData(null)}
                    onSave={handleSave}
                    setActiveTab={setActiveTab}
                />
            </div>
        </div>
    );
}