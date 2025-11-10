import React, { useState, useCallback } from 'react';
import { generateStoryboardFrames } from '../services/geminiService';
import type { GeneratedFrame, StoryboardScript, HistoryEntry } from '../types';
import ScriptManager from './ScriptManager';

declare const JSZip: any;

const Spinner: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-pink-500"></div>
    </div>
);

const FrameCard: React.FC<{ frame: GeneratedFrame; onEdit: (imageUrl: string) => void; }> = ({ frame, onEdit }) => (
    <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden flex flex-col">
        <div className="p-4 border-b border-gray-700">
            <h3 className="font-bold text-lg text-pink-400">{frame.title}</h3>
        </div>
        <img src={frame.imageUrl} alt={frame.title} className="w-full h-64 object-cover bg-white" />
        <div className="p-4 flex flex-col flex-grow">
            <p className="text-sm text-gray-300 mb-2 h-20 overflow-auto flex-grow">{frame.description}</p>
            <p className="text-sm font-semibold text-gray-100 bg-gray-700 p-2 rounded-md mt-auto">💬 {frame.dialogue}</p>
        </div>
         <div className="p-4 border-t border-gray-700">
            <button
                onClick={() => onEdit(frame.imageUrl)}
                className="w-full text-center px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white font-medium rounded-md transition-colors duration-300"
            >
                <i className="fas fa-pencil-alt mr-2"></i> Редактировать с AI
            </button>
        </div>
    </div>
);

interface StoryboardGeneratorProps {
    scripts: StoryboardScript[];
    activeScript: StoryboardScript;
    history: HistoryEntry[];
    onSelectScript: (id: string) => void;
    onSaveScript: (script: StoryboardScript) => void;
    onAddToHistory: (entry: { scriptTitle: string; script: StoryboardScript }) => void;
    onEditFrame: (imageUrl: string) => void;
}


const StoryboardGenerator: React.FC<StoryboardGeneratorProps> = ({ 
    scripts, activeScript, history, onSelectScript, onSaveScript, onAddToHistory, onEditFrame 
}) => {
    const [frames, setFrames] = useState<GeneratedFrame[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = useCallback(async () => {
        if (!activeScript || !activeScript.scriptText) {
            setError("Активный сценарий пуст или не выбран.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setFrames([]);
        try {
            const generatedFrames = await generateStoryboardFrames(activeScript.scriptText);
            setFrames(generatedFrames);
            onAddToHistory({ scriptTitle: activeScript.title, script: activeScript });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Произошла неизвестная ошибка');
        } finally {
            setIsLoading(false);
        }
    }, [activeScript, onAddToHistory]);

    const handleDownload = useCallback(async () => {
        if (frames.length === 0) return;

        const zip = new JSZip();
        const promises = frames.map(async (frame, index) => {
            // Sanitize title for file naming
            const safeTitle = frame.title.replace(/[\s/\\?%*:|"<>]/g, '_');
            const baseFileName = `frame_${index + 1}_${safeTitle}`;

            // 1. Add the image file
            const response = await fetch(frame.imageUrl);
            const blob = await response.blob();
            zip.file(`${baseFileName}.png`, blob);
            
            // 2. Add the description text file
            const textContent = `Кадр: ${frame.id}\nНазвание: ${frame.title}\n\nОписание:\n${frame.description}\n\nДиалог:\n${frame.dialogue}\n`;
            zip.file(`${baseFileName}.txt`, textContent);
        });

        await Promise.all(promises);

        zip.generateAsync({ type: 'blob' }).then((content) => {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            const safeScriptTitle = activeScript.title.replace(/[\s/\\?%*:|"<>]/g, '_');
            link.download = `${safeScriptTitle}_storyboard.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }, [frames, activeScript]);
    

    return (
        <div className="space-y-8">
            <div className="bg-gray-800 p-6 rounded-lg shadow-xl">
                 <div className="text-center mb-6">
                    <h2 className="text-3xl font-extrabold text-white mb-2">Создайте раскадровку для "Tomyris"</h2>
                    <p className="text-gray-400 max-w-3xl mx-auto">
                        Выберите сценарий или напишите свой, затем нажмите "Сгенерировать", чтобы AI проанализировал текст и создал визуальную раскадровку.
                    </p>
                </div>

                {activeScript?.videoReferenceDataUrl && (
                    <div className="my-6">
                        <h3 className="text-xl font-bold text-white mb-3 text-center">Видео-референс</h3>
                        <div className="relative h-0 pb-[56.25%] bg-black rounded-lg overflow-hidden shadow-lg">
                            <video
                                src={activeScript.videoReferenceDataUrl}
                                controls
                                title="Видео-референс"
                                className="absolute top-0 left-0 w-full h-full"
                            ></video>
                        </div>
                    </div>
                )}

                <ScriptManager
                    scripts={scripts}
                    activeScriptId={activeScript.id}
                    history={history}
                    onSelectScript={onSelectScript}
                    onSaveScript={onSaveScript}
                />
               
                <div className="text-center mt-6">
                     <button
                        onClick={handleGenerate}
                        disabled={isLoading}
                        className="w-full md:w-auto inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-full shadow-sm text-white bg-pink-600 hover:bg-pink-700 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-pink-500 transition-transform transform hover:scale-105"
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Генерация раскадровки...
                            </>
                        ) : (
                            <>
                               <i className="fas fa-magic mr-2"></i> Сгенерировать по "{activeScript?.title}"
                            </>
                        )}
                    </button>
                </div>
            </div>

            {error && <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-md">{error}</div>}

            {isLoading && <Spinner />}

            {frames.length > 0 && (
                <div>
                    <div className="text-center mb-6">
                        <button
                            onClick={handleDownload}
                            className="inline-flex items-center px-6 py-2 border border-transparent text-sm font-medium rounded-full shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-green-500"
                        >
                            <i className="fas fa-download mr-2"></i> Скачать все в .zip
                        </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {frames.map((frame) => (
                            <FrameCard key={frame.id} frame={frame} onEdit={onEditFrame} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default StoryboardGenerator;