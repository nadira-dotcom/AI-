import React, { useState, useEffect } from 'react';
import type { StoryboardScript } from '../types';
import { DEFAULT_SCRIPT } from '../constants';

interface ScriptEditorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (script: StoryboardScript) => void;
    scriptToEdit?: StoryboardScript | null;
}

const ScriptEditorModal: React.FC<ScriptEditorModalProps> = ({ isOpen, onClose, onSave, scriptToEdit }) => {
    const [title, setTitle] = useState('');
    const [scriptText, setScriptText] = useState('');
    const [videoDataUrl, setVideoDataUrl] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (scriptToEdit) {
            setTitle(scriptToEdit.title);
            setScriptText(scriptToEdit.scriptText);
            setVideoDataUrl(scriptToEdit.videoReferenceDataUrl || '');
        } else {
            setTitle('');
            setScriptText(DEFAULT_SCRIPT.scriptText);
            setVideoDataUrl('');
        }
        setError(null);
    }, [scriptToEdit, isOpen]);

    if (!isOpen) return null;

    const handleVideoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = () => {
                setVideoDataUrl(reader.result as string);
            };
            reader.onerror = () => {
                setError("Не удалось прочитать видеофайл.");
            };
            reader.readAsDataURL(file);
        }
    };


    const handleSave = () => {
        setError(null);
        if (!title.trim()) {
            setError("Название не может быть пустым.");
            return;
        }
        if (!scriptText.trim()) {
            setError("Сценарий не может быть пустым.");
            return;
        }

        const newScript: StoryboardScript = {
            id: scriptToEdit?.id || `script_${Date.now()}`,
            title,
            scriptText,
            videoReferenceDataUrl: videoDataUrl.trim() || undefined,
        };
        onSave(newScript);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50" onClick={onClose}>
            <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white">{scriptToEdit ? 'Редактировать сценарий' : 'Добавить новый сценарий'}</h2>
                
                <div>
                    <label htmlFor="script-title" className="block text-sm font-medium text-gray-300">Название сценария</label>
                    <input
                        type="text"
                        id="script-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="mt-1 block w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500 sm:text-sm"
                        placeholder="например, Тизер летней кампании"
                    />
                </div>
                
                <div>
                    <label htmlFor="script-video-file" className="block text-sm font-medium text-gray-300">Видео-референс (файл)</label>
                    <input
                        type="file"
                        id="script-video-file"
                        onChange={handleVideoFileChange}
                        accept="video/mp4,video/webm,video/ogg"
                        className="mt-1 block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
                    />
                     {videoDataUrl && (
                        <div className="mt-2 flex items-center">
                            <video src={videoDataUrl} className="h-16 w-auto rounded mr-4 bg-black" controls={false} />
                            <span className="text-sm text-gray-300">Видео загружено.</span>
                            <button onClick={() => setVideoDataUrl('')} className="ml-auto text-sm text-red-400 hover:text-red-300">
                                <i className="fas fa-trash-alt mr-1"></i> Удалить
                            </button>
                        </div>
                    )}
                    <p className="text-xs text-gray-400 mt-1">Опционально. Загрузите короткое видео в качестве примера.</p>
                </div>

                <div>
                    <label htmlFor="script-text" className="block text-sm font-medium text-gray-300">Текст сценария</label>
                     <p className="text-xs text-gray-400 mb-2">Опишите вашу идею, сцены и диалоги. AI проанализирует этот текст для создания кадров.</p>
                    <textarea
                        id="script-text"
                        value={scriptText}
                        onChange={(e) => setScriptText(e.target.value)}
                        rows={15}
                        className="mt-1 block w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500 sm:text-sm"
                        placeholder="Вставьте ваш сценарий сюда..."
                    />
                </div>
                
                {error && <p className="text-red-400 text-sm bg-red-900/50 p-3 rounded-md">{error}</p>}
                
                <div className="flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium rounded-md bg-gray-600 text-gray-200 hover:bg-gray-500">Отмена</button>
                    <button onClick={handleSave} className="px-4 py-2 text-sm font-medium rounded-md bg-pink-600 text-white hover:bg-pink-700">Сохранить сценарий</button>
                </div>
            </div>
        </div>
    );
};

export default ScriptEditorModal;