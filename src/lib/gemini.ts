import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

function getAI() {
  if (!ai) {
    const apiKey = (process.env.GEMINI_API_KEY as string);
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined in environment variables.");
    }
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

export async function analyzeImage(imageBuffer: ArrayBuffer, mimeType: string) {
  const genAI = getAI();

    const prompt = `
    Analyze the provided image and convert it into a highly detailed structured JSON representation for image reconstruction.
    The response must follow this STRICT JSON structure:
    {
      "subject": {
        "primary": "string (Main focus or theme of the image)",
        "secondary": ["string (Supporting elements or background details)"],
        "details": "string (Intricate details about textures, crystalline structures, silhouettes, etc.)"
      },
      "style": {
        "artisticMovement": "string (e.g., Contemporary Landscape Photography, Impressionism, Minimalist)",
        "medium": "string (e.g., Digital Photography, Oil on Canvas, 3D Render)",
        "technicalExecution": "string (Technical details like lens focal length, aperture, HDR, shutter speed, etc.)"
      },
      "composition": {
        "cameraAngle": "string (e.g., Low-angle, eye-level, bird's eye view)",
        "depthOfField": "string (e.g., Deep focus, shallow bokeh)",
        "focalPoint": "string (The specific point where eyes are drawn)",
        "framing": "string (e.g., Wide panoramic, rule of thirds, centered)"
      },
      "lighting": {
        "colorTemperature": "string (e.g., Warm golden hour 3000K, cool 7000K)",
        "direction": "string (e.g., Backlit, side-lit, top-down)",
        "quality": "string (e.g., Soft golden glow, high contrast, cinematic)",
        "sources": ["string (List of visible or implied light sources)"]
      },
      "recreationPrompt": "string (A complete, detailed natural language prompt to recreate this exact image using a generative AI model like Midjourney or Stable Diffusion)",
      "colorPalette": {
        "dominant": ["string (List of main colors)"],
        "mood": "string (The emotional tone, e.g., Serene, vibrant, mysterious)",
        "vibrancy": "string (e.g., High saturation, muted tones)"
      },
      "environment": {
        "atmosphere": "string (e.g., Tranquil, ethereal, chaotic)",
        "setting": "string (The location, e.g., Secluded exotic coastline, bustling city)",
        "weather": "string (e.g., Clear sky with scattered clouds, misty, rainy)"
      }
    }

    Instructions:
    1. Provide deep, descriptive analysis for each field.
    2. The 'recreationPrompt' should be optimized for modern generative AI models.
    3. Ensure all technical details (like camera settings or lighting temperates) are inferred logically from the visual content.
    4. Ensure the result is valid JSON. Return ONLY the JSON object.
  `;

  // Convert ArrayBuffer to base64
  const base64Data = btoa(
    new Uint8Array(imageBuffer).reduce(
      (data, byte) => data + String.fromCharCode(byte),
      ""
    )
  );

  const response = await genAI.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text.trim());
}
