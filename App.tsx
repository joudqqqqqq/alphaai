
import React, { useState, useRef, useEffect } from 'react';
import { AppStatus, ImageState, EditMode, Message } from './types';
import { APP_NAME, APP_THEME, MODES } from './constants';
import { processAlphaImage, startAlphaChat } from './services/geminiService';
import Button from './components/Button';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [mode, setMode] = useState<EditMode>(EditMode.STYLE);
  const [image, setImage] = useState<ImageState>({ 
    original: null, 
    reference: null, 
    edited: null, 
    originalMimeType: null, 
    referenceMimeType: null 
  });
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'ALPHA online. Awaiting stylistic parameters.' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatSession, setChatSession] = useState<any>(null);
  const [isChatTyping, setIsChatTyping] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const refInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startAlphaChat().then(setChatSession);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'original' | 'reference') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImage(p => ({
          ...p,
          [type]: ev.target?.result as string,
          [type === 'original' ? 'originalMimeType' : 'referenceMimeType']: file.type,
          edited: null
        }));
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!image.original) return setError("SYSTEM: Primary specimen missing.");
    if (mode !== EditMode.STYLE && !image.reference) return setError("SYSTEM: Secondary specimen required for this vector.");
    
    setStatus(AppStatus.EDITING);
    setError(null);
    try {
      const result = await processAlphaImage(
        image.original, 
        image.originalMimeType!, 
        mode, 
        prompt, 
        image.reference || undefined, 
        image.referenceMimeType || undefined
      );
      setImage(p => ({ ...p, edited: result }));
      setStatus(AppStatus.SUCCESS);
    } catch (err: any) {
      setError(`CRITICAL ERROR: ${err.message}`);
      setStatus(AppStatus.IDLE);
    }
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || !chatSession) return;
    const userText = chatInput;
    setMessages(p => [...p, { role: 'user', text: userText }]);
    setChatInput('');
    setIsChatTyping(true);
    
    try {
      const response = await chatSession.sendMessage({ message: userText });
      setMessages(p => [...p, { role: 'model', text: response.text }]);
    } catch {
      setMessages(p => [...p, { role: 'model', text: "Signal lost. Reconnecting to Alpha Core..." }]);
    } finally {
      setIsChatTyping(false);
    }
  };

  const isDual = mode !== EditMode.STYLE;

  return (
    <div className={`min-h-screen ${APP_THEME.bg} ${APP_THEME.textMain} flex flex-col font-sans selection:bg-violet-500/30 overflow-x-hidden`}>
      {/* Dynamic Background Effect */}
      <div className="fixed inset-0 pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-600/20 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-fuchsia-600/10 blur-[120px] rounded-full"></div>
      </div>

      {/* Header */}
      <nav className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-[60]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="group flex items-center gap-4 cursor-default">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 bg-violet-600 rounded-lg blur-md group-hover:blur-xl transition-all opacity-50"></div>
              <div className="relative w-full h-full bg-black border border-white/10 rounded-lg flex items-center justify-center font-black text-xl text-violet-400">
                A
              </div>
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-black tracking-[0.2em] uppercase glitch-text">
                {APP_NAME}
              </h1>
              <span className="text-[8px] font-black tracking-[0.4em] text-zinc-600 uppercase">Neural Synthesis Engine</span>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <button 
              onClick={() => setImage({original:null, reference:null, edited:null, originalMimeType:null, referenceMimeType:null})} 
              className="text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
            >
              Reset Terminal
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 relative z-10">
        {/* Viewport */}
        <div className="lg:col-span-8 space-y-8">
          <div className={`aspect-[4/5] bg-[#0c0c0e] rounded-[2.5rem] border ${APP_THEME.panelBorder} overflow-hidden relative group shadow-2xl`}>
            {status === AppStatus.EDITING && (
              <div className="absolute inset-0 z-30 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center">
                <div className="relative w-32 h-32 mb-8">
                  <div className="absolute inset-0 border-2 border-violet-500/20 rounded-full"></div>
                  <div className="absolute inset-0 border-2 border-t-violet-500 rounded-full animate-spin"></div>
                  <div className="absolute inset-4 border border-fuchsia-500/30 rounded-full animate-[spin_3s_linear_infinite_reverse]"></div>
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.5em] text-violet-400 animate-pulse">Reconfiguring Molecular Structure</p>
              </div>
            )}
            
            {image.edited ? (
              <img src={image.edited} className="w-full h-full object-contain animate-fade-in" />
            ) : image.original ? (
              <img src={image.original} className="w-full h-full object-contain opacity-40 grayscale group-hover:opacity-100 group-hover:grayscale-0 transition-all duration-1000" />
            ) : (
              <div 
                className="w-full h-full flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-white/[0.02]" 
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-24 h-24 border border-white/5 rounded-full flex items-center justify-center mb-6 group-hover:border-violet-500/50 group-hover:bg-violet-500/10 transition-all shadow-inner">
                  <span className="text-4xl font-thin text-zinc-700 group-hover:text-violet-400">+</span>
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-600 group-hover:text-zinc-400">Input Primary Specimen</p>
              </div>
            )}
            <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => handleUpload(e, 'original')} />
          </div>

          <div className="flex gap-4 pb-4 overflow-x-auto scrollbar-hide">
             {/* Thumbnail slots with more character */}
             <div className={`w-24 h-24 rounded-2xl border transition-all overflow-hidden flex-shrink-0 bg-black ${image.original ? 'border-violet-500/30' : 'border-white/5'}`}>
                {image.original ? <img src={image.original} className="w-full h-full object-cover grayscale" /> : <div className="w-full h-full flex items-center justify-center text-zinc-800 text-xs">S-01</div>}
             </div>
             {isDual && (
                <div 
                  onClick={() => refInputRef.current?.click()}
                  className={`w-24 h-24 rounded-2xl border-2 border-dashed transition-all overflow-hidden flex-shrink-0 flex items-center justify-center cursor-pointer ${image.reference ? 'border-fuchsia-500/30 bg-black' : 'border-zinc-800 hover:border-fuchsia-500/40 bg-white/5'}`}
                >
                  {image.reference ? <img src={image.reference} className="w-full h-full object-cover" /> : <span className="text-zinc-600 text-xl font-light">+</span>}
                </div>
             )}
             <input type="file" ref={refInputRef} className="hidden" onChange={(e) => handleUpload(e, 'reference')} />
          </div>
        </div>

        {/* Intelligence Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className={`${APP_THEME.panel} p-8 rounded-[2rem] border ${APP_THEME.panelBorder} shadow-2xl relative overflow-hidden`}>
            {/* Gloss Effect */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 blur-3xl rounded-full"></div>

            <div className="mb-10">
              <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-violet-500 mb-6">Execution Vector</h2>
              <div className="grid grid-cols-1 gap-3">
                {MODES.map(m => (
                  <button 
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`group text-left p-5 rounded-2xl border transition-all relative overflow-hidden ${mode === m.id ? 'bg-violet-600/10 border-violet-500/50 text-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.1)]' : 'bg-[#121216] border-transparent text-zinc-500 hover:border-zinc-800 hover:bg-[#16161c]'}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black uppercase tracking-widest">{m.name}</span>
                      {mode === m.id && <div className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-pulse"></div>}
                    </div>
                    <p className="text-[10px] font-bold opacity-40 leading-relaxed">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {mode === EditMode.STYLE && !image.reference && (
              <div className="mb-10 animate-fade-in">
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-violet-500 mb-4">Prompt Matrix</h2>
                <div className="relative">
                  <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe clothing aesthetic..."
                    className="w-full bg-black border border-white/5 rounded-2xl p-5 text-xs font-bold text-white placeholder:text-zinc-800 outline-none focus:border-violet-500/40 transition-all h-28 resize-none shadow-inner"
                  />
                  <div className="absolute bottom-3 right-4 text-[8px] font-black uppercase text-zinc-800 tracking-widest pointer-events-none">Input Buffer</div>
                </div>
              </div>
            )}

            {error && <div className="mb-6 p-4 bg-red-500/5 border border-red-500/20 text-red-400 text-[10px] uppercase font-black tracking-widest rounded-xl animate-shake">{error}</div>}

            <Button 
              className={`w-full py-6 text-[10px] font-black uppercase tracking-[0.4em] rounded-2xl transition-all shadow-xl bg-violet-600 hover:bg-violet-500 text-black active:scale-[0.98] ${APP_THEME.accentGlow}`}
              onClick={handleGenerate}
              isLoading={status === AppStatus.EDITING}
            >
              Start Synthesis
            </Button>
          </div>

          <div className="p-8 bg-black/40 border border-white/5 rounded-[2rem] space-y-4">
             <div className="flex items-center gap-3">
                <div className="w-1 h-4 bg-violet-500 rounded-full"></div>
                <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Terminal Status</h3>
             </div>
             <p className="text-[9px] text-zinc-600 font-bold leading-relaxed uppercase tracking-wider">
               Environment: Virtual Synthesis<br/>
               Latency: Minimal<br/>
               Core: Gemini Advanced V3
             </p>
          </div>
        </div>
      </main>

      {/* Futuristic AI ChatBot */}
      <div className={`fixed bottom-8 right-8 z-[100] transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] ${isChatOpen ? 'w-[360px] h-[520px]' : 'w-14 h-14'}`}>
        {isChatOpen ? (
          <div className="w-full h-full bg-[#0a0a0c]/90 backdrop-blur-2xl rounded-[2.5rem] border border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden animate-scale-in">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-violet-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">Alpha Assistant</span>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/5 text-zinc-500 transition-colors">✕</button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl text-[11px] font-medium leading-relaxed tracking-wide ${m.role === 'user' ? 'bg-violet-600 text-black shadow-lg shadow-violet-600/20' : 'bg-white/5 text-zinc-300 border border-white/5'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {isChatTyping && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                    <div className="flex gap-1">
                      <div className="w-1 h-1 bg-zinc-600 rounded-full animate-bounce"></div>
                      <div className="w-1 h-1 bg-zinc-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                      <div className="w-1 h-1 bg-zinc-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-6 bg-black/40 border-t border-white/5">
              <div className="flex gap-2 p-1 bg-white/5 border border-white/5 rounded-2xl focus-within:border-violet-500/30 transition-all">
                <input 
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Communicate with Alpha..."
                  className="flex-1 bg-transparent px-4 py-3 text-[11px] outline-none text-white placeholder:text-zinc-700"
                />
                <button 
                  onClick={sendMessage} 
                  className="w-10 h-10 bg-violet-600 rounded-xl flex items-center justify-center text-black font-bold transition-transform active:scale-90"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button 
            onClick={() => setIsChatOpen(true)}
            className="w-full h-full bg-violet-600 rounded-full shadow-[0_0_40px_rgba(139,92,246,0.3)] flex items-center justify-center text-xl transition-all hover:scale-110 active:scale-95 group relative"
          >
            <div className="absolute inset-0 bg-violet-400 rounded-full animate-ping opacity-20 group-hover:opacity-40"></div>
            <span className="relative text-black font-black text-xs">AI</span>
          </button>
        )}
      </div>

      <style>{`
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scale-in { from { opacity: 0; transform: scale(0.9) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .animate-fade-in { animation: fade-in 0.6s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.5s cubic-bezier(0.23, 1, 0.32, 1) forwards; }
        
        .glitch-text {
          position: relative;
          display: inline-block;
        }
        .glitch-text::before, .glitch-text::after {
          content: '${APP_NAME}';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          opacity: 0.8;
        }
        .glitch-text:hover::before {
          animation: glitch 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94) both infinite;
          color: #ff00ff;
          z-index: -1;
        }
        .glitch-text:hover::after {
          animation: glitch 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94) reverse both infinite;
          color: #00ffff;
          z-index: -2;
        }
        
        @keyframes glitch {
          0% { transform: translate(0); }
          20% { transform: translate(-2px, 2px); }
          40% { transform: translate(-2px, -2px); }
          60% { transform: translate(2px, 2px); }
          80% { transform: translate(2px, -2px); }
          100% { transform: translate(0); }
        }
        
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

export default App;
