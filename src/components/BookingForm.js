import React from 'react';

export default function BookingForm({ onFindRoutes, onRequestRide, routes, selectedRouteIndex, onRouteSelect, bookingStatus }) {
  const isLoading = bookingStatus === 'finding_routes' || bookingStatus === 'requesting_ride';

  return (
    <div className="bg-white p-4 rounded-xl shadow-lg mt-4">
      <h3 className="font-bold text-gray-700 mb-3">Plan Your Journey</h3>
      
      {routes.length === 0 ? (
        <button 
          onClick={onFindRoutes} 
          disabled={isLoading}
          className="w-full bg-brand-dark text-white py-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400"
        >
          {isLoading ? 'Calculating Safest Routes...' : 'Find Safest Routes'}
        </button>
      ) : (
        <div className="space-y-3">
          {routes.map((route, idx) => (
            <div 
              key={idx}
              onClick={() => onRouteSelect(idx)}
              className={`p-3 border rounded-lg cursor-pointer transition ${selectedRouteIndex === idx ? 'border-brand-pink bg-pink-50 ring-1 ring-brand-pink' : 'hover:bg-gray-50'}`}
            >
              <div className="flex justify-between">
                <span className="font-bold text-gray-800">{route.summary}</span>
                <span className="font-bold text-brand-pink">₹{route.estimatedPrice}</span>
              </div>
              <div className="flex gap-3 text-xs mt-1 text-gray-600">
                <span>⏱ {route.durationText}</span>
                <span className="text-green-600 font-semibold">🛡 Safety: {route.safetyScore}%</span>
                <span className="text-blue-600 font-semibold">👥 Crowd: {route.crowdScore}%</span>
              </div>
              {route.isRecommended && <div className="text-[10px] uppercase font-bold text-green-600 mt-1">Recommended</div>}
            </div>
          ))}
          
          <button 
            onClick={onRequestRide}
            disabled={isLoading}
            className="w-full bg-brand-pink text-white py-3 rounded-lg hover:bg-pink-700 mt-2 disabled:bg-gray-400"
          >
            {isLoading ? 'Requesting...' : 'Request Safe Ride'}
          </button>
        </div>
      )}
    </div>
  );
}