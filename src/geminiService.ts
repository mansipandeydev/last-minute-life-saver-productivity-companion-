import { GoogleGenAI } from "@google/genai";

type JsonRecord = Record<string, unknown>;

function getAi(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return new GoogleGenAI({ apiKey });
}

async function generateJson(prompt: string): Promise<JsonRecord> {
  const ai = getAi();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  try {
    const parsed: unknown = JSON.parse(text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("Expected a JSON object");
    }
    return parsed as JsonRecord;
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }
}

export async function prioritizeTasks(tasks: unknown[]) {
  return generateJson(`Prioritize these tasks and return JSON: ${JSON.stringify(tasks)}`);
}

export async function planSchedule(input: JsonRecord) {
  return generateJson(`Create a daily schedule and return JSON: ${JSON.stringify(input)}`);
}

export async function getRecommendations(input: JsonRecord) {
  return generateJson(`Create productivity recommendations and return JSON: ${JSON.stringify(input)}`);
}

export async function getContextReminder(input: JsonRecord) {
  return generateJson(`Create a context-aware reminder and return JSON: ${JSON.stringify(input)}`);
}

export async function generateCalendarEvents(tasks: unknown[]) {
  return generateJson(`Create calendar events for these tasks and return JSON: ${JSON.stringify(tasks)}`);
}

export async function deconstructGoal(input: JsonRecord) {
  return generateJson(`Deconstruct this goal into habits and return JSON: ${JSON.stringify(input)}`);
}

export async function processVoiceTranscription(transcription: string) {
  const ai = getAi();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Help the user with this voice request: ${transcription}`,
  });
  return response.text?.trim() || "";
}

export async function planAutonomousGoal(goal: string) {
  return generateJson(`Create an actionable autonomous roadmap for this goal and return JSON: ${JSON.stringify(goal)}`);
}
