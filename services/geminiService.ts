import { GoogleGenAI, Type, Schema } from "@google/genai";
import { NutritionData, GeminiModel } from "../types";

// Ensure API key is present
const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key-for-build' });

/**
 * Analyzes a food image to extract nutritional information using Gemini 3 Pro Preview.
 */
export const analyzeFoodImage = async (base64Image: string): Promise<NutritionData> => {
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
  
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      foodName: { type: Type.STRING, description: "Identify the main food item" },
      calories: { type: Type.NUMBER, description: "Estimated total calories (kcal)" },
      protein: { type: Type.NUMBER, description: "Estimated protein content (g)" },
      carbs: { type: Type.NUMBER, description: "Estimated carbohydrate content (g)" },
      fat: { type: Type.NUMBER, description: "Estimated fat content (g)" },
      summary: { type: Type.STRING, description: "A brief, 1-sentence health summary of the meal." }
    },
    required: ["foodName", "calories", "protein", "carbs", "fat", "summary"]
  };

  try {
    const response = await ai.models.generateContent({
      model: GeminiModel.ANALYSIS,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: "Analyze this image. Identify the food and estimate the nutritional content per serving shown. Be as accurate as possible."
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.2 // Low temperature for more factual analysis
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response text from Gemini.");
    
    return JSON.parse(text) as NutritionData;
  } catch (error) {
    console.error("Analysis failed:", error);
    throw new Error("Failed to analyze image. Please try again.");
  }
};

/**
 * Edits an image based on a text prompt using Gemini 2.5 Flash Image.
 */
export const editImageWithPrompt = async (base64Image: string, prompt: string): Promise<string> => {
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

  try {
    const response = await ai.models.generateContent({
      model: GeminiModel.EDITING,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: prompt
          }
        ]
      }
    });

    // Check candidates for the image part
    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts) throw new Error("No content generated.");

    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("The model did not return an image. It might have refused the edit request.");
  } catch (error) {
    console.error("Image editing failed:", error);
    throw new Error("Failed to edit image. Try a different prompt.");
  }
};