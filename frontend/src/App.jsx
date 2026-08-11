import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';


const TypewriterText = ({ text, scrollToBottom }) => {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let i = 0;
    setDisplayedText("");
    const interval = setInterval(() => {
      setDisplayedText(text.slice(0, i + 1));
      if (i % 10 === 0) scrollToBottom(); 
      i++;
      if (i >= text.length) clearInterval(interval);
    }, 25);
    
    return () => clearInterval(interval);
  }, [text, scrollToBottom]); 

  return (
    <div className="text-sm font-medium overflow-hidden">
      <ReactMarkdown>{displayedText}</ReactMarkdown>
    </div>
  );
};

export default function App() {
  // Menambahkan ID unik untuk gembok React
  const defaultGreeting = { id: 1, sender: "npc", text: "Pagi, Gha! ☀️ Udara hari ini sangat cocok untuk alkimia. Mau ngobrol santai atau kita langsung meracik bahan di kuali?" };
  
  const [mode, setMode] = useState("chat"); 
  const [affinity, setAffinity] = useState(10); 
  const [message, setMessage] = useState("");
  const [ingredients, setIngredients] = useState(["", "", ""]);
  
  const [chatLog, setChatLog] = useState([defaultGreeting]);
  const [isLoading, setIsLoading] = useState(false);
  
  const chatEndRef = useRef(null);


  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);
  
  useEffect(() => {
    scrollToBottom();
  }, [chatLog, isLoading, scrollToBottom]);

  const increaseAffinity = () => {
    setAffinity(prev => (prev >= 100 ? 100 : prev + 10));
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    const historyToSend = [...chatLog];
    
    
    const cleanChatLog = chatLog.map(chat => ({ ...chat, isNew: false }));
    const newChat = [...cleanChatLog, { id: Date.now(), sender: "player", text: message }];
    
    setChatLog(newChat);
    setMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:8080/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: historyToSend, message: message }),
      });
      const data = await response.json();
      
     
      setChatLog([...newChat, { id: Date.now() + 1, sender: "npc", text: data.candidates[0].content.parts[0].text, isNew: true }]);
      increaseAffinity();
    } catch (error) {
      setChatLog([...newChat, { id: Date.now() + 1, sender: "npc", text: "*Kuali meledak! Gagal terhubung ke server.*", isNew: true }]);
    } finally {
      setIsLoading(false);
    }
  };

  const sendSynthesis = async (e) => {
    e.preventDefault();
    if (ingredients.some(ing => !ing.trim())) {
      alert("Masukkan 3 bahan dulu, Gha!");
      return;
    }

    const cleanChatLog = chatLog.map(chat => ({ ...chat, isNew: false }));
    const actionText = `*Gha melempar [${ingredients.join(", ")}] ke dalam kuali...*`;
    const newChat = [...cleanChatLog, { id: Date.now(), sender: "player", text: actionText }];
    
    setChatLog(newChat);
    setIngredients(["", "", ""]);
    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:8080/api/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients: ingredients }),
      });
      const data = await response.json();
      setChatLog([...newChat, { id: Date.now() + 1, sender: "npc", text: data.candidates[0].content.parts[0].text, isNew: true }]);
      increaseAffinity();
    } catch (error) {
      setChatLog([...newChat, { id: Date.now() + 1, sender: "npc", text: "*Sintesis Gagal! Bahan hancur terbakar.*", isNew: true }]);
    } finally {
      setIsLoading(false);
    }
  };

  const exportPDF = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-100 to-teal-50 p-4 md:p-6 font-sans flex items-center justify-center relative overflow-x-hidden overflow-y-auto print:bg-white print:p-0">
      
      <div className="absolute top-[-5%] left-[-5%] w-96 h-96 bg-yellow-300/30 rounded-full blur-[100px] pointer-events-none print:hidden"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-teal-300/20 rounded-full blur-[100px] pointer-events-none print:hidden"></div>

      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Nunito:wght@400;600;700&display=swap');
          .font-nunito { font-family: 'Nunito', sans-serif; }
          .markdown-content p { margin-bottom: 0.75rem; }
          .markdown-content strong { color: #d97706; font-weight: 800; }
          .markdown-content em { color: #0f766e; font-style: italic; }
          @media print {
            body { background: white !important; }
            .no-print { display: none !important; }
            .print-area { box-shadow: none !important; border: none !important; height: auto !important; overflow: visible !important; }
          }
        `}
      </style>

      <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-3 gap-6 h-auto md:h-[85vh] relative z-10 font-nunito print:block print:w-full">
        
        <div className="col-span-1 flex flex-col gap-6 no-print">
          
          <div className="bg-white/60 backdrop-blur-xl rounded-[2rem] p-6 border border-white shadow-[0_8px_30px_rgb(0,0,0,0.05)] flex flex-col items-center text-center">
            <div className={`w-24 h-24 rounded-2xl border-4 flex items-center justify-center shadow-lg mb-6 transition-all duration-500 ${affinity >= 50 ? 'bg-gradient-to-br from-amber-400 to-orange-500 border-yellow-200 rotate-6' : 'bg-gradient-to-br from-teal-400 to-emerald-500 border-teal-200 rotate-3'}`}>
              <span className="text-4xl text-white mt-2 drop-shadow-md font-bold">R</span>
            </div>
            <h1 className="text-xl text-slate-800 mb-2 font-black">RESNA</h1>
            <p className="text-xs font-bold text-teal-800 tracking-widest uppercase bg-teal-100/80 px-4 py-1.5 rounded-full">
              {affinity >= 80 ? "Grand Alchemist" : "Apprentice"}
            </p>

            <div className="w-full mt-6 text-left">
              <div className="flex justify-between text-slate-500 text-xs font-bold mb-1">
                <span>Affinity</span>
                <span className="text-rose-500">❤️ {affinity}/100</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2.5 shadow-inner overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-rose-400 to-pink-500 h-2.5 rounded-full transition-all duration-700 ease-out"
                  style={{ width: affinity + '%' }}
                ></div>
              </div>
            </div>
          </div>

          <div className="bg-white/60 backdrop-blur-xl rounded-[2rem] p-6 border border-white shadow-[0_8px_30px_rgb(0,0,0,0.05)] flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              <h2 className="text-xs text-slate-400 mb-4 font-bold tracking-widest">MODE KUALI</h2>
              <button onClick={() => setMode("chat")} className={`w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 border ${mode === 'chat' ? 'bg-amber-100 border-amber-300 text-amber-700 shadow-md' : 'bg-transparent border-slate-200 text-slate-500 hover:bg-slate-50'}`}>💬 Ngobrol Santai</button>
              <button onClick={() => setMode("synth")} className={`w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 border ${mode === 'synth' ? 'bg-teal-100 border-teal-300 text-teal-700 shadow-md' : 'bg-transparent border-slate-200 text-slate-500 hover:bg-slate-50'}`}>🧪 Sintesis Ramuan</button>
            </div>
            <div className="mt-6 space-y-3">
              <button onClick={exportPDF} className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md active:scale-95 text-sm">📜 Catat Resep (PDF)</button>
              <button onClick={() => { setChatLog([defaultGreeting]); setAffinity(10); }} className="w-full bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold py-3.5 rounded-xl transition-all border border-rose-200 active:scale-95 text-sm">🔄 Bersihkan Kuali</button>
            </div>
          </div>
        </div>

        <div className="col-span-1 md:col-span-2 flex flex-col gap-6 min-h-[60vh] md:min-h-0 min-w-0">
          
          <div className="print-area bg-white/70 backdrop-blur-xl rounded-[2rem] p-6 border border-white shadow-[0_8px_30px_rgb(0,0,0,0.05)] flex-1 overflow-y-auto space-y-6 scrollbar-hide">
            
            {/* PERBAIKAN PENTING: Menggunakan chat.id sebagai key */}
            {chatLog.map((chat) => (
              <div key={chat.id} className={`flex ${chat.sender === 'player' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[100%] md:max-w-[85%] p-5 rounded-3xl text-[15px] leading-relaxed min-w-0 overflow-hidden shadow-sm ${
                  chat.sender === 'player' 
                  ? 'bg-gradient-to-br from-amber-500 to-orange-400 text-white rounded-br-sm border border-amber-300' 
                  : 'bg-white text-slate-700 rounded-bl-sm border border-slate-100'
                }`}>
                  {chat.sender === 'npc' && chat.isNew ? (
                    <TypewriterText text={chat.text} scrollToBottom={scrollToBottom} />
                  ) : chat.sender === 'npc' ? (
                    <div className="overflow-hidden markdown-content">
                      <ReactMarkdown>{chat.text}</ReactMarkdown>
                    </div>
                  ) : (
                    <span className="font-semibold">{chat.text}</span>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white p-5 rounded-3xl rounded-bl-sm border border-teal-200 text-teal-600 text-sm font-bold flex items-center gap-3 shadow-sm">
                  <span className="animate-spin text-xl">🧪</span> Resna sedang meracik...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div>
            {mode === 'chat' ? (
              <form onSubmit={sendMessage} className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-2 pl-6 border border-white shadow-lg flex gap-3 items-center focus-within:ring-4 focus-within:ring-amber-200/50 transition-all">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tulis pesan untuk Resna..."
                  className="flex-1 bg-transparent py-4 focus:outline-none text-slate-700 font-semibold placeholder-slate-400"
                  disabled={isLoading}
                />
                <button type="submit" disabled={isLoading} className="bg-amber-500 hover:bg-amber-400 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-md active:scale-95">Kirim</button>
              </form>
            ) : (
              <form onSubmit={sendSynthesis} className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-3 border border-teal-200 shadow-lg flex flex-col md:flex-row gap-3 items-center">
                <div className="flex-1 flex gap-2 w-full">
                  {[0,1,2].map(i => (
                    <input
                      key={i} type="text" placeholder={`Bahan ${i+1}`}
                      value={ingredients[i]} onChange={(e) => {
                        const newIng = [...ingredients];
                        newIng[i] = e.target.value;
                        setIngredients(newIng);
                      }}
                      className="flex-1 w-1/3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 focus:outline-none focus:border-teal-400 focus:bg-white text-slate-700 font-semibold text-center text-sm"
                      disabled={isLoading}
                    />
                  ))}
                </div>
                <button type="submit" disabled={isLoading} className="w-full md:w-auto bg-teal-500 hover:bg-teal-400 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-md active:scale-95 whitespace-nowrap">🔥 Racik!</button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}