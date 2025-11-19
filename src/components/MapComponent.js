import React, { useState, useRef, useEffect } from 'react';
import Map, { Marker, Source, Layer, NavigationControl, GeolocateControl } from 'react-map-gl';
import GeocoderControl from './GeocoderControl';
import polyline from '@mapbox/polyline';

// Ensure mapbox CSS is imported
import 'mapbox-gl/dist/mapbox-gl.css';

const MAPBOX_TOKEN = process.env.REACT_APP_MAPBOX_TOKEN;

export default function MapComponent({ userLocation, onPickupSelect, onDestinationSelect, routes, selectedRouteIndex, onRouteSelect }) {
    const mapRef = useRef();
    const [viewState, setViewState] = useState({
        latitude: 28.6139, longitude: 77.2090, zoom: 12
    });
    const [markers, setMarkers] = useState({ pickup: null, dest: null });

    useEffect(() => {
        if (userLocation) {
            setViewState(v => ({ ...v, latitude: userLocation.latitude, longitude: userLocation.longitude, zoom: 14 }));
            // Only set pickup marker if not already set
             if (!markers.pickup) {
                setMarkers(m => ({ ...m, pickup: { lat: userLocation.latitude, lng: userLocation.longitude } }));
             }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userLocation]);

    const handleGeocode = (type) => (e) => {
        const [lng, lat] = e.result.center;
        setMarkers(prev => ({ ...prev, [type]: { lat, lng } }));
        if (type === 'pickup') onPickupSelect({ lat, lng });
        else onDestinationSelect({ lat, lng });
        
        if (mapRef.current) {
            mapRef.current.flyTo({ center: [lng, lat], zoom: 13 });
        }
    };

    // Route Layer
    const routeGeoJSON = routes[selectedRouteIndex] ? {
        type: 'Feature',
        geometry: polyline.toGeoJSON(routes[selectedRouteIndex].polyline)
    } : null;

    return (
        <div className="h-[50vh] w-full rounded-xl overflow-hidden shadow-lg relative">
            <Map
                ref={mapRef}
                {...viewState}
                onMove={evt => setViewState(evt.viewState)}
                mapStyle="mapbox://styles/mapbox/streets-v11"
                mapboxAccessToken={MAPBOX_TOKEN}
            >
                <NavigationControl position="bottom-right" />
                <GeolocateControl position="bottom-right" />

                {/* Search Boxes */}
                <GeocoderControl 
                    mapboxAccessToken={MAPBOX_TOKEN} 
                    position="top-left" 
                    placeholder="Pickup Location" 
                    onResult={handleGeocode('pickup')} 
                    containerStyle={{margin: '10px', width: '300px'}} 
                />
                <GeocoderControl 
                    mapboxAccessToken={MAPBOX_TOKEN} 
                    position="top-left" 
                    placeholder="Drop-off Location" 
                    onResult={handleGeocode('dest')} 
                    containerStyle={{margin: '60px 10px 10px', width: '300px'}} 
                />

                {/* Markers */}
                {markers.pickup && <Marker longitude={markers.pickup.lng} latitude={markers.pickup.lat} color="#331D2C" />}
                {markers.dest && <Marker longitude={markers.dest.lng} latitude={markers.dest.lat} color="#E73B7A" />}

                {/* Route Line */}
                {routeGeoJSON && (
                    <Source id="route" type="geojson" data={routeGeoJSON}>
                        <Layer id="route-layer" type="line" paint={{ 'line-color': '#E73B7A', 'line-width': 5, 'line-opacity': 0.8 }} />
                    </Source>
                )}
            </Map>
        </div>
    );
}