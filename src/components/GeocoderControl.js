import { useEffect } from 'react';
import { useControl } from 'react-map-gl';
import MapboxGeocoder from '@mapbox/mapbox-gl-geocoder';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';

export default function GeocoderControl({
  mapboxAccessToken,
  position,
  containerStyle,
  onLoading = () => {},
  onResults = () => {},
  onResult = () => {},
  onError = () => {},
  ...geocoderProps // Captures other props like placeholder
}) {
  
  const geocoder = useControl(
    () => {
      const ctrl = new MapboxGeocoder({
        ...geocoderProps,
        accessToken: mapboxAccessToken,
        marker: false // We handle markers in MapComponent
      });

      // Attach listeners using the destructured functions (safe defaults)
      ctrl.on('loading', onLoading);
      ctrl.on('results', onResults);
      ctrl.on('result', onResult);
      ctrl.on('error', onError);
      return ctrl;
    },
    {
      position: position,
    }
  );

  // Apply styles after mount
  useEffect(() => {
    if (geocoder && typeof geocoder.getContainer === 'function' && containerStyle) {
       const container = geocoder.getContainer();
       Object.keys(containerStyle).forEach(key => {
           container.style[key] = containerStyle[key];
       });
    }
  }, [geocoder, containerStyle]);

  return null;
}