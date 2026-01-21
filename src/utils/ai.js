window.AI = {};

window.AI.generateCreatureDescription = async function(species, variant, details, imageStyle, speciesContext = "") {
    const systemPrompt = `You are a creative writer for a "Creature Card" generator. 
    Your goal is to create a short, whimsical personality profile for an animal or creature based on its species/variant and user-provided traits.
    
    Output MUST be valid JSON with the following schema:
    {
        "name": "A creative name for the creature",
        "description": "2-3 sentences describing personality, habits, or magical traits.",
        "visual_prompt": "A detailed image generation prompt for a creature portrait. Include species features, accessories, and setting mentioned. Style: ${imageStyle}."
    }
    `;

    const userMessage = `Species: ${species}. 
    Species Context/Lore: ${speciesContext || "Standard for this species"}.
    Variant/Breed: ${variant}.
    Requested Artistic Style: ${imageStyle}.
    Details/Traits: ${details || "Surprise me with something creative!"}.
    Make it unique and engaging.`;

    try {
        const completion = await websim.chat.completions.create({
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userMessage, json: true }
            ],
            json: true
        });

        return JSON.parse(completion.content);
    } catch (error) {
        console.error("AI Text Generation Failed:", error);
        throw new Error("Failed to generate creature details.");
    }
};

window.AI.generateCreatureImage = async function(visualPrompt, style = "") {
    try {
        let finalPrompt = visualPrompt;

        // "Sandwich" the prompt with heavy weighting for Coloring Book style
        // to ensure the model strictly adheres to black and white line art.
        if (style === "Coloring Book (B&W Outline)") {
            const prefix = "coloring book page, black and white, thick clean black outlines, white background, no shading, no greyscale, no color, ";
            const suffix = ", line art, monochrome, kids coloring page style, vector lines, high contrast, crisp lines";
            finalPrompt = `${prefix}${visualPrompt}${suffix}`;
        }

        const result = await websim.imageGen({
            prompt: finalPrompt,
            aspect_ratio: "1:1",
            width: 512,
            height: 512
        });
        return result.url;
    } catch (error) {
        console.error("AI Image Generation Failed:", error);
        throw new Error("Failed to generate creature image.");
    }
};