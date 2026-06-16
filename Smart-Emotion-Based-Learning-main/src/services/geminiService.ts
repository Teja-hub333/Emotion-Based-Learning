import { GoogleGenAI, Type } from "@google/genai";
import { Emotion } from "../types";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
console.log("Gemini Key Loaded:", apiKey ? "YES" : "NO");

if (!apiKey) {
  throw new Error("VITE_GEMINI_API_KEY is not set in the environment.");
}

console.log("Gemini Key Loaded:", apiKey);

const ai = new GoogleGenAI({ apiKey });


if (!apiKey) {
  throw new Error("VITE_GEMINI_API_KEY is not set in the environment.");
}


/* ---------------- EMOTION DETECTION ---------------- */

export async function detectEmotionFromImage(base64Image: string): Promise<Emotion> {
  try {
    const response = await ai.models.generateContent({
     model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            {
              text:
                "Analyze the student's facial expression and return ONE word emotion: happy, sad, angry, surprised, neutral, confused, bored, focused."
            },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(",")[1] || base64Image
              }
            }
          ]
        }
      ]
    });

    const text = response.text?.toLowerCase().trim() || "neutral";

    const valid: Emotion[] = [
      "happy",
      "sad",
      "angry",
      "surprised",
      "neutral",
      "confused",
      "bored",
      "focused"
    ];

    return valid.includes(text as Emotion) ? (text as Emotion) : "neutral";
  } catch (error) {
    console.error("Emotion detection error:", error);
    return "neutral";
  }
}

/* ---------------- ADAPTIVE SUGGESTION ---------------- */

export async function getAdaptiveContentSuggestion(emotion: Emotion, currentTopic: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Student is learning "${currentTopic}" and feels "${emotion}". Give short motivation + next step suggestion.`
    });

    return response.text || "Keep going!";
  } catch {
    return "Keep going!";
  }
}

/* ---------------- TOPIC RECOMMENDATION ---------------- */

export async function getTopicRecommendation(emotions: Emotion[], completedTopics: string[]) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Emotions: ${emotions.join(", ")}. Completed: ${completedTopics.join(", ")}. Suggest next topic.`
    });

    return response.text?.trim() || "General Science";
  } catch {
    return "General Science";
  }
}

/* ---------------- LESSON TWEAK ---------------- */

export async function getAdaptiveLessonTweak(
  emotion: Emotion,
  topic: string,
  currentContent: string
): Promise<{ type: "explanation" | "challenge" | "encouragement"; content: string }> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Topic: ${topic}
Content: ${currentContent.slice(0, 400)}
Emotion: ${emotion}

Return JSON with type (explanation/challenge/encouragement) and content.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING },
            content: { type: Type.STRING }
          },
          required: ["type", "content"]
        }
      }
    });

    return JSON.parse(response.text || '{"type":"encouragement","content":"Keep going!"}');
  } catch (error) {
    return {
      type: "encouragement",
      content: "You're doing great! Keep going."
    };
  }
}

/* ---------------- CONTENT GENERATION ---------------- */

export async function generateLearningContent(topic: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate learning module for ${topic}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ["title", "body"]
        }
      }
    });

    return JSON.parse(
      response.text || '{"title":"Error","body":"Failed to generate content"}'
    );
  } catch (error) {
    return {
      title: "Error",
      body: "Could not generate content. Try again later."
    };
  }
}