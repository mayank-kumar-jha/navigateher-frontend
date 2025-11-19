import React from 'react';

export default function CommunityMatches({ matches, onCancelSearch }) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-lg mt-4 text-center">
      <div className="mb-4 text-brand-pink text-5xl">🤝</div>
      <h2 className="text-xl font-bold text-gray-800 mb-2">Community Matches Found</h2>
      <p className="text-gray-600 text-sm mb-6">
        No drivers are available, but we found verified female riders nearby going your way.
      </p>

      <div className="space-y-3 mb-6">
        {matches.map((match, idx) => (
            <div key={idx} className="bg-purple-50 border border-purple-100 p-3 rounded-lg flex justify-between items-center">
                <div className="text-left">
                    <p className="font-bold text-purple-900">Verified Rider</p>
                    <p className="text-xs text-purple-600">{match.distance.toFixed(2)} km away</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => alert("Video Call Request Sent")} className="bg-white border border-purple-200 text-xl p-2 rounded-full hover:bg-purple-100">📹</button>
                    <button onClick={() => alert("Journey Linked")} className="bg-brand-pink text-white text-sm px-3 py-2 rounded-lg hover:bg-pink-700">Link & Split Bill</button>
                </div>
            </div>
        ))}
      </div>

      <button onClick={onCancelSearch} className="text-gray-400 hover:text-gray-600 text-sm">
        Cancel Search
      </button>
    </div>
  );
}