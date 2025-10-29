import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Theme, Mode, UploadedImage, Prompt, Output, AspectRatio } from './types';
import { generateImageEdit, generateVideo } from './services/geminiService';
import { SpinnerIcon } from './components/icons';
import { NeoCard } from './components/NeoCard';
import { NeoButton } from './components/NeoButton';

const API_CONCURRENCY_LIMIT = 2;

const Header: React.FC<{ theme: Theme; onToggle: () => void }> = ({ theme, onToggle }) => (
    <header className="flex justify-between items-center">
        <h1 className="text-3xl text-light-text dark:text-dark-text" style={{ letterSpacing: '-1.5px' }}>
            <span className="font-bold">Drex</span><span className="font-light">Banana</span> 🍌
        </h1>
        <NeoButton onClick={onToggle} className="p-2 text-xl w-10 h-10 flex items-center justify-center">
            {theme === 'light' ? '🌙' : '☀️'}
        </NeoButton>
    </header>
);

const ModeSelector: React.FC<{ mode: Mode; onSelect: (mode: Mode) => void }> = ({ mode, onSelect }) => (
    <NeoCard>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <button
                onClick={() => onSelect('vector')}
                className={`py-3 px-4 rounded-full text-center font-bold transition-colors ${mode === 'vector' ? 'bg-light-text text-light-bg dark:bg-dark-text dark:text-dark-bg' : 'text-light-text dark:text-dark-text opacity-60'}`}
            >
                Single Prompt
            </button>
            <button
                onClick={() => onSelect('matrix')}
                className={`py-3 px-4 rounded-full text-center font-bold transition-colors ${mode === 'matrix' ? 'bg-light-text text-light-bg dark:bg-dark-text dark:text-dark-bg' : 'text-light-text dark:text-dark-text opacity-60'}`}
            >
                Multi Prompt
            </button>
            <button
                onClick={() => onSelect('video')}
                className={`py-3 px-4 rounded-full text-center font-bold transition-colors ${mode === 'video' ? 'bg-light-text text-light-bg dark:bg-dark-text dark:text-dark-bg' : 'text-light-text dark:text-dark-text opacity-60'}`}
            >
                Video Prompt
            </button>
        </div>
        <p className="text-center text-sm mt-3 px-2 text-light-text/70 dark:text-dark-text/70">
            {mode === 'vector' 
                ? 'Apply one prompt to all uploaded images.' 
                : mode === 'matrix' 
                    ? 'Apply multiple prompts to all uploaded images.'
                    : 'Generate a video from each image using one prompt.'
            }
        </p>
    </NeoCard>
);

const ImageUploader: React.FC<{
    images: UploadedImage[];
    onUpload: (files: FileList) => void;
    onRemove: (id: number) => void;
    onClear: () => void;
}> = ({ images, onUpload, onRemove, onClear }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    return (
        <NeoCard>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-light-text dark:text-dark-text">1. Upload Images</h2>
                {images.length > 0 && <button onClick={onClear} className="text-sm font-semibold text-light-text dark:text-dark-text hover:text-light-error dark:hover:text-dark-error transition-colors">Clear All</button>}
            </div>
            {images.length > 0 && (
                 <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-4">
                    {images.map(img => (
                        <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden border-2 border-light-text dark:border-dark-text">
                            <img src={`data:${img.file.type};base64,${img.base64Data}`} alt={img.file.name} className="w-full h-full object-cover"/>
                            <button onClick={() => onRemove(img.id)} className="absolute top-1 right-1 bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text rounded-full w-6 h-6 flex items-center justify-center font-bold border border-light-text dark:border-dark-text text-xs hover:bg-light-error hover:text-dark-text transition-colors">X</button>
                        </div>
                    ))}
                 </div>
            )}
            <NeoButton onClick={() => fileInputRef.current?.click()} className="w-full text-center block py-3" bgColorClass="bg-accent-2">Add Images</NeoButton>
            <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={(e) => e.target.files && onUpload(e.target.files)} />
             <p className="text-xs text-center mt-2 text-light-text/70 dark:text-dark-text/70">You can upload multiple images.</p>
        </NeoCard>
    );
};

const PromptManager: React.FC<{
    mode: Mode;
    prompts: Prompt[];
    vectorPrompt: string;
    onVectorPromptChange: (value: string) => void;
    onAddPrompt: (title: string, text: string) => void;
    onRemovePrompt: (id: number) => void;
}> = ({ mode, prompts, vectorPrompt, onVectorPromptChange, onAddPrompt, onRemovePrompt }) => {
    const [title, setTitle] = useState('');
    const [text, setText] = useState('');

    const handleAdd = () => {
        if (title.trim() && text.trim()) {
            onAddPrompt(title, text);
            setTitle('');
            setText('');
        }
    };

    return (
        <NeoCard>
            {mode === 'vector' || mode === 'video' ? (
                <div>
                    <h2 className="text-lg font-bold mb-2 text-light-text dark:text-dark-text">2. Define Prompt</h2>
                    <textarea value={vectorPrompt} onChange={(e) => onVectorPromptChange(e.target.value)} className="w-full p-2 h-24 resize-none border-2 border-light-text dark:border-dark-text rounded-xl bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text focus:outline-none focus:ring-2 ring-accent-1" placeholder={mode === 'video' ? 'e.g., Animate this image, make the cat fly...' : 'e.g., Make it look like a watercolor painting...'}></textarea>
                </div>
            ) : (
                <div>
                    <h2 className="text-lg font-bold mb-2 text-light-text dark:text-dark-text">2. Define Prompts</h2>
                    <div className="space-y-2 mb-4">
                        {prompts.map(p => (
                             <div key={p.id} className="flex items-center justify-between p-2 border-2 border-light-text dark:border-dark-text rounded-xl bg-light-bg dark:bg-dark-bg">
                                <div>
                                    <p className="font-bold text-light-text dark:text-dark-text">{p.title}</p>
                                    <p className="text-sm opacity-70 truncate max-w-[200px] text-light-text dark:text-dark-text">{p.text}</p>
                                </div>
                                <button onClick={() => onRemovePrompt(p.id)} className="text-lg font-bold hover:text-light-error dark:hover:text-dark-error transition-colors px-2">X</button>
                            </div>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-1/3 p-2 border-2 border-light-text dark:border-dark-text rounded-xl bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text focus:outline-none focus:ring-2 ring-accent-1" placeholder="Title" />
                        <input type="text" value={text} onChange={e => setText(e.target.value)} className="w-2/3 p-2 border-2 border-light-text dark:border-dark-text rounded-xl bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text focus:outline-none focus:ring-2 ring-accent-1" placeholder="Prompt text..." />
                    </div>
                     <NeoButton onClick={handleAdd} className="w-full text-center py-2 mt-3" bgColorClass="bg-accent-1">Add Prompt</NeoButton>
                </div>
            )}
        </NeoCard>
    );
};

const OutputCard: React.FC<{ output: Output, promptTitle: string, onRegenerate: (id: number) => void, onDownload: (url: string) => void }> = ({ output, promptTitle, onRegenerate, onDownload }) => {
    let content: React.ReactNode;
    switch (output.status) {
        case 'pending': content = <p className="text-sm opacity-50">Waiting in queue...</p>; break;
        case 'generating':
            const generatingText = output.type === 'video' ? "Generating video... this may take a few minutes." : "Processing...";
            content = <div className="flex flex-col items-center gap-2 animate-pulse text-center p-2"><SpinnerIcon className="w-5 h-5 animate-spin" /><span>{generatingText}</span></div>; 
            break;
        case 'complete': 
            content = output.type === 'video' && output.imageUrl
                ? <video src={output.imageUrl} controls autoPlay loop className="w-full h-full object-cover rounded-lg" />
                : <img src={output.imageUrl!} alt={`Generated for ${promptTitle}`} className="w-full h-full object-cover rounded-lg" />;
            break;
        case 'error': content = <div className="p-2 text-center text-sm text-light-error dark:text-dark-error"><p><strong>Error</strong></p><p className="text-xs max-w-full truncate" title={output.error || ''}>{output.error}</p></div>; break;
    }

    return (
        <NeoCard className="space-y-3">
            <p className="font-bold text-center text-light-text dark:text-dark-text">{promptTitle}</p>
            <div className="aspect-square rounded-lg flex items-center justify-center bg-gray-500/10 border-2 border-dashed border-light-text/50 dark:border-dark-text/50">
                {content}
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
                {output.status === 'complete' && output.imageUrl && (
                    <>
                        <NeoButton onClick={() => onDownload(output.imageUrl!)}>Download</NeoButton>
                        <NeoButton onClick={() => onRegenerate(output.id)}>Regenerate</NeoButton>
                    </>
                )}
                {output.status === 'error' && (
                    <div className="col-span-2">
                        <NeoButton onClick={() => onRegenerate(output.id)} className="w-full">Try Again</NeoButton>
                    </div>
                )}
            </div>
        </NeoCard>
    );
};

export default function App() {
    const [theme, setTheme] = useState<Theme>('light');
    const [mode, setMode] = useState<Mode>('vector');
    const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
    const [vectorPrompt, setVectorPrompt] = useState('');
    const [prompts, setPrompts] = useState<Prompt[]>([]);
    const [outputs, setOutputs] = useState<Output[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isApiKeySelected, setIsApiKeySelected] = useState(false);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    
    const nextId = useRef(0);
    const abortControllerRef = useRef<AbortController | null>(null);
    const activeRequests = useRef(0);

    const checkApiKey = useCallback(async () => {
        if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
            setIsApiKeySelected(true);
        } else {
            setIsApiKeySelected(false);
        }
    }, []);
    
    useEffect(() => {
        const savedTheme = localStorage.getItem('drexbanana-theme') as Theme;
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setTheme(savedTheme || (prefersDark ? 'dark' : 'light'));
        checkApiKey();
    }, [checkApiKey]);

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
            document.documentElement.classList.remove('light');
        } else {
            document.documentElement.classList.add('light');
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('drexbanana-theme', theme);
    }, [theme]);

    const handleThemeToggle = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

    const handleFileUpload = async (files: FileList) => {
        const newImages: UploadedImage[] = [];
        for (const file of Array.from(files)) {
            const id = nextId.current++;
            const base64Data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => resolve((reader.result as string).split(',')[1]);
                reader.onerror = error => reject(error);
            });
            newImages.push({ id, file, base64Data });
        }
        setUploadedImages(prev => [...prev, ...newImages]);
    };

    const handleGenerate = () => {
        if (isGenerating || uploadedImages.length === 0) return;
        const isVectorReady = (mode === 'vector' || mode === 'video') && vectorPrompt.trim() !== '';
        const isMatrixReady = mode === 'matrix' && prompts.length > 0;
        if ((!isVectorReady && !isMatrixReady) || (mode === 'video' && !isApiKeySelected)) return;

        abortControllerRef.current = new AbortController();
        setIsGenerating(true);

        const promptsToUse = (mode === 'vector' || mode === 'video') ? [{ id: null, text: vectorPrompt }] : prompts;
        const newOutputs: Output[] = [];
        for (const image of uploadedImages) {
            for (const prompt of promptsToUse) {
                newOutputs.push({
                    id: nextId.current++,
                    sourceImageId: image.id,
                    promptId: prompt.id,
                    imageUrl: null,
                    status: 'pending',
                    error: null,
                    type: mode === 'video' ? 'video' : 'image',
                });
            }
        }
        setOutputs(newOutputs);
    };

    const processQueue = useCallback(async () => {
        const outputToProcess = outputs.find(o => o.status === 'pending');
        if (!outputToProcess || activeRequests.current >= API_CONCURRENCY_LIMIT || !isGenerating) {
            return;
        }

        activeRequests.current++;
        setOutputs(prev => prev.map(o => o.id === outputToProcess.id ? { ...o, status: 'generating' } : o));
        
        const sourceImage = uploadedImages.find(img => img.id === outputToProcess.sourceImageId);
        let promptText = "Make this image better";
        if (mode === 'vector' || mode === 'video') {
            promptText = vectorPrompt || promptText;
        } else {
            const matrixPrompt = prompts.find(p => p.id === outputToProcess.promptId);
            promptText = matrixPrompt?.text || promptText;
        }

        if (sourceImage && abortControllerRef.current) {
            try {
                const mediaUrl = outputToProcess.type === 'video'
                    ? await generateVideo(sourceImage.base64Data, promptText, abortControllerRef.current.signal, aspectRatio)
                    : await generateImageEdit(sourceImage.base64Data, promptText, abortControllerRef.current.signal);
                setOutputs(prev => prev.map(o => o.id === outputToProcess.id ? { ...o, status: 'complete', imageUrl: mediaUrl } : o));
            } catch (error: any) {
                if (mode === 'video' && error.message?.includes('Requested entity was not found')) {
                    setIsApiKeySelected(false);
                    setOutputs(prev => prev.map(o => o.id === outputToProcess.id ? { ...o, status: 'error', error: 'Invalid API Key. Please select a valid key.' } : o));
                } else {
                    setOutputs(prev => prev.map(o => o.id === outputToProcess.id ? { ...o, status: 'error', error: error.message === 'Aborted' ? 'Cancelled by user.' : error.message } : o));
                }
            }
        }

        activeRequests.current--;
    }, [outputs, isGenerating, uploadedImages, mode, vectorPrompt, prompts, aspectRatio]);

    useEffect(() => {
        const pendingCount = outputs.filter(o => o.status === 'pending').length;
        const generatingCount = outputs.filter(o => o.status === 'generating').length;

        if (isGenerating) {
            if (pendingCount === 0 && generatingCount === 0) {
                setIsGenerating(false);
            } else if (pendingCount > 0 && activeRequests.current < API_CONCURRENCY_LIMIT) {
                for (let i = 0; i < API_CONCURRENCY_LIMIT - activeRequests.current; i++) {
                    processQueue();
                }
            }
        }
    }, [outputs, isGenerating, processQueue]);
    
    const handleCancel = () => {
        abortControllerRef.current?.abort();
        setIsGenerating(false);
        setOutputs(prev => prev.map(o => (o.status === 'pending' || o.status === 'generating' ? { ...o, status: 'error', error: 'Cancelled by user.' } : o)));
    };
    
    const handleRegenerate = (id: number) => {
        setOutputs(prev => prev.map(o => o.id === id ? { ...o, status: 'pending', error: null, imageUrl: null } : o));
        if (!isGenerating) {
            setIsGenerating(true);
            abortControllerRef.current = new AbortController();
        }
    };
    
    const completedCount = outputs.filter(o => o.status === 'complete' || o.status === 'error').length;

    const handleDownloadAll = () => {
        outputs.forEach((output, index) => {
            if (output.status === 'complete' && output.imageUrl) {
                setTimeout(() => {
                    const fileExtension = output.type === 'video' ? 'mp4' : 'png';
                    handleDownload(output.imageUrl, `drexbanana_${output.id}.${fileExtension}`);
                }, index * 200);
            }
        });
    };

    const handleDownload = (url: string, filename = `drexbanana_${Date.now()}.png`) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleSelectKey = async () => {
        if (window.aistudio) {
            await window.aistudio.openSelectKey();
            // Assume selection is successful to avoid race conditions
            setIsApiKeySelected(true);
        }
    };

    return (
        <div className="bg-light-bg dark:bg-dark-bg min-h-screen">
            <div className="max-w-md mx-auto p-4 space-y-6">
                <Header theme={theme} onToggle={handleThemeToggle} />

                <ModeSelector mode={mode} onSelect={(newMode) => { setMode(newMode); setOutputs([]); if (newMode === 'video') checkApiKey(); }} />

                <ImageUploader 
                    images={uploadedImages} 
                    onUpload={handleFileUpload}
                    onRemove={(id) => setUploadedImages(prev => prev.filter(img => img.id !== id))}
                    onClear={() => setUploadedImages([])}
                />
                
                <PromptManager
                    mode={mode}
                    prompts={prompts}
                    vectorPrompt={vectorPrompt}
                    onVectorPromptChange={setVectorPrompt}
                    onAddPrompt={(title, text) => setPrompts(prev => [...prev, { id: nextId.current++, title, text }])}
                    onRemovePrompt={(id) => setPrompts(prev => prev.filter(p => p.id !== id))}
                />

                {mode === 'video' && (
                    <NeoCard>
                        <h2 className="text-lg font-bold mb-2 text-light-text dark:text-dark-text">3. Video Settings</h2>
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="aspectRatio" className="font-bold text-light-text dark:text-dark-text text-sm mb-1 block">1. Aspect Ratio</label>
                                <select
                                    id="aspectRatio"
                                    value={aspectRatio}
                                    onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                                    className="w-full p-2 border-2 border-light-text dark:border-dark-text rounded-xl bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text focus:outline-none focus:ring-2 ring-accent-1"
                                >
                                    <option value="1:1">1:1 (Square)</option>
                                    <option value="16:9">16:9 (Landscape)</option>
                                    <option value="9:16">9:16 (Portrait)</option>
                                </select>
                            </div>
                            <div>
                                <label className="font-bold text-light-text dark:text-dark-text text-sm mb-1 block">2. API Key</label>
                                {isApiKeySelected ? (
                                    <div className="p-3 border-2 border-dashed border-accent-3/50 rounded-xl text-center text-sm bg-light-bg dark:bg-dark-bg text-accent-3 font-bold">
                                        ✓ API Key Selected
                                    </div>
                                ) : (
                                    <div>
                                        <p className="mb-2 text-xs text-light-text/70 dark:text-dark-text/70">
                                            Video generation requires a Google AI Studio API key with billing enabled. See the{' '}
                                            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline">billing documentation</a>.
                                        </p>
                                        <NeoButton onClick={handleSelectKey} className="w-full text-center py-2" bgColorClass="bg-accent-2">
                                            Select API Key
                                        </NeoButton>
                                    </div>
                                )}
                            </div>
                        </div>
                    </NeoCard>
                )}

                <div>
                    {isGenerating ? (
                        <NeoCard className="text-center">
                            <div className="flex items-center justify-center gap-2 mb-3">
                                <SpinnerIcon className="w-6 h-6 animate-spin" />
                                <span className="text-light-text dark:text-dark-text">Generating... ({completedCount}/{outputs.length})</span>
                            </div>
                            <NeoButton onClick={handleCancel} className="w-full text-center py-2" bgColorClass="bg-light-error text-dark-text">
                                Cancel
                            </NeoButton>
                        </NeoCard>
                    ) : (
                        <NeoButton 
                            onClick={handleGenerate} 
                            className="w-full text-center py-4 text-xl" 
                            bgColorClass="bg-accent-3" 
                            disabled={uploadedImages.length === 0 || (mode === 'matrix' ? prompts.length === 0 : !vectorPrompt.trim()) || (mode === 'video' && !isApiKeySelected)}>
                            Generate
                        </NeoButton>
                    )}
                </div>

                {outputs.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center pt-4">
                            <h2 className="text-xl font-bold text-light-text dark:text-dark-text">{mode === 'video' ? '4. Results' : '3. Results'}</h2>
                            {!isGenerating && outputs.some(o => o.status === 'complete') && (
                                <NeoButton onClick={handleDownloadAll} className="px-4 py-2 text-sm" bgColorClass="bg-accent-1">Download All</NeoButton>
                            )}
                        </div>
                        {outputs.map(o => {
                            let promptTitle = "Result";
                            if (mode === 'matrix') {
                                const p = prompts.find(pr => pr.id === o.promptId);
                                promptTitle = p ? p.title : "Result";
                            }
                            return <OutputCard key={o.id} output={o} promptTitle={promptTitle} onRegenerate={handleRegenerate} onDownload={(url) => handleDownload(url, `drexbanana_${o.id}.${o.type === 'video' ? 'mp4' : 'png'}`)}/>;
                        })}
                    </div>
                )}

                <footer className="text-center pt-8 text-light-text/70 dark:text-dark-text/70">
                    <a href="https://ko-fi.com/drexproximity" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 mb-4">
                       <NeoButton><span>☕</span> Support Me</NeoButton>
                    </a>
                    <p className="text-xs">Made by @drexproximity</p>
                </footer>
            </div>
        </div>
    );
}