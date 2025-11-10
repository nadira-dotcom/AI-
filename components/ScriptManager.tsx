import React, { useState } from 'react';
import type { StoryboardScript, HistoryEntry } from '../types';
import ScriptEditorModal from './ScriptEditorModal';

interface ScriptManagerProps {
    scripts: StoryboardScript[];
    activeScriptId: string;
    history: HistoryEntry[];
    onSelectScript: (id: string) => void;
    onSaveScript: (script: StoryboardScript) => void;
}

const ScriptManager: React.FC<ScriptManagerProps> = ({ scripts, activeScriptId, history, onSelectScript, onSaveScript }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [scriptToEdit, setScriptToEdit] = useState<StoryboardScript | null>(null);
    const [isHistoryVisible, setIsHistoryVisible] = useState(false);

    const handleOpenAddModal = () => {
        setScriptToEdit(null);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = () => {
        const activeScript = scripts.find(s => s.id === activeScriptId);
        if (activeScript) {
            setScriptToEdit(activeScript);
            setIsModalOpen(true);
        }
    };
    
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setScriptToEdit(null);
    }

    return (
        <div className="bg-gray-700/50 p-4 rounded-lg space-y-4">
             <div className="flex flex-col md:flex-row gap-4 items-center">
                <div className="w-full md:flex-1">
                     <label htmlFor="script-select" className="block text-sm font-medium text-gray-300 mb-1">Выберите сценарий</label>
                     <select
                        id="script-select"
                        value={activeScriptId}
                        onChange={(e) => onSelectScript(e.target.value)}
                        className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-pink-500 focus:border-pink-500 sm:text-sm"
                    >
                        {scripts.map(script => (
                            <option key={script.id} value={script.id}>{script.title}</option>
                        ))}
                    </select>
                </div>
                <div className="w-full md:w-auto flex space-x-2 pt-0 md:pt-6">
                    <button onClick={handleOpenAddModal} className="flex-1 text-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-300">
                        <i className="fas fa-plus mr-2"></i> Добавить
                    </button>
                    <button onClick={handleOpenEditModal} className="flex-1 text-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-md transition-colors duration-300">
                        <i className="fas fa-pencil-alt mr-2"></i> Редактировать
                    </button>
                     <button 
                        onClick={() => setIsHistoryVisible(!isHistoryVisible)} 
                        className="flex-1 text-center px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white text-sm font-medium rounded-md transition-colors duration-300"
                        aria-expanded={isHistoryVisible}
                     >
                        <i className="fas fa-history mr-2"></i> История ({history.length})
                    </button>
                </div>
            </div>

            {isHistoryVisible && (
                <div className="bg-gray-800 p-4 rounded-md mt-4 max-h-60 overflow-y-auto">
                    <h4 className="font-bold text-lg text-pink-400 mb-2">История генераций</h4>
                    {history.length > 0 ? (
                        <ul className="space-y-2">
                            {history.map(entry => (
                                <li key={entry.id} className="text-sm p-2 bg-gray-700 rounded-md">
                                    <span className="font-semibold">{entry.scriptTitle}</span>
                                    <span className="text-gray-400 ml-2">- {new Date(entry.timestamp).toLocaleString()}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-400">Истории генераций пока нет.</p>
                    )}
                </div>
            )}
            
            <ScriptEditorModal 
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSave={onSaveScript}
                scriptToEdit={scriptToEdit}
            />
        </div>
    );
};

export default ScriptManager;