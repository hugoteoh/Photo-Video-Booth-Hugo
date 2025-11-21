import { GoogleGenAI } from "@google/genai";

// Helper to strip data URL prefix if needed, though SDK handles it usually.
const base64ToRaw = (dataUrl: string) => {
  return dataUrl.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');
};

export const generateStylizedImage = async (
  base64Image: string, 
  prompt: string
): Promise<string> => {
  // API Key must be obtained from the environment variable
  const apiKey = process.env.API_KEY;
  
  if (!apiKey) {
    throw new Error("API Key is missing in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // The "nano banana" model
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ToRaw(base64Image),
              mimeType: 'image/jpeg',
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    // Iterate parts to find image
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image generated in response");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};