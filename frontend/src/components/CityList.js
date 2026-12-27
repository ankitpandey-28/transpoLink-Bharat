import React from 'react';
import { CITIES } from '../utils/cities';

/** Suggestions for every input on the page that has list="cities". Other places can still be typed. */
const CityList = () => (
  <datalist id="cities">
    {CITIES.map((city) => <option key={city} value={city} />)}
  </datalist>
);

export default CityList;
