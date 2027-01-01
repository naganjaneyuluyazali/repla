import { useEffect, useRef, useState } from 'react';

let mapsLoader;
function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  if (mapsLoader) return mapsLoader;
  mapsLoader = new Promise((resolve, reject) => {
    const callbackName = '__replaGoogleMapsReady';
    window[callbackName] = () => resolve(window.google.maps);
    const script = document.createElement('script');
    script.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(apiKey) + '&v=weekly&loading=async&libraries=places&callback=' + callbackName;
    script.async = true;
    script.onerror = () => { mapsLoader = null; reject(new Error('Google Maps could not load. Check the API key, enabled APIs, website restrictions and billing.')); };
    document.head.appendChild(script);
  });
  return mapsLoader;
}

const placeTypes = {
  'Groceries': ['supermarket', 'grocery_store', 'convenience_store', 'bakery', 'butcher_shop', 'food_store', 'farmers_market', 'asian_grocery_store'],
  'Shops & retail': ['department_store', 'shopping_mall', 'clothing_store', 'shoe_store', 'electronics_store', 'home_goods_store', 'hardware_store', 'book_store', 'gift_shop'],
  'Cafes & restaurants': ['cafe', 'restaurant', 'bakery', 'coffee_shop', 'meal_takeaway'],
  'Transport': ['transit_station', 'bus_station', 'train_station', 'subway_station', 'taxi_stand'],
  'Health': ['pharmacy', 'hospital', 'doctor', 'dentist', 'medical_lab'],
  'Family activities': ['park', 'museum', 'amusement_park', 'aquarium', 'zoo'],
  'Home & services': ['hardware_store', 'laundry', 'plumber', 'electrician', 'home_goods_store'],
};

export default function PlacesExplorer({ apiKey, locationText, categories = [], storeCategory = null, selectedStores = [], onToggleStore = () => {} }) {
  const mapElement = useRef(null);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [showAllPlaces, setShowAllPlaces] = useState(false);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    let cancelled = false;
    async function searchPlaces() {
      setError('');
      setPlaces([]);
      setShowAllPlaces(false);
      setMapReady(false);
      if (!apiKey) {
        setError('Add a restricted Google Maps browser key in GitHub Actions secrets to enable live place discovery.');
        return;
      }
      if (!locationText?.trim()) {
        setError('Enter a town or city to find places here.');
        return;
      }
      if (!categories.length) {
        setError('Choose at least one subscription category to discover matching places.');
        return;
      }
      setLoading(true);
      try {
        const maps = await loadGoogleMaps(apiKey);
        const [{ Map }, { Geocoder }] = await Promise.all([
          maps.importLibrary('maps'),
          maps.importLibrary('geocoding'),
        ]);
        const { Place, SearchNearbyRankPreference } = await maps.importLibrary('places');
        let center = null;
        let geocoderError = null;
        try {
          const geocoder = new Geocoder();
          const geocoded = await geocoder.geocode({ address: locationText.trim() });
          center = geocoded.results?.[0]?.geometry?.location || null;
        } catch (e) {
          geocoderError = e;
        }
        if (cancelled) return;
        if (!center) {
          try {
            const addressMatch = await Place.searchByText({
              textQuery: locationText.trim(),
              fields: ['location', 'formattedAddress', 'displayName'],
              maxResultCount: 1,
            });
            center = addressMatch.places?.[0]?.location || null;
          } catch (placesError) {
            if (geocoderError) {
              throw new Error('Both address lookup methods failed. Geocoding: ' + (geocoderError.message || 'REQUEST_DENIED') + ' Places search: ' + (placesError.message || 'no details') + '. In Google Cloud, confirm this key allows Maps JavaScript API, Geocoding API, and Places API (New), uses Websites/HTTP referrer restrictions for the deployed GitHub Pages domain, and has billing enabled.');
            }
            throw placesError;
          }
        }
        if (!center) {
          throw new Error('Could not locate this postcode or town. Try including the town and postcode, and confirm Places API (New) is enabled for this key.');
        }
        const map = new Map(mapElement.current, {
          center,
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          mapId: 'DEMO_MAP_ID',
        });
        mapRef.current = map;
        setMapReady(true);
        const includedTypes = [...new Set(categories.flatMap(category => placeTypes[category] || []))];
        const request = {
          fields: ['displayName', 'formattedAddress', 'location', 'businessStatus', 'primaryType', 'rating', 'userRatingCount', 'googleMapsURI'],
          locationRestriction: { center, radius: 5000 },
          maxResultCount: 20,
          rankPreference: SearchNearbyRankPreference.POPULARITY,
        };
        if (includedTypes.length) request.includedTypes = includedTypes;
        const response = await Place.searchNearby(request);
        if (cancelled) return;
        const found = response.places || [];
        setPlaces(found);
        markersRef.current.forEach(marker => marker.setMap(null));
        markersRef.current = found.filter(place => place.location).map(place => new maps.Marker({
          map,
          position: place.location,
          title: place.displayName || 'Place',
        }));
        if (found.length) {
          const bounds = new maps.LatLngBounds();
          found.forEach(place => { if (place.location) bounds.extend(place.location); });
          if (!bounds.isEmpty()) map.fitBounds(bounds);
        }
      } catch (e) {
        if (!cancelled) setError(e.message || 'Could not search nearby places.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    searchPlaces();
    return () => { cancelled = true; };
  }, [apiKey, locationText, categories.join('|')]);

  // Compare stable place IDs when available, with a normalized name/address fallback
  // for older saved subscriptions that may not have the same ID format.
  const placeKey = place => {
    const id = String(place?.id || '').trim().toLowerCase();
    if (id) return 'id:' + id;
    return 'name:' + [place?.name || place?.displayName, place?.address || place?.formattedAddress]
      .map(value => String(value || '').trim().toLowerCase().replace(/\\s+/g, ' '))
      .join('|');
  };
  const sortByName = (a, b) =>
    String(a?.name || a?.displayName || '').localeCompare(
      String(b?.name || b?.displayName || ''), undefined, { sensitivity: 'base' }
    ) || String(a?.address || a?.formattedAddress || '').localeCompare(
      String(b?.address || b?.formattedAddress || ''), undefined, { sensitivity: 'base' }
    );
  const followedPlaces = [...selectedStores].sort(sortByName);
  const followedKeys = new Set(followedPlaces.map(placeKey));
  const followedNamesAndAddresses = new Set(followedPlaces.map(place =>
    [place?.name || place?.displayName, place?.address || place?.formattedAddress]
      .map(value => String(value || '').trim().toLowerCase().replace(/\\s+/g, ' '))
      .join('|')
  ));
  const discoveredPlaces = [...places]
    .filter(place => {
      const identity = [place?.displayName, place?.formattedAddress]
        .map(value => String(value || '').trim().toLowerCase().replace(/\\s+/g, ' '))
        .join('|');
      return !followedKeys.has(placeKey(place)) && !followedNamesAndAddresses.has(identity);
    })
    .sort(sortByName);

  const openMaps = place => {
    const url = place.googleMapsURI || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([place.displayName, place.formattedAddress].filter(Boolean).join(' '));
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return <section className="dashboard-panel places-explorer">
    <div className="panel-heading">
      <div><h2>Nearby places</h2><p>Real places matching your subscribed categories, powered by Google Maps.</p>{storeCategory && <p className="store-follow-note">Follow up to 5 {storeCategory.toLowerCase()} stores in this area. {selectedStores.length}/5 selected.</p>}</div>
      {loading && <span className="places-loading">Searching…</span>}
    </div>
    {!apiKey ? <div className="places-setup-note"><b>Google Maps setup needed</b><p>{error}</p><ol><li>Create a Google Maps browser key.</li><li>Restrict it to Repla's GitHub Pages domain and the Maps JavaScript API and Places API (New).</li><li>Add it to GitHub Actions secrets as <code>VITE_GOOGLE_MAPS_API_KEY</code>, then redeploy.</li></ol><a href="https://developers.google.com/maps/documentation/javascript/get-api-key" target="_blank" rel="noreferrer">Official Google setup guide ↗</a></div>
      : <>
        <div className="places-map" ref={mapElement} aria-label="Map of nearby places" />
        {error && <p className="places-message" role="status">{error}</p>}
        {!error && !loading && places.length === 0 && <p className="places-message">No matching places found yet. Try a nearby town or select another subscribed category.</p>}
        {(selectedStores.length > 0 || places.length > 0) && <div className="places-results">{selectedStores.length > 0 && <><div className="places-results-title">Your followed places <span>{selectedStores.length}/5 saved in this category</span></div>{followedPlaces.map((store, index) => <article className="place-result followed-place-result" key={store.id}><div className="place-result-marker">{index + 1}</div><div className="place-result-copy"><h3>{store.name}</h3><p>{store.address || 'Address unavailable'}</p><div className="place-result-meta"><span>Following ✓</span></div></div><button className="place-follow followed" onClick={() => onToggleStore(store)} type="button">Following ✓</button><button className="place-open" onClick={() => window.open(store.url || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([store.name, store.address].filter(Boolean).join(' ')), '_blank', 'noopener,noreferrer')} type="button">Map ↗</button></article>)}</>}{discoveredPlaces.length > 0 && <><div className="places-results-title">More nearby places <span>{discoveredPlaces.length} available · alphabetical</span></div>{(showAllPlaces ? discoveredPlaces : discoveredPlaces.slice(0, 5)).map((place, index) => <article className="place-result" key={place.id || (place.displayName || 'place') + index}><div className="place-result-marker">{index + 1}</div><div className="place-result-copy"><h3>{place.displayName || 'Local place'}</h3><p>{place.formattedAddress || 'Address unavailable'}</p><div className="place-result-meta">{place.rating ? <span>★ {place.rating}{place.userRatingCount ? ' (' + place.userRatingCount + ')' : ''}</span> : null}<span>{(place.primaryType || '').replaceAll('_', ' ')}</span>{place.businessStatus === 'OPERATIONAL' ? <span>Operational</span> : null}</div></div>{storeCategory && <button className="place-follow" onClick={() => onToggleStore({id:place.id,name:place.displayName||"Local store",address:place.formattedAddress||"",url:place.googleMapsURI||""})} type="button">＋ Follow</button>}<button className="place-open" onClick={() => openMaps(place)} type="button">Map ↗</button></article>)}{discoveredPlaces.length > 5 && <button type="button" className="react-secondary places-view-more" onClick={() => setShowAllPlaces(value => !value)}>{showAllPlaces ? 'Show less ↑' : 'View more (' + (discoveredPlaces.length - 5) + ') ↓'}</button>}</>}{places.length === 0 && selectedStores.length === 0 && !loading && <p className="places-message">No matching places found yet. Try a nearby town or select another subscribed category.</p>}</div>}
        <div className="places-attribution">Place information provided by Google Maps. Details and ratings may change.</div>
      </>}
  </section>;
}
