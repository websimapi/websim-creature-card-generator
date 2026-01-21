window.AI = {};

window.AI.generateCreatureDescription = async function(species, variant, details, imageStyle, speciesContext = "", originalDescription = "") {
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
    ${originalDescription ? `Original Creature Personality (Use this as a base/inspiration, but adapt to new traits): ${originalDescription}.` : ""}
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

async function urlToDataUrl(url) {
    try {
        // Handle proxying if needed, but usually websim urls work directly or via fetch
        // Adding a timestamp to bypass simple cache issues if any
        const fetchUrl = url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
        const response = await fetch(fetchUrl);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.error("Failed to convert url to data url", e);
        return null;
    }
}

window.AI.generateCreatureImage = async function(visualPrompt, style = "", inputImageUrl = null) {
    try {
        let finalPrompt = visualPrompt;

        // "Sandwich" the prompt with heavy weighting for Coloring Book style
        // to ensure the model strictly adheres to black and white line art.
        if (style === "Coloring Book (B&W Outline)") {
            const prefix = "coloring book page, black and white, thick clean black outlines, white background, no shading, no greyscale, no color, ";
            const suffix = ", line art, monochrome, kids coloring page style, vector lines, high contrast, crisp lines";
            finalPrompt = `${prefix}${visualPrompt}${suffix}`;
        }

        const options = {
            prompt: finalPrompt,
            aspect_ratio: "1:1",
            width: 512,
            height: 512
        };

        if (inputImageUrl) {
            const dataUrl = await urlToDataUrl(inputImageUrl);
            if (dataUrl) {
                options.image_inputs = [{ url: dataUrl }];
                // Strength defines how much generated image can deviate from input. 
                // 0.65 allows for remixing while keeping composition context.
                options.strength = 0.65; 
            }
        }

        const result = await websim.imageGen(options);
        return result.url;
    } catch (error) {
        console.error("AI Image Generation Failed:", error);
        throw new Error("Failed to generate creature image.");
    }
};