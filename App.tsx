import React, { useState } from 'react';
import { fetchFileContent } from './services/github';
import { generateExplanationScript, askQuestionAboutCode } from './services/gemini';
import { generateSpeech } from './services/murf';
import { transcribeAudio } from './services/deepgram';
import { AppStatus, GitHubFile, ChatMessage } from './types';
import CodeViewer from './components/CodeViewer';
import AudioPlayer from './components/AudioPlayer';
import ChatInterface from './components/ChatInterface';

// Example URL for quick testing
const DEMO_URL = "https://github.com/facebook/react/blob/main/packages/react/src/React.js";

const App: React.FC = () => {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  
  const [fileData, setFileData] = useState<GitHubFile | null>(null);
  const [script, setScript] = useState<string>('');
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const handleFetchAndAnalyze = async (inputUrl: string) => {
    if (!inputUrl) return;
    
    // Reset State
    setStatus(AppStatus.FETCHING_CODE);
    setError(null);
    setFileData(null);
    setScript('');
    setAudioBuffer(null);
    setMessages([]);

    try {
      // 1. Fetch Code
      const file = await fetchFileContent(inputUrl);
      setFileData(file);
      
      // 2. Analyze Code (Script Generation via Gemini)
      setStatus(AppStatus.ANALYZING);
      const explanation = await generateExplanationScript(file.content, file.name);
      setScript(explanation);
      
      // 3. Synthesize Voice (TTS via Murf)
      setStatus(AppStatus.SYNTHESIZING);
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buffer = await generateSpeech(explanation, audioCtx);
      setAudioBuffer(buffer);
      // Do not close context immediately if you want to keep playing, 
      // but AudioPlayer manages its own context or we pass one. 
      // The service created a buffer using this context, so we should keep it or let AudioPlayer handle playback context.
      // AudioPlayer currently creates its own context. We need to match sample rates or pass data safely.
      // Ideally, services/murf returns decoded data. AudioPlayer uses its own context.
      // Let's rely on the buffer being compatible.
      
      setStatus(AppStatus.READY);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
      setStatus(AppStatus.ERROR);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!fileData) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, newMessage]);
    setIsChatLoading(true);

    try {
      // 1. Get Answer from Gemini
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      const responseText = await askQuestionAboutCode(text, fileData.content, history);
      
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, botMessage]);

      // 2. Speak Answer via Murf
      // Fire and forget audio generation for chat to make text appear faster
      playResponseAudio(responseText);

    } catch (e) {
       console.error(e);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleSendAudio = async (audioBlob: Blob) => {
    if (!fileData) return;
    
    const tempUserMsgId = Date.now().toString();
    setMessages(prev => [...prev, {
        id: tempUserMsgId,
        role: 'user',
        text: 'Listening...', 
        timestamp: Date.now()
    }]);
    
    setIsChatLoading(true);

    try {
        // 1. Transcribe Audio (Deepgram)
        const transcribedText = await transcribeAudio(audioBlob);
        
        // Update user message with transcript
        setMessages(prev => prev.map(msg => 
            msg.id === tempUserMsgId ? { ...msg, text: transcribedText || "(No speech detected)" } : msg
        ));

        if (!transcribedText) {
            setIsChatLoading(false);
            return;
        }

        // 2. Get Answer from Gemini
        const history = messages.map(m => ({ role: m.role, text: m.text }));
        const responseText = await askQuestionAboutCode(transcribedText, fileData.content, history);

        const botMessage: ChatMessage = {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: responseText,
            timestamp: Date.now()
        };
        setMessages(prev => [...prev, botMessage]);

        // 3. Speak Answer via Murf
        await playResponseAudio(responseText);

    } catch (e) {
        console.error("Voice processing error", e);
        setMessages(prev => prev.map(msg => 
            msg.id === tempUserMsgId ? { ...msg, text: "(Error processing voice)" } : msg
        ));
    } finally {
        setIsChatLoading(false);
    }
  };

  // Helper to play short audio responses
  const playResponseAudio = async (text: string) => {
      try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const buffer = await generateSpeech(text, audioCtx);
          const source = audioCtx.createBufferSource();
          source.buffer = buffer;
          source.connect(audioCtx.destination);
          source.start();
      } catch (err) {
          console.error("Failed to generate TTS for chat response", err);
      }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0d1117] text-gray-300 font-sans">
      {/* Header */}
      <header className="flex-none h-16 border-b border-gray-800 bg-[#161b22] flex items-center px-6 justify-between">
        <div className="flex items-center gap-3 select-none">
            {/* Logo Icon */}
            <svg width="40" height="32" viewBox="0 0 50 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="transform scale-90">
              <path d="M10 10C10 12.7614 7.76142 15 5 15C2.23858 15 0 12.7614 0 10C0 7.23858 2.23858 5 5 5C7.76142 5 10 7.23858 10 10Z" fill="#3b82f6"/>
              <path d="M10 30C10 32.7614 7.76142 35 5 35C2.23858 35 0 32.7614 0 30C0 27.2386 2.23858 25 5 25C7.76142 25 10 27.2386 10 30Z" fill="#3b82f6"/>
              <path d="M50 20C50 22.7614 47.7614 25 45 25C42.2386 25 40 22.7614 40 20C40 17.2386 42.2386 15 45 15C47.7614 15 50 17.2386 50 20Z" fill="#f97316"/>
              <path d="M8 12L20 18" stroke="#3b82f6" strokeWidth="3"/>
              <path d="M8 28L20 22" stroke="#3b82f6" strokeWidth="3"/>
              <path d="M30 20L41 20" stroke="#f97316" strokeWidth="3"/>
              {/* Central Processing Block */}
              <defs>
                <linearGradient id="paint0_linear" x1="20" y1="20" x2="30" y2="20" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#3b82f6"/>
                    <stop offset="1" stopColor="#f97316"/>
                </linearGradient>
              </defs>
              <path d="M20 10H30L26 30H24L20 10Z" fill="url(#paint0_linear)"/>
            </svg>
            
            <div className="flex flex-col justify-center leading-none">
                <h1 className="text-2xl font-bold tracking-tight">
                    <span className="text-white">Git</span>
                    <span className="text-gradient">Voice</span>
                </h1>
            </div>
        </div>

        <div className="flex items-center gap-4 w-1/2">
            <input 
                type="text" 
                placeholder="Paste GitHub File URL (e.g. https://github.com/owner/repo/blob/main/file.js)"
                className="w-full bg-[#0d1117] border border-gray-700 rounded-md px-4 py-2 text-sm focus:outline-none focus:border-brand-blue text-white placeholder-gray-600 transition-colors"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFetchAndAnalyze(url)}
            />
            <button 
                onClick={() => handleFetchAndAnalyze(url)}
                disabled={status === AppStatus.FETCHING_CODE || status === AppStatus.ANALYZING || status === AppStatus.SYNTHESIZING}
                className="bg-brand-gradient hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-md text-sm font-bold transition-all whitespace-nowrap shadow-lg shadow-brand-blue/20"
            >
                {status === AppStatus.FETCHING_CODE ? 'Fetching...' : 
                 status === AppStatus.ANALYZING ? 'Analyzing...' :
                 status === AppStatus.SYNTHESIZING ? 'Synthesizing...' : 'Narrate'}
            </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Panel: Code Viewer */}
        <div className="flex-1 min-w-0 relative">
          {fileData ? (
             <CodeViewer code={fileData.content} fileName={fileData.name} />
          ) : (
             <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-6 p-8 text-center bg-[#0d1117]">
                 <div className="w-24 h-24 bg-gray-800/50 rounded-full flex items-center justify-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-brand-gradient opacity-10 group-hover:opacity-20 transition-opacity"></div>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                 </div>
                 <div>
                    <h2 className="text-xl font-medium text-white">Ready to Listen?</h2>
                    <p className="text-gray-400 max-w-md mx-auto mt-2 text-sm">Paste a GitHub file URL above to generate an audio walkthrough of the code logic.</p>
                 </div>
                 <button 
                    onClick={() => {
                        setUrl(DEMO_URL);
                        handleFetchAndAnalyze(DEMO_URL);
                    }}
                    className="text-brand-blue hover:text-brand-orange text-sm font-medium transition-colors border-b border-brand-blue/30 hover:border-brand-orange"
                 >
                    Try a demo file
                 </button>
             </div>
          )}
          
          {/* Error Overlay */}
          {error && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
                <div className="bg-red-900/20 border border-red-500/50 p-6 rounded-lg max-w-md text-center backdrop-blur-sm">
                    <h3 className="text-red-400 font-bold mb-2">Error</h3>
                    <p className="text-red-200 text-sm">{error}</p>
                    <button 
                        onClick={() => setError(null)}
                        className="mt-4 px-4 py-2 bg-red-600/20 hover:bg-red-600/40 text-red-200 rounded text-sm transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
          )}
        </div>

        {/* Right Panel: Audio & Chat */}
        <div className="w-[400px] border-l border-gray-800 bg-[#161b22] flex flex-col">
            <div className="p-6 border-b border-gray-800">
                <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand-orange"></span>
                    Audio Walkthrough
                </h2>
                <AudioPlayer audioBuffer={audioBuffer} script={script} />
            </div>
            
            <div className="flex-1 p-4 overflow-hidden h-full">
               <ChatInterface 
                 messages={messages} 
                 onSendMessage={handleSendMessage}
                 onSendAudio={handleSendAudio}
                 isLoading={isChatLoading}
               />
            </div>
        </div>

      </main>
    </div>
  );
};

export default App;