
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { FrameScript, GeneratedFrame } from '../types';

if (!process.env.API_KEY) {
  throw new Error("Переменная окружения API_KEY не установлена");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = error => reject(error);
    });
};

const createPromptForFrame = (frame: FrameScript): string => {
  const basePrompt = `Create an image for a storyboard. The style is a minimalist, modern, clean black and white line drawing. No color, no shading, just elegant lines. The background is a simple, abstract representation of a city street during the day.`;
  
  if (frame.id === 6 || frame.title.toLowerCase().includes('финал')) {
    return `A dark screen with the brand logo "Tomyris" appearing in the center. The logo should be stylish and modern, composed of clean white lines. Style: minimalist, elegant.`;
  }

  return `${basePrompt} The scene shows: ${frame.description}. The character is saying: ${frame.dialogue}. Focus on expressive body language and clear emotions.`;
};

const parseScriptToFrames = async (scriptText: string): Promise<FrameScript[]> => {
      const prompt = `Проанализируй следующий сценарий и разбей его на отдельные кадры (6-8 кадров). Для каждого кадра предоставь "id" (порядковый номер), "title", "description" и "dialogue". Верни результат в виде JSON-массива объектов.

Сценарий:
---
${scriptText}
---
`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.NUMBER, description: "Порядковый номер кадра, начиная с 1." },
                title: { type: Type.STRING, description: "Краткое название кадра, например, 'Кадр 1 - Хук'." },
                description: { type: Type.STRING, description: "Подробное описание визуальной части сцены, действий и эмоций персонажа." },
                dialogue: { type: Type.STRING, description: "Реплика персонажа или закадровый голос, относящийся к этому кадру." },
              },
              required: ["id", "title", "description", "dialogue"]
            },
          },
        },
      });

      const jsonString = response.text;
      try {
        const frames = JSON.parse(jsonString);
        if (!Array.isArray(frames)) throw new Error("API did not return an array.");
        return frames as FrameScript[];
      } catch (e) {
        console.error("Failed to parse JSON response from Gemini:", jsonString, e);
        throw new Error("Не удалось разобрать сценарий. Ответ AI имел неверный формат.");
      }
    };


export const generateStoryboardFrames = async (scriptText: string): Promise<GeneratedFrame[]> => {
  try {
    const framesToGenerate = await parseScriptToFrames(scriptText);
     if (!framesToGenerate || framesToGenerate.length === 0) {
        throw new Error("Не удалось извлечь кадры из сценария. Попробуйте сделать его более структурированным.");
    }
    
    const imagePromises = framesToGenerate.map(async (frame) => {
      const prompt = createPromptForFrame(frame);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
      
      const part = response.candidates?.[0]?.content?.parts?.[0];
      if (part?.inlineData) {
        return {
          imageUrl: `data:image/png;base64,${part.inlineData.data}`,
          id: frame.id,
        };
      }
      // Return null or a placeholder if image generation fails for one frame
      return { imageUrl: '', id: frame.id };
    });

    const generatedImages = await Promise.all(imagePromises);

    const mergedFrames = framesToGenerate.map(scriptFrame => {
        const imageData = generatedImages.find(img => img.id === scriptFrame.id);
        return { ...scriptFrame, imageUrl: imageData?.imageUrl || '' };
    }).filter(frame => frame.imageUrl); // Filter out frames where image generation might have failed

    if(mergedFrames.length !== framesToGenerate.length){
         console.warn("Не для всех кадров удалось сгенерировать изображения.");
    }
    
    if (mergedFrames.length === 0) {
        throw new Error("Не удалось сгенерировать ни одного изображения для раскадровки.");
    }

    return mergedFrames;

  } catch (error) {
    console.error("Ошибка при генерации кадров раскадровки:", error);
     if (error instanceof Error && (error.message.startsWith("Не удалось"))) {
         throw error;
    }
    throw new Error("Не удалось сгенерировать раскадровку. Пожалуйста, попробуйте еще раз.");
  }
};


export const editImage = async (imageFile: File, prompt: string): Promise<string> => {
    try {
        const base64Data = await getBase64(imageFile);
        const mimeType = imageFile.type;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64Data,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const part = response.candidates?.[0]?.content?.parts?.[0];
        if (part?.inlineData) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
        throw new Error('Не удалось извлечь отредактированное изображение из ответа API.');
    } catch (error) {
        console.error("Ошибка при редактировании изображения:", error);
        throw new Error("Не удалось отредактировать изображение. Проверьте ваш запрос и попробуйте снова.");
    }
};