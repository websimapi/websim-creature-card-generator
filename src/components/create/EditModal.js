window.EditModal = function({ 
    isOpen,
    mode, // 'add' | 'edit'
    type, // 'species' | 'variant'
    initialName, 
    initialContext, 
    onClose, 
    onSave, 
    onDelete 
}) {
    const { useState, useEffect } = window.React;
    const [name, setName] = useState("");
    const [context, setContext] = useState("");

    useEffect(() => {
        if (isOpen) {
            setName(initialName || "");
            setContext(initialContext || "");
        }
    }, [isOpen, initialName, initialContext]);

    const handleSave = () => {
        onSave(name, context);
    };

    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-charcoal">
                        {mode === 'add' ? 'Add New' : 'Edit'} {type === 'species' ? 'Species' : 'Variant'}
                    </h3>
                    {mode === 'edit' && (
                        <button onClick={onDelete} className="text-red-400 hover:text-red-600 text-xs font-bold px-2 py-1 rounded hover:bg-red-50">
                            🗑️ Delete
                        </button>
                    )}
                </div>
                
                <input
                    type="text"
                    autoFocus
                    placeholder={type === 'species' ? "Species Name (e.g. Tree Frog)..." : "Variant Name (e.g. Amazonian)..."}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                    className="w-full p-3 bg-mint rounded-xl border-none focus:ring-2 focus:ring-coral mb-4"
                />

                {type === 'species' && (
                    <div className="mb-4">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                            Species Context / Lore (Optional)
                        </label>
                        <textarea
                            placeholder="Describe how this species generally looks, behaves, or where they live. This helps the AI understand your custom species better!"
                            value={context}
                            onChange={(e) => setContext(e.target.value)}
                            className="w-full p-3 bg-mint rounded-xl border-none focus:ring-2 focus:ring-coral resize-none h-32 text-sm"
                        />
                    </div>
                )}

                <div className="flex gap-2">
                    <button 
                        onClick={onClose}
                        className="flex-1 py-2 text-gray-500 font-bold hover:bg-gray-100 rounded-lg"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave}
                        className="flex-1 py-2 bg-coral text-white font-bold rounded-lg hover:bg-orange-600"
                    >
                        {mode === 'add' ? 'Add +' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};