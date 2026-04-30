import { GoogleGenAI, Type } from "@google/genai";
import { AlertCategory, AlertSeverity } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface StructuredAlert {
  title: string;
  content: string;
  category: AlertCategory;
  severity: AlertSeverity;
  location: string;
  aiInsights: string;
}

export async function processRawReport(rawText: string): Promise<StructuredAlert> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Process this raw report from Gilgit Baltistan and structure it into a formal alert.
    
    Raw Report: "${rawText}"
    
    Rules:
    1. Category must be one of: Road, Weather, Protest, General, Emergency.
    2. Severity must be one of: Low, Medium, High, Critical.
    3. Title should be concise and urgent.
    4. Location should be the specific area mentioned (Gilgit, Skardu, Hunza, etc).
    5. Content should be a professional rewrite of the raw report.
    6. aiInsights should provide 1-2 sentences of additional context or safety advice.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          category: { type: Type.STRING },
          severity: { type: Type.STRING },
          location: { type: Type.STRING },
          aiInsights: { type: Type.STRING },
        },
        required: ["title", "content", "category", "severity", "location", "aiInsights"],
      },
    },
  });

  const parsed = JSON.parse(response.text);
  return parsed as StructuredAlert;
}
