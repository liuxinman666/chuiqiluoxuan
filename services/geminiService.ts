import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzeArtVibe = async (base64Image: string): Promise<string> => {
  try {
    // We strip the header "data:image/png;base64," if present to get just the data
    const base64Data = base64Image.split(',')[1];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data
            }
          },
          {
            text: "Analyze this generative spiral art. Describe its color mood and energy in a short, whimsical 4-line poem. Do not include any intro text, just the poem."
          }
        ]
      }
    });

    return response.text || "The spiral spins, a silent mystery...";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "The stars are cloudy today. (API Error)";
  }
};
