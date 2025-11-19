import React, { useState } from 'react';

export default function Chat({ messages, onSendMessage, onClose }) {
  const [text, setText] = useState('');

  return (
    <div className="fixed bottom-4 right-4 w-80 h-96 bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden border border-gray-200 z-50">
      <div className="bg-brand-pink text-white p-3 flex justify-between items-center">
        <span className="font-bold">SafeChat</span>
        <button onClick={onClose} className="hover:bg-pink-700 px-2 rounded">✕</button>
      </div>
      
      <div className="flex-1 p-3 overflow-y-auto bg-gray-50 space-y-2">
        {messages.map((m, i) => (
           <div key={i} className={`flex ${m.isMe ? 'justify-end' : 'justify-start'}`}>
               <span className={`px-3 py-1 rounded-lg text-sm max-w-[80%] ${m.isMe ? 'bg-brand-pink text-white' : 'bg-white border text-gray-800'}`}>
                   {m.text}
               </span>
           </div>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if(text) { onSendMessage(text); setText(''); } }} className="p-2 bg-white border-t flex gap-2">
          <input className="flex-1 border rounded-full px-3 py-1 text-sm outline-none focus:border-brand-pink" placeholder="Type..." value={text} onChange={e => setText(e.target.value)} />
          <button type="submit" className="text-brand-pink font-bold px-2">➤</button>
      </form>
    </div>
  );
}