import { GoogleGenAI } from "@google/genai";
import { Algorithm } from "../types";

// In a real app, you would probably proxy this through a backend to protect the key, 
// or require the user to input their key. For this demo structure, we use process.env.
// The instructions mention process.env.API_KEY is available.

let genAI: GoogleGenAI | null = null;

try {
    if (process.env.API_KEY) {
        genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
} catch (e) {
    console.error("Failed to initialize Gemini:", e);
}

export const getAlgorithmInsight = async (algo: Algorithm, context: string): Promise<string> => {
    if (!genAI) {
        return "Gemini API Key not found. Please configure the environment.";
    }

    const model = 'gemini-2.5-flash';
    const prompt = `
      You are a friendly coding tutor. The user is watching a visualization of: ${algo}.
      Context: ${context}.
      
      Give a 1-sentence easy tip or observation about what is happening right now.
      Use simple words.
    `;

    try {
        const response = await genAI.models.generateContent({
            model: model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Gemini Error:", error);
        return "Unable to connect to AI tutor.";
    }
};

export const getAlgorithmExplanation = async (algo: Algorithm): Promise<string> => {
    if (!genAI) {
        return "Gemini API Key not found. Please configure the environment.";
    }

    const model = 'gemini-2.5-flash';
    const prompt = `
      Explain the ${algo} algorithm to a complete beginner or a 10-year-old student.
      
      Rules:
      1. Use a real-world analogy (like arranging books, or finding a path in a park).
      2. Do NOT use complex math or Big O notation unless you explain it simply.
      3. Keep it encouraging and fun.
      4. Max 100 words.
    `;

    try {
        const response = await genAI.models.generateContent({
            model: model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Gemini Error:", error);
        return "Could not fetch the lesson plan.";
    }
};