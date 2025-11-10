import React, { useState, useCallback, useRef, useEffect } from 'react';
import { editImage } from '../services/geminiService';

const Spinner: React.FC = () => (
    <div className="absolute inset-0 bg-gray-800 bg-opacity-75 flex justify-center items-center rounded-lg">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-pink-500"></div>
    </div>
);

interface ImageEditorProps {
    imageToEditUrl: string | null;
    onClearImageToEdit: () => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ imageToEditUrl, onClearImageToEdit }) => {
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [editedImage, setEditedImage] = useState<string | null>(null);
    const [prompt, setPrompt] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (imageToEditUrl) {
            fetch(imageToEditUrl)
                .then(res => res.blob())
                .then(blob => {
                    // Create a file with a generic name as we don't have the original filename
                    const file = new File([blob], "storyboard-frame.png", { type: blob.type });
                    setImageFile(file);
                    setOriginalImage(imageToEditUrl);
                    setEditedImage(null); // Clear previous edits
                    setError(null);
                })
                .catch(err => {
                    console.error("Failed to load image from data URL:", err);
                    setError("Не удалось загрузить изображение для редактирования.");
                });
            onClearImageToEdit(); // Clear the prop so it doesn't re-trigger
        }
    }, [imageToEditUrl, onClearImageToEdit]);


    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setImageFile(file);
            setEditedImage(null);
            setError(null);
            const reader = new FileReader();
            reader.onloadend = () => {
                setOriginalImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleEdit = useCallback(async () => {
        if (!imageFile || !prompt) {
            setError('Пожалуйста, загрузите изображение и введите запрос для редактирования.');
            return;
        }
        setIsLoading(true);
        setError(null);
        setEditedImage(null);
        try {
            const result = await editImage(imageFile, prompt);
            setEditedImage(result);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Произошла неизвестная ошибка');
        } finally {
            setIsLoading(false);
        }
    }, [imageFile, prompt]);

    const triggerFileSelect = () => fileInputRef.current?.click();

    return (
        <div className="space-y-6">
            <div className="text-center bg-gray-800 p-6 rounded-lg shadow-xl">
                <h2 className="text-3xl font-extrabold text-white mb-2">AI Редактор изображений</h2>
                <p className="text-gray-400 max-w-2xl mx-auto">
                    Загрузите изображение или отредактируйте кадр из раскадровки. Используйте текстовый запрос, чтобы изменить его с помощью Gemini AI.
                </p>
            </div>

            <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-600 rounded-lg p-6 h-64 hover:border-pink-500 transition-colors cursor-pointer" onClick={triggerFileSelect}>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="image/png, image/jpeg, image/webp"
                            className="hidden"
                        />
                        {originalImage ? (
                            <img src={originalImage} alt="Original" className="max-h-full max-w-full object-contain rounded-md" />
                        ) : (
                            <div className="text-center text-gray-400">
                                <i className="fas fa-upload text-4xl mb-3"></i>
                                <p className="font-semibold">Нажмите, чтобы загрузить видео</p>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="например, Добавить ретро-фильтр, сделать небо закатным"
                            className="w-full h-32 p-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-pink-500 text-white placeholder-gray-400 resize-none transition-colors"
                        />
                        <button
                            onClick={handleEdit}
                            disabled={isLoading || !originalImage || !prompt}
                            className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-pink-600 hover:bg-pink-700 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-pink-500 transition-all"
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Генерация...
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-wand-magic-sparkles mr-2"></i> Применить
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {error && <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-md">{error}</div>}

            <div className="relative bg-gray-800 p-6 rounded-lg shadow-lg min-h-[30rem] flex items-center justify-center">
                 {isLoading && <Spinner />}
                 {editedImage ? (
                    <img src={editedImage} alt="Edited" className="max-h-[28rem] max-w-full object-contain rounded-md" />
                 ): (
                    !isLoading && <p className="text-gray-500">Ваше отредактированное изображение появится здесь</p>
                 )}
            </div>
        </div>
    );
};

export default ImageEditor;