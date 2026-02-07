
import { GoogleGenAI } from "@google/genai";
import { EditMode } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export async function processAlphaImage(
  base64Image: string,
  mimeType: string,
  mode: EditMode,
  prompt: string,
  referenceBase64?: string,
  referenceMimeType?: string
): Promise<string> {
  const ai = getAI();
  const parts: any[] = [{
    inlineData: { data: base64Image.split(',')[1], mimeType }
  }];

  if (referenceBase64 && referenceMimeType) {
    parts.push({ inlineData: { data: referenceBase64.split(',')[1], mimeType: referenceMimeType } });
  }

  let instruction = "";
  switch(mode) {
    case EditMode.STYLE:
      instruction = referenceBase64 
        ? "Transfer the outfit from Image 2 onto the person in Image 1. Keep identity and background identical."
        : `Modify the clothing in the image based on: ${prompt}. Keep the person identical.`;
      break;
    case EditMode.DUO:
      instruction = "Composite both people side-by-side in one stylish photo. Keep faces distinct and recognizable.";
      break;
    case EditMode.MERGE:
      instruction = "Blend the features of both people into one high-fashion fusion character.";
      break;
  }
  
  parts.push({ text: instruction });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts },
  });

  const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
  if (!part?.inlineData) throw new Error("Processing failed.");
  return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
}

export async function startAlphaChat() {
  const ai = getAI();
  return ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: "You are ALPHA.AI Assistant. You help users with fashion advice and explain how to use the app to swap outfits or merge characters. Keep responses concise and sleek."
    }
  });
}
