import React, { useState, useEffect, useCallback, useRef } from 'react';
import { auth, db } from './components/firebaseConfig';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from "firebase/firestore";

// Components
import Login from './components/Login';
import Signup from './components/Signup';
import MapComponent from './components/MapComponent';
import BookingForm from './components/BookingForm';
import CommunityMatches from './components/CommunityMatches';
import DriverDashboard from './components/DriverDashboard';
import Chat from './components/Chat';

import { connectSocket, disconnectSocket, emitRiderLooking } from './services/socket';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8080';

function App() {
  // --- State Definitions ---
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoginView, setIsLoginView] = useState(true);

  // Booking State
  const [userLocation, setUserLocation] = useState(null);
  const [pickupLocation, setPickupLocation] = useState(null);
  const [destinationLocation, setDestinationLocation] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(null);
  const [bookingStatus, setBookingStatus] = useState('idle');
  const [bookingError, setBookingError] = useState('');
  const [rideId, setRideId] = useState(null);
  const [rideDetails, setRideDetails] = useState(null);
  const [communityMatches, setCommunityMatches] = useState([]);
  
  // Chat State
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);

  // Refs
  const rideUnsubscribeRef = useRef(null);
  const userUnsubscribeRef = useRef(null);

  // --- 1. Initial Location & Auth Setup ---
  useEffect(() => {
     navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setUserLocation(loc);
        // Only set default pickup for riders if not already set
        // We check pickupLocation in the setter to avoid dependency loop or stale closure issues if handled carefully
         setPickupLocation(prev => prev ? prev : { lat: loc.latitude, lng: loc.longitude });
      },
      (err) => console.error("Location error:", err),
      { enableHighAccuracy: true }
    );
  }, []); // Run once on mount. User type check handled in render or effect body if needed.

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setIsLoading(true);
      // Cleanup
      if (rideUnsubscribeRef.current) rideUnsubscribeRef.current();
      if (userUnsubscribeRef.current) userUnsubscribeRef.current();
      disconnectSocket();
      setUserData(null); setRideDetails(null); setRideId(null); setBookingStatus('idle');

      if (currentUser) {
        setUser(currentUser);
        try {
          const token = await currentUser.getIdToken();
          connectSocket(token);
          
          // Fetch Profile
          userUnsubscribeRef.current = onSnapshot(doc(db, "users", currentUser.uid), (docSnap) => {
             if (docSnap.exists()) setUserData(docSnap.data());
          });
        } catch (e) { console.error("Login setup error", e); }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- 2. Ride Status Listener ---
  useEffect(() => {
    if (rideId && userData?.userType === 'rider') {
        const rideDocRef = doc(db, "rides", rideId);
        rideUnsubscribeRef.current = onSnapshot(rideDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setRideDetails(data);
                
                // State Machine
                if (['accepted', 'arrived', 'started'].includes(data.status)) {
                    setBookingStatus('ride_in_progress');
                    setBookingError('');
                } else if (data.status === 'completed') {
                    setBookingStatus('ride_completed');
                    setBookingError('Ride Completed!');
                } else if (['rejected', 'failed_to_notify'].includes(data.status)) {
                     setBookingStatus('idle');
                     setBookingError('Driver unavailable. Please try again.');
                     setRideId(null);
                } else if (data.status.includes('cancelled')) {
                     setBookingStatus('ride_cancelled');
                     setBookingError('Ride Cancelled.');
                }
            }
        });
    }
    return () => { if (rideUnsubscribeRef.current) rideUnsubscribeRef.current(); };
  }, [rideId, userData]);

  // --- 3. Actions ---
  const handleLogout = () => signOut(auth);

  const handleFindRoutes = useCallback(async () => { // Wrapped in useCallback
      if (!pickupLocation || !destinationLocation) return alert("Set location");
      setBookingStatus('finding_routes'); setBookingError('');
      try {
          const token = await user.getIdToken();
          const res = await fetch(`${BACKEND_URL}/api/v1/rides/get-routes`, {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ origin: pickupLocation, destination: destinationLocation })
          });
          const data = await res.json();
          if(!res.ok) throw new Error(data.message);
          setRoutes(data);
          setBookingStatus('showing_routes');
          if(data.length > 0) setSelectedRouteIndex(0);
      } catch (e) { setBookingError(e.message); setBookingStatus('idle'); }
  }, [pickupLocation, destinationLocation, user]); // Dependencies added

  const handleRequestRide = useCallback(async () => { // Wrapped in useCallback
      if (selectedRouteIndex === null) return;
      setBookingStatus('requesting_ride');
      try {
          const token = await user.getIdToken();
          const res = await fetch(`${BACKEND_URL}/api/v1/rides/request`, {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ 
                  pickupLocation, destinationLocation, 
                  routePolyline: routes[selectedRouteIndex].polyline,
                  estimatedFare: routes[selectedRouteIndex].estimatedPrice
              })
          });
          const data = await res.json();
          if(!res.ok) {
              if(data.code === 'NO_DRIVERS_OR_RIDERS') {
                   setBookingError(data.message); setBookingStatus('idle');
                   emitRiderLooking(user.uid, pickupLocation, destinationLocation);
              } else if (data.code === 'COMMUNITY_MATCH_FOUND') {
                   setCommunityMatches(data.matches); setBookingStatus('community_match');
              } else { throw new Error(data.message); }
          } else {
              setRideId(data.rideId);
              setBookingError('Waiting for driver...');
          }
      } catch (e) { setBookingError(e.message); setBookingStatus('idle'); }
  }, [selectedRouteIndex, routes, pickupLocation, destinationLocation, user]); // Dependencies added

  // --- 4. Rendering ---
  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  if (!user) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-pink-50">
              <div className="w-full max-w-md p-6 bg-white rounded-xl shadow-lg">
                  <h1 className="text-2xl font-bold text-center text-brand-pink mb-6">{isLoginView ? 'Login' : 'Sign Up'}</h1>
                  {isLoginView ? <Login /> : <Signup />}
                  <button onClick={() => setIsLoginView(!isLoginView)} className="w-full mt-4 text-sm text-gray-500 hover:text-brand-pink">
                      {isLoginView ? 'Create an account' : 'Login instead'}
                  </button>
              </div>
          </div>
      );
  }

  return (
      <div className="min-h-screen bg-gray-100 relative">
          {/* Header */}
          <div className="bg-white shadow p-4 flex justify-between items-center z-10 relative">
              <h1 className="text-xl font-bold text-brand-pink">SafeJourney</h1>
              <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 hidden sm:inline">Hi, {userData?.name}</span>
                  <button onClick={handleLogout} className="text-sm text-red-500 font-semibold">Logout</button>
              </div>
          </div>

          {/* Content Area */}
          <div className="container mx-auto p-4 h-[calc(100vh-70px)] flex flex-col">
              {userData?.userType === 'driver' ? (
                  <DriverDashboard user={user} />
              ) : (
                  // Rider View
                  <>
                      {['idle', 'finding_routes', 'showing_routes', 'requesting_ride', 'community_match'].includes(bookingStatus) && (
                          <>
                              <MapComponent 
                                  userLocation={userLocation} 
                                  routes={routes} 
                                  selectedRouteIndex={selectedRouteIndex}
                                  onPickupSelect={setPickupLocation}
                                  onDestinationSelect={setDestinationLocation}
                                  onRouteSelect={setSelectedRouteIndex}
                              />
                              {bookingStatus === 'community_match' ? (
                                  <CommunityMatches matches={communityMatches} onCancelSearch={() => setBookingStatus('idle')} />
                              ) : (
                                  <BookingForm 
                                      onFindRoutes={handleFindRoutes} 
                                      onRequestRide={handleRequestRide} 
                                      routes={routes} 
                                      selectedRouteIndex={selectedRouteIndex}
                                      onRouteSelect={setSelectedRouteIndex}
                                      bookingStatus={bookingStatus}
                                  />
                              )}
                          </>
                      )}

                      {['ride_in_progress', 'ride_completed', 'ride_cancelled'].includes(bookingStatus) && (
                           <div className="bg-white p-6 rounded-lg shadow-lg mt-4 text-center">
                               <h2 className="text-2xl font-bold mb-2">
                                   {bookingStatus === 'ride_in_progress' ? 'Ride In Progress' : 
                                    bookingStatus === 'ride_completed' ? 'Arrived!' : 'Cancelled'}
                               </h2>
                               <p className="text-gray-600 mb-4">{bookingError || 'Your ride is active.'}</p>
                               {rideDetails?.driverDetails && (
                                   <div className="bg-gray-50 p-4 rounded mb-4 text-left">
                                       <p><strong>Driver:</strong> {rideDetails.driverDetails.name}</p>
                                       <p><strong>Car:</strong> {rideDetails.driverDetails.car}</p>
                                   </div>
                               )}
                               <div className="grid grid-cols-2 gap-4">
                                  <button className="bg-red-600 text-white py-3 rounded font-bold shadow-lg animate-pulse">SOS</button>
                                  <button onClick={() => setShowChat(!showChat)} className="bg-blue-500 text-white py-3 rounded font-bold shadow">Chat</button>
                               </div>
                           </div>
                      )}
                      
                      {/* Error Toast */}
                      {bookingError && bookingStatus !== 'ride_in_progress' && (
                          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-4">
                              {bookingError}
                          </div>
                      )}
                  </>
              )}
          </div>

          {/* Chat Overlay */}
          {showChat && (
              <Chat 
                  messages={chatMessages} 
                  onSendMessage={(text) => setChatMessages([...chatMessages, {text, isMe: true}])} 
                  onClose={() => setShowChat(false)} 
              />
          )}
      </div>
  );
}

export default App;