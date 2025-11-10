import React, { useState, useCallback } from 'react';
import StoryboardGenerator from './components/StoryboardGenerator';
import ImageEditor from './components/ImageEditor';
import { useLocalStorage } from './hooks/useLocalStorage';
import { DEFAULT_SCRIPT } from './constants';
import type { StoryboardScript, HistoryEntry } from './types';

type Tab = 'storyboard' | 'editor';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('storyboard');
  const [scripts, setScripts] = useLocalStorage<StoryboardScript[]>('tomyris-scripts', [DEFAULT_SCRIPT]);
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>('tomyris-history', []);
  const [activeScriptId, setActiveScriptId] = useState<string>(DEFAULT_SCRIPT.id);
  const [imageToEdit, setImageToEdit] = useState<string | null>(null);

  const activeScript = scripts.find(s => s.id === activeScriptId) || scripts[0];

  const handleEditFrame = useCallback((imageUrl: string) => {
    setImageToEdit(imageUrl);
    setActiveTab('editor');
  }, []);
  
  const handleClearEditImage = useCallback(() => {
    setImageToEdit(null);
  }, []);
  
  const handleSaveScript = (script: StoryboardScript) => {
    const existing = scripts.find(s => s.id === script.id);
    if (existing) {
      setScripts(scripts.map(s => s.id === script.id ? script : s));
    } else {
      setScripts([...scripts, script]);
    }
    setActiveScriptId(script.id);
  };
  
  const handleAddHistory = (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => {
    const newEntry: HistoryEntry = {
      ...entry,
      id: `hist_${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setHistory([newEntry, ...history]);
  };


  const renderTabContent = useCallback(() => {
    switch (activeTab) {
      case 'storyboard':
        return (
            <StoryboardGenerator 
                scripts={scripts}
                activeScript={activeScript}
                history={history}
                onSelectScript={setActiveScriptId}
                onSaveScript={handleSaveScript}
                onAddToHistory={handleAddHistory}
                onEditFrame={handleEditFrame}
            />
        );
      case 'editor':
        return <ImageEditor imageToEditUrl={imageToEdit} onClearImageToEdit={handleClearEditImage} />;
      default:
        return null;
    }
  }, [activeTab, scripts, activeScript, history, handleEditFrame, handleClearEditImage]);

  const TabButton = ({ tab, label }: { tab: Tab; label: string }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-pink-500 ${
        activeTab === tab
          ? 'bg-pink-600 text-white shadow-lg'
          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <header className="bg-gray-800 shadow-md p-4 sticky top-0 z-50">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <i className="fas fa-film text-pink-500 text-2xl"></i>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Tomyris <span className="text-pink-500">AI Студия</span>
            </h1>
          </div>
          <nav className="flex space-x-2 bg-gray-800 p-1 rounded-lg">
            <TabButton tab="storyboard" label="Генератор раскадровок" />
            <TabButton tab="editor" label="AI Редактор изображений" />
          </nav>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        {renderTabContent()}
      </main>

      <footer className="text-center p-4 text-gray-500 text-sm mt-8 border-t border-gray-700">
        <p>&copy; {new Date().getFullYear()} Tomyris Brand. Творчество на базе AI.</p>
      </footer>
    </div>
  );
};

export default App;