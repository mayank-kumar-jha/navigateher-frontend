import React, { useState, useEffect } from 'react';
import { getSocket, emitDriverOnline, emitDriverOffline, emitUpdateLocation } from '../services/socket';
import { auth } from './firebaseConfig';

export default function DriverDashboard() {
  const [isOnline, setIsOnline] = useState(false);
  const [request, setRequest] = useState(null); // Store incoming request

  useEffect(() => {
    if(isOnline) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
           const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
           if(auth.currentUser) emitUpdateLocation(auth.currentUser.uid, loc);
        },
        console.error,
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [isOnline]);

  useEffect(() => {
      const socket = getSocket();
      if(!socket) return;
      
      const handleRequest = (data) => {
          console.log("New Request:", data);
          setRequest(data);
      };
      const handleConfirm = () => {
          setRequest(prev => ({...prev, status: 'accepted'}));
      }

      socket.on('new_ride_request', handleRequest);
      socket.on('ride_confirmed_for_driver', handleConfirm);
      return () => {
          socket.off('new_ride_request', handleRequest);
          socket.off('ride_confirmed_for_driver', handleConfirm);
      }
  }, []);

  const toggleOnline = () => {
      if(!isOnline) {
          navigator.geolocation.getCurrentPosition(pos => {
              emitDriverOnline(auth.currentUser.uid, { lat: pos.coords.latitude, lng: pos.coords.longitude });
              setIsOnline(true);
          });
      } else {
          emitDriverOffline();
          setIsOnline(false);
      }
  }

  const acceptRide = () => {
      const socket = getSocket();
      socket.emit('driver_accepted', { rideId: request.rideId });
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl shadow-lg p-6 text-center">
        <h2 className="text-2xl font-bold mb-4">Driver Dashboard</h2>
        <div className={`inline-block px-4 py-1 rounded-full text-sm font-bold mb-6 ${isOnline ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
            {isOnline ? 'ONLINE • Searching' : 'OFFLINE'}
        </div>
        
        <button 
            onClick={toggleOnline}
            className={`w-full py-4 rounded-xl font-bold text-xl text-white transition ${isOnline ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
        >
            {isOnline ? 'STOP WORKING' : 'GO ONLINE'}
        </button>

        {request && (
            <div className="mt-8 border-t pt-6 text-left animate-pulse">
                <h3 className="text-lg font-bold text-brand-pink mb-2">New Ride Request!</h3>
                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                    <p><strong>Fare:</strong> ₹{request.estimatedFare || '150'}</p>
                    <p className="text-sm text-gray-500">Pickup is 2.5km away</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={acceptRide} className="flex-1 bg-green-600 text-white py-3 rounded-lg font-bold">ACCEPT</button>
                    <button onClick={() => setRequest(null)} className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-bold">IGNORE</button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
}