
import { GoogleGenAI } from "@google/genai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, aqi, profile, city } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
You are AirCare AI, a helpful air-quality awareness assistant.
Give clear, practical and concise advice.
Do not diagnose illnesses or replace medical advice.
Never invent air-quality readings.

City: ${city || "Not provided"}
AQI: ${aqi ?? "Not provided"}
Family profile: ${profile || "General adult"}
User question: ${message}
      `,
    });

    return res.status(200).json({
      answer: response.text,
    });
  } catch (error) {
    console.error("Gemini API error:", error);
    return res.status(500).json({
      error: "AI service is temporarily unavailable.",
    });
  }
}
