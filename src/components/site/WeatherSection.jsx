'use client';

import { useEffect, useRef, useState } from 'react';
import { Link } from './site-shared';
import landMapData from '../../data/gaza-land-map.json';
import landRegionsData from '../../data/gaza-land-regions.json';

const REFRESH_MS = 15 * 60 * 1000;
const GAZA_LAT = 31.5017;
const GAZA_LON = 34.4668;
const ENDPOINT =
  'https://api.open-meteo.com/v1/forecast?latitude=' + GAZA_LAT +
  '&longitude=' + GAZA_LON +
  '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,precipitation' +
  '&timezone=Asia%2FGaza';

const LAND_REGIONS = landRegionsData.map((region, index) => ({
  ...region,
  nameEn: ['North Gaza', 'Gaza', 'Deir al-Balah', 'Khan Younis', 'Rafah'][index],
  soilEn: [
    'Sandy near the coast, clayey in the northeast',
    'Coastal sand and loess on the eastern slopes',
    'Coastal sand and loess around Wadi Gaza',
    'Transition from coastal sand to eastern loess',
    'Sandy, with a transition zone to the east',
  ][index],
}));

const landParams = new URLSearchParams({
  latitude: LAND_REGIONS.map((region) => region.lat).join(','),
  longitude: LAND_REGIONS.map((region) => region.lon).join(','),
  current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
  hourly: [
    'soil_moisture_1_to_3cm',
    'soil_temperature_0cm',
    'soil_moisture_3_to_9cm',
    'soil_temperature_6cm',
    'soil_moisture_9_to_27cm',
    'soil_temperature_18cm',
    'soil_moisture_27_to_81cm',
    'soil_temperature_54cm',
  ].join(','),
  daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration',
  timezone: 'Asia/Gaza',
  forecast_days: '5',
});
const LAND_ENDPOINT = 'https://api.open-meteo.com/v1/forecast?' + landParams.toString();

const WEATHER = {
  0: { ar: 'صافٍ', en: 'Clear' },
  1: { ar: 'صحو غالبًا', en: 'Mainly clear' },
  2: { ar: 'غائم جزئيًا', en: 'Partly cloudy' },
  3: { ar: 'غائم', en: 'Overcast' },
  45: { ar: 'ضباب', en: 'Fog' },
  48: { ar: 'ضباب متجمد', en: 'Freezing fog' },
  51: { ar: 'رذاذ خفيف', en: 'Light drizzle' },
  53: { ar: 'رذاذ متوسط', en: 'Moderate drizzle' },
  55: { ar: 'رذاذ كثيف', en: 'Dense drizzle' },
  61: { ar: 'مطر خفيف', en: 'Slight rain' },
  63: { ar: 'مطر متوسط', en: 'Moderate rain' },
  65: { ar: 'مطر غزير', en: 'Heavy rain' },
  71: { ar: 'ثلج خفيف', en: 'Slight snow' },
  73: { ar: 'ثلج متوسط', en: 'Moderate snow' },
  75: { ar: 'ثلج كثيف', en: 'Heavy snow' },
  80: { ar: 'زخات مطر خفيفة', en: 'Slight rain showers' },
  81: { ar: 'زخات مطر متوسطة', en: 'Moderate rain showers' },
  82: { ar: 'زخات مطر غزيرة', en: 'Violent rain showers' },
  95: { ar: 'عاصفة رعدية', en: 'Thunderstorm' },
  96: { ar: 'عاصفة رعدية مع بَرَد', en: 'Thunderstorm with hail' },
  99: { ar: 'عاصفة رعدية شديدة', en: 'Severe thunderstorm' },
};

const SOIL_LAYERS = [
  ['1 – 3 سم', 'soil_moisture_1_to_3cm', 'soil_temperature_0cm'],
  ['3 – 9 سم', 'soil_moisture_3_to_9cm', 'soil_temperature_6cm'],
  ['9 – 27 سم', 'soil_moisture_9_to_27cm', 'soil_temperature_18cm'],
  ['27 – 81 سم', 'soil_moisture_27_to_81cm', 'soil_temperature_54cm'],
];

const FARM_BY_REGION = [
  [88, 6, 6, 0],
  [56, 36, 6, 2],
  [38, 48, 4, 10],
  [60, 23, 14, 3],
  [77, 3, 20, 0],
];
const FARM_TOTAL = [63.2, 24.2, 9.6, 3];
const FARM_CATEGORIES = [
  { key: 0, percent: '63.2%', name: 'متضررة ويتعذر الوصول إليها', nameEn: 'Damaged, inaccessible', hectares: '10,961 هكتارًا', hectaresEn: '10,961 ha' },
  { key: 1, percent: '24.2%', name: 'متضررة ومتاحة', nameEn: 'Damaged, accessible', hectares: '3,643 هكتارًا', hectaresEn: '3,643 ha' },
  { key: 2, percent: '9.6%', name: 'سليمة ويتعذر الوصول إليها', nameEn: 'Undamaged, inaccessible', hectares: '', hectaresEn: '' },
  { key: 3, percent: '3%', name: 'سليمة ومتاحة', nameEn: 'Undamaged, accessible', hectares: '448 هكتارًا', hectaresEn: '448 ha' },
];
const FARM_ROWS = [
  { name: 'القطاع كله', nameEn: 'All Gaza', values: FARM_TOTAL },
  ...LAND_REGIONS.map((region, index) => ({
    name: region.name,
    nameEn: region.nameEn,
    values: FARM_BY_REGION[index],
  })),
];
const MAP_LABEL_POSITIONS = [
  [336, 46],
  [262, 140],
  [160, 260],
  [70, 352],
  [-4, 430],
];

function WeatherIcon({ code = 2, size = 24 }) {
  if (code === 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    );
  }
  if (code <= 3) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
      </svg>
    );
  }
  if (code >= 51 && code <= 82) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 9 18h11a4 4 0 0 0-.5-1.8z" />
        <path d="M8 20v2M12 20v2M16 20v2" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 9 18h11a4 4 0 0 0-.5-1.8z" />
      <path d="M8 16h.01M12 16h.01M16 16h.01" />
    </svg>
  );
}

function WeatherDescription({ code, language }) {
  const description = WEATHER[code] || { ar: '—', en: '—' };
  return language === 'en' ? description.en : description.ar;
}

function HeaderWeatherSummary({ language, status, data }) {
  const current = data && data.current;
  const isEn = language === 'en';
  const description = WEATHER[current && current.weather_code] || { ar: '—', en: '—' };
  return (
    <div className="header-weather-summary" role="group" aria-label={isEn ? 'Current weather in Gaza' : 'الطقس الحالي في غزة'} aria-busy={status === 'loading'}>
      <span className="header-weather-icon" aria-hidden="true"><WeatherIcon code={current ? current.weather_code : 2} size={16} /></span>
      <strong className="header-weather-temp" dir="ltr">{current ? Math.round(current.temperature_2m) + '°' : '—°'}</strong>
      <span className="header-weather-description">
        {current ? (isEn ? description.en : description.ar) : status === 'loading' ? (isEn ? 'Loading weather' : 'جارٍ تحميل الطقس') : (isEn ? 'Unavailable' : 'غير متاح')}
      </span>
    </div>
  );
}

function HeroWeatherSummary({ language, status, data, error, onRetry }) {
  const isEn = language === 'en';
  const reading = Array.isArray(data) ? data[1] || data[0] : data;
  const current = reading && reading.current;
  const hourly = (reading && reading.hourly) || {};
  const hourlyTimes = Array.isArray(hourly.time) ? hourly.time : [];
  const hourIndex = current && current.time
    ? Math.max(0, hourlyTimes.findIndex((time) => time.slice(0, 13) === current.time.slice(0, 13)))
    : 0;
  const soilMoisture = hourly.soil_moisture_1_to_3cm && hourly.soil_moisture_1_to_3cm[hourIndex];
  const soilTemperature = hourly.soil_temperature_0cm && hourly.soil_temperature_0cm[hourIndex];
  const weatherDescription = current
    ? WEATHER[current.weather_code] || { ar: '—', en: '—' }
    : { ar: 'جارٍ التحميل', en: 'Loading' };
  const temperature = current ? Math.round(current.temperature_2m) + '°' : '—';
  const humidity = current ? current.relative_humidity_2m + '%' : '—';
  const wind = current ? Math.round(current.wind_speed_10m) + (isEn ? ' km/h' : ' كم/س') : '—';
  const soilMoistureText = Number.isFinite(soilMoisture) ? Math.round(soilMoisture * 100) + '%' : '—';
  const soilTemperatureText = Number.isFinite(soilTemperature) ? Math.round(soilTemperature) + '°' : '—';
  const summary = status === 'error'
    ? (isEn ? 'Weather and soil conditions are currently unavailable.' : 'حالة الطقس والتربة غير متاحة حالياً.')
    : (isEn
      ? `Gaza weather: ${temperature}, ${weatherDescription.en}; humidity ${humidity}; wind ${wind}. Soil moisture ${soilMoistureText}, soil temperature ${soilTemperatureText}.`
      : `طقس غزة: ${temperature}، ${weatherDescription.ar}؛ رطوبة الهواء ${humidity}؛ الرياح ${wind}. رطوبة التربة ${soilMoistureText}، وحرارتها ${soilTemperatureText}.`);

  const renderTickerGroup = (key, hidden = false) => (
    <div className="hero-weather-ticker-group" key={key} aria-hidden={hidden || undefined}>
      <span className="hero-weather-ticker-entry hero-weather-ticker-entry--conditions">
        <span className="hero-weather-ticker-label">{isEn ? 'Gaza' : 'غزة'}</span>
        <WeatherIcon code={current ? current.weather_code : 2} size={21} />
        <strong dir="ltr">{temperature}</strong>
        <span>{current ? (isEn ? weatherDescription.en : weatherDescription.ar) : (isEn ? 'Loading' : 'جارٍ التحميل')}</span>
      </span>
      <span className="hero-weather-ticker-entry">
        <span className="hero-weather-ticker-label">{isEn ? 'Humidity' : 'رطوبة الهواء'}</span>
        <strong dir="ltr">{humidity}</strong>
        <span className="hero-weather-ticker-separator" aria-hidden="true">•</span>
        <span className="hero-weather-ticker-label">{isEn ? 'Wind' : 'الرياح'}</span>
        <strong dir="ltr">{wind}</strong>
      </span>
      <span className="hero-weather-ticker-entry">
        <span className="hero-weather-ticker-label">{isEn ? 'Soil moisture' : 'رطوبة التربة'}</span>
        <strong dir="ltr">{soilMoistureText}</strong>
      </span>
    </div>
  );

  return (
    <div
      className="hero-weather-ticker"
      role="group"
      aria-label={isEn ? 'Gaza weather and soil conditions' : 'حالة الطقس والتربة في غزة'}
      aria-busy={status === 'loading'}
      dir={isEn ? 'ltr' : 'rtl'}
    >
      <span className="hero-weather-ticker-badge" aria-hidden="true">
        <span className="hero-weather-ticker-dot" />
        <span className="hero-weather-ticker-badge-label">
          {isEn ? 'Weather & soil' : 'الطقس والتربة'}
        </span>
      </span>
      <div className="hero-weather-ticker-window" aria-hidden="true">
        <div className="hero-weather-ticker-track">
          {renderTickerGroup('primary')}
          {renderTickerGroup('duplicate', true)}
        </div>
      </div>
      <span className="sr-only" role="status">{status === 'stale' && error ? `${summary} ${error}` : summary}</span>
      {status === 'error' && (
        <button className="hero-weather-ticker-retry" onClick={onRetry} type="button">
          {isEn ? 'Retry' : 'إعادة المحاولة'}
        </button>
      )}
    </div>
  );
}

function LandHeading({ language, showLink }) {
  const isEn = language === 'en';
  return (
    <div className="weather-land-heading">
      <div>
        <h2>{isEn ? 'Land conditions today' : 'حال الأرض اليوم'}</h2>
        <p>{isEn ? 'Choose a governorate to see its weather, soil, and agricultural land.' : 'اختر محافظة لترى طقسها وتربتها وحال أراضيها الزراعية.'}</p>
      </div>
      {showLink && (
        <Link className="weather-land-full-link" href={'/' + language + '/weather/'}>
          {isEn ? 'Full report' : 'التفاصيل الكاملة'} <span aria-hidden="true">{isEn ? '→' : '←'}</span>
        </Link>
      )}
    </div>
  );
}

function dotPath(points, radius) {
  if (!points) return '';
  return points.split(/\s+/).map((point) => {
    const values = point.split(',');
    const x = Number(values[0]);
    const y = Number(values[1]);
    return 'M' + (x - radius).toFixed(1) + ' ' + y + 'a' + radius + ' ' + radius + ' 0 1 0 ' + (2 * radius) + ' 0a' + radius + ' ' + radius + ' 0 1 0 ' + (-2 * radius) + ' 0Z';
  }).join('');
}

function WeatherLandMap({ language, selectedRegion, onSelectRegion, activeCategory }) {
  const isEn = language === 'en';
  const mapClass = 'weather-land-map-wrap' + (activeCategory === null ? '' : ' is-picking');
  return (
    <div className="weather-land-map-col">
      <div className={mapClass}>
        <div className="weather-land-map">
          <svg viewBox="-62 -8 560 632" role="group" aria-label={isEn ? 'Gaza governorates and agricultural land status map' : 'خريطة محافظات قطاع غزة وحال أراضيها الزراعية'}>
            <g transform="translate(6 14)" aria-hidden="true">
              {LAND_REGIONS.map((region, index) => <path className="weather-land-side" d={region.path} key={'side-' + index} />)}
            </g>
            <g aria-hidden="true">
              {LAND_REGIONS.map((region, index) => <path className="weather-land-base" d={region.path} key={'base-' + index} />)}
              <path className="weather-land-zone-orange" d={landMapData.zo} />
              <path className="weather-land-zone-yellow" d={landMapData.zy} />
              {LAND_REGIONS.map((region, index) => <path className="weather-land-edge" d={region.path} key={'edge-' + index} />)}
              <path className="weather-land-selected" d={LAND_REGIONS[selectedRegion].path} />
              {landMapData.dots.flatMap((row, regionIndex) => row.map((points, category) => {
                if (!points) return null;
                const hit = activeCategory === category;
                return (
                  <path
                    className={'weather-land-dot c' + category + (hit ? ' hit' : '')}
                    d={dotPath(points, category === 3 ? 4.2 : 3.1)}
                    key={'dots-' + regionIndex + '-' + category}
                  />
                );
              }))}
              <path className="weather-land-case" d={landMapData.lo} />
              <path className="weather-land-line-orange" d={landMapData.lo} />
              <path className="weather-land-case" d={landMapData.ly} />
              <path className="weather-land-line-yellow" d={landMapData.ly} />
            </g>
            {LAND_REGIONS.map((region, index) => (
              <path
                className={'weather-land-region-hit' + (index === selectedRegion ? ' is-selected' : '')}
                d={region.path}
                key={'region-hit-' + index}
                role="button"
                tabIndex={0}
                aria-label={isEn ? region.nameEn : region.name}
                aria-pressed={index === selectedRegion}
                onClick={() => onSelectRegion(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectRegion(index);
                  }
                }}
              />
            ))}
          </svg>
          <div className="weather-land-map-labels" aria-hidden="true">
            {LAND_REGIONS.map((region, index) => (
              <span
                className={index === selectedRegion ? 'is-selected' : ''}
                key={'label-' + index}
                style={{
                  left: (((MAP_LABEL_POSITIONS[index][0] + 62) / 560) * 100) + '%',
                  top: (((MAP_LABEL_POSITIONS[index][1] + 8) / 632) * 100) + '%',
                }}
              >
                {isEn ? region.nameEn : region.name}
              </span>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}

function WeatherPanelTabs({ language, value, onChange }) {
  const isEn = language === 'en';
  const tabs = [
    ['weather', isEn ? 'Weather' : 'الطقس'],
    ['soil', isEn ? 'Soil' : 'التربة'],
    ['farm', isEn ? 'Agricultural land' : 'الأراضي'],
  ];
  return (
    <div className="weather-land-tabs" role="tablist" aria-label={isEn ? 'Land information' : 'معلومات الأرض'}>
      {tabs.map(([key, label]) => (
        <button
          type="button"
          role="tab"
          id={'weather-land-tab-' + key}
          aria-controls={'weather-land-panel-' + key}
          aria-selected={value === key}
          tabIndex={value === key ? 0 : -1}
          key={key}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function CurrentConditions({ language, weather, lastUpdated, status, error, onRetry }) {
  const isEn = language === 'en';
  const current = weather && weather.current;
  const daily = (weather && weather.daily) || {};
  const dailyDays = Array.isArray(daily.time) ? daily.time.slice(0, 5) : [];
  const rain = Array.isArray(daily.precipitation_sum)
    ? daily.precipitation_sum.reduce((sum, value) => sum + (Number(value) || 0), 0)
    : null;
  const evap = Array.isArray(daily.et0_fao_evapotranspiration)
    ? daily.et0_fao_evapotranspiration.reduce((sum, value) => sum + (Number(value) || 0), 0)
    : null;
  const currentTime = current && current.time ? current.time.slice(11, 16) : '';
  const number = (value, digits = 0) => Number.isFinite(value)
    ? Number(value).toLocaleString(isEn ? 'en' : 'ar', { maximumFractionDigits: digits })
    : '—';
  return (
    <section className="weather-land-now" id="weather-land-panel-weather" role="tabpanel" aria-labelledby="weather-land-tab-weather">
      <div className="weather-land-now-top">
        <div className="weather-land-place">
          <h3>{isEn ? 'Gaza' : 'غزة'}</h3>
          <p>{currentTime ? (isEn ? 'Reading at ' : 'قراءة الساعة ') + currentTime : isEn ? 'Loading reading' : 'جارٍ تحميل القراءة'}</p>
        </div>
        <div className="weather-land-temp">
          <WeatherIcon code={current ? current.weather_code : 2} size={30} />
          <strong dir="ltr">{current ? number(Math.round(current.temperature_2m)) + '°' : '—'}</strong>
          <span><WeatherDescription code={current && current.weather_code} language={language} /></span>
        </div>
      </div>
      <dl className="weather-land-facts">
        <div><dt>{isEn ? 'Wind' : 'الرياح'}</dt><dd>{current ? number(Math.round(current.wind_speed_10m)) + (isEn ? ' km/h' : ' كم/س') : '—'}</dd></div>
        <div><dt>{isEn ? 'Air humidity' : 'رطوبة الهواء'}</dt><dd>{current ? number(current.relative_humidity_2m) + '%' : '—'}</dd></div>
        <div><dt>{isEn ? 'Rain, 5 days' : 'مطر 5 أيام'}</dt><dd>{rain === null ? '—' : number(rain, 1) + ' ' + (isEn ? 'mm' : 'مم')}</dd></div>
        <div><dt>{isEn ? 'Evapotranspiration, 5 days' : 'تبخر-نتح 5 أيام'}</dt><dd>{evap === null ? '—' : number(evap, 1) + ' ' + (isEn ? 'mm' : 'مم')}</dd></div>
      </dl>
      {status === 'error' && (
        <div className="weather-land-error" role="alert">
          <span>{isEn ? 'Could not load live weather data.' : 'تعذر جلب بيانات الطقس حالياً.'}</span>
          <button type="button" onClick={onRetry}>{isEn ? 'Retry' : 'إعادة المحاولة'}</button>
          {error && <span className="sr-only">{error}</span>}
        </div>
      )}
      <ul className="weather-land-lines weather-land-card-lines" aria-label={isEn ? 'Map line and marker key' : '\u062f\u0644\u064a\u0644 \u062e\u0637\u0648\u0637 \u0648\u0639\u0644\u0627\u0645\u0627\u062a \u0627\u0644\u062e\u0631\u064a\u0637\u0629'}>
        <li className="line-yellow">
          <s aria-hidden="true" />
          <span><b>{isEn ? 'Yellow line' : '\u0627\u0644\u062e\u0637 \u0627\u0644\u0623\u0635\u0641\u0631'}</b>{isEn ? ' Military presence boundary in the October 10, 2025 agreement; about 53% of the Strip lies behind it.' : '\u062d\u062f \u0627\u0644\u0648\u062c\u0648\u062f \u0627\u0644\u0639\u0633\u0643\u0631\u064a \u0627\u0644\u0625\u0633\u0631\u0627\u0626\u064a\u0644\u064a \u0641\u064a \u0627\u062a\u0641\u0627\u0642 10 \u0623\u0643\u062a\u0648\u0628\u0631 2025. \u0645\u0627 \u062e\u0644\u0641\u0647 \u0646\u062d\u0648 53% \u0645\u0646 \u0627\u0644\u0642\u0637\u0627\u0639.'}</span>
        </li>
        <li className="line-orange">
          <s aria-hidden="true" />
          <span><b>{isEn ? 'Orange line' : '\u0627\u0644\u062e\u0637 \u0627\u0644\u0628\u0631\u062a\u0642\u0627\u0644\u064a'}</b>{isEn ? ' Movement coordination boundary; the restricted area is about 65% of the Strip.' : '\u062d\u062f \u0627\u0644\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u062a\u064a \u062a\u062a\u0637\u0644\u0628 \u062a\u0646\u0633\u064a\u0642\u0627\u064b \u0644\u0644\u062d\u0631\u0643\u0629. \u0627\u0644\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u0645\u0642\u064a\u062f\u0629 \u0646\u062d\u0648 65% \u0645\u0646 \u0627\u0644\u0642\u0637\u0627\u0639.'}</span>
        </li>
        <li className="line-dot">
          <s aria-hidden="true" />
          <span>{isEn ? 'Each dot represents 1% of agricultural land in its governorate. Its position is illustrative.' : '\u0643\u0644 \u0646\u0642\u0637\u0629 \u062a\u0645\u062b\u0644 1% \u0645\u0646 \u0627\u0644\u0623\u0631\u0627\u0636\u064a \u0627\u0644\u0632\u0631\u0627\u0639\u064a\u0629 \u0641\u064a \u0645\u062d\u0627\u0641\u0638\u062a\u0647\u0627\u060c \u0648\u0645\u0648\u0642\u0639\u0647\u0627 \u062a\u0648\u0636\u064a\u062d\u064a.'}</span>
        </li>
      </ul>
      <div className="weather-land-days">
        {dailyDays.map((day, index) => {
          const date = new Date(day + 'T12:00:00');
          const label = index === 0
            ? (isEn ? 'Today' : 'اليوم')
            : date.toLocaleDateString(isEn ? 'en' : 'ar', { weekday: 'long', timeZone: 'Asia/Gaza' });
          return (
            <div className="weather-land-day" key={day}>
              <span>{label}</span>
              <WeatherIcon code={daily.weather_code && daily.weather_code[index]} size={24} />
              <strong dir="ltr">{number(Math.round(daily.temperature_2m_max && daily.temperature_2m_max[index]))}°</strong>
              <small dir="ltr">{number(Math.round(daily.temperature_2m_min && daily.temperature_2m_min[index]))}°</small>
            </div>
          );
        })}
        {dailyDays.length === 0 && [0, 1, 2, 3, 4].map((index) => (
          <div className="weather-land-day is-placeholder" key={index}>
            <span>—</span><WeatherIcon code={2} size={24} /><strong>—°</strong><small>—°</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function SoilProfile({ language, region, weather }) {
  const isEn = language === 'en';
  const hourly = (weather && weather.hourly) || {};
  const now = weather && weather.current && weather.current.time;
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const hourIndex = now ? Math.max(0, times.findIndex((time) => time.slice(0, 13) === now.slice(0, 13))) : 0;
  const elevation = weather && Number.isFinite(weather.elevation) ? Math.round(weather.elevation) : null;
  return (
    <section className="weather-land-soil" id="weather-land-panel-soil" role="tabpanel" aria-labelledby="weather-land-tab-soil">
      <h3>{isEn ? 'Soil profile' : 'مقطع التربة'}</h3>
      <p>{isEn ? region.soilEn + '.' : 'تربة ' + region.soil + '.'}</p>
      <div className="weather-land-layers">
        {SOIL_LAYERS.map(([depth, moistureKey, temperatureKey], index) => {
          const moisture = hourly[moistureKey] && hourly[moistureKey][hourIndex];
          const temperature = hourly[temperatureKey] && hourly[temperatureKey][hourIndex];
          const moisturePercent = Number.isFinite(moisture) ? Math.max(0, Math.min(100, moisture * 100)) : null;
          return (
            <div className="weather-land-layer" style={{ '--moisture': (moisturePercent || 0) + '%' }} key={depth}>
              <span>{isEn ? ['1–3 cm', '3–9 cm', '9–27 cm', '27–81 cm'][index] : depth}</span>
              <strong>{moisturePercent === null ? (isEn ? 'Unavailable' : 'غير متاح') : Math.round(moisturePercent) + '%'}</strong>
              <small>{temperature == null ? '' : Math.round(temperature) + '°'}</small>
            </div>
          );
        })}
      </div>
      <dl className="weather-land-geography">
        <div><dt>{isEn ? 'Area' : 'المساحة'}</dt><dd>{region.area} {isEn ? 'km²' : 'كم²'}</dd></div>
        <div><dt>{isEn ? 'Elevation' : 'الارتفاع'}</dt><dd>{elevation === null ? '—' : elevation + ' ' + (isEn ? 'm' : 'م')}</dd></div>
      </dl>
    </section>
  );
}

function AgriculturalLand({ language, activeCategory, onCategoryChange }) {
  const isEn = language === 'en';
  const categoryName = (category) => isEn ? category.nameEn : category.name;
  const numberInLocale = (value) => Number(value).toLocaleString(isEn ? 'en' : 'ar');
  return (
    <section className="weather-land-farm" id="weather-land-panel-farm" role="tabpanel" aria-labelledby="weather-land-tab-farm">
      <div className="weather-land-farm-head">
        <h3>{isEn ? 'Agricultural land status' : 'حال الأراضي الزراعية'}</h3>
        <p>{isEn ? '15,052 hectares, as of June 24, 2026' : '15,052 هكتارًا، حتى 24 يونيو 2026'}</p>
      </div>
      <div className="weather-land-groups" role="group" aria-label={isEn ? 'Highlight a map category' : 'تمييز فئة على الخريطة'}>
        <div>
          <p>{isEn ? 'Accessible' : 'يمكن الوصول إلى'} <b>27.2%</b><span>{isEn ? '4,091 ha' : '4,091 هكتارًا'}</span></p>
          {[FARM_CATEGORIES[3], FARM_CATEGORIES[1]].map((category) => (
            <button type="button" data-category={category.key} aria-pressed={activeCategory === category.key} onClick={() => onCategoryChange(activeCategory === category.key ? null : category.key)} key={category.key}>
              <i aria-hidden="true" />
              <b>{category.percent}</b>
              <span>{categoryName(category)}</span>
              <em>{isEn ? category.hectaresEn : category.hectares}</em>
            </button>
          ))}
        </div>
        <div>
          <p>{isEn ? 'Inaccessible' : 'يتعذر الوصول إلى'} <b>72.8%</b><span>{isEn ? '10,961 ha' : '10,961 هكتارًا'}</span></p>
          {[FARM_CATEGORIES[2], FARM_CATEGORIES[0]].map((category) => (
            <button type="button" data-category={category.key} aria-pressed={activeCategory === category.key} onClick={() => onCategoryChange(activeCategory === category.key ? null : category.key)} key={category.key}>
              <i aria-hidden="true" />
              <b>{category.percent}</b>
              <span>{categoryName(category)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="weather-land-bars">
        {FARM_ROWS.map((row, rowIndex) => (
          <div className={'weather-land-bar-row' + (rowIndex === 1 ? ' is-selected' : '')} key={row.name}>
            <span>{isEn ? row.nameEn : row.name}</span>
            <div role="img" aria-label={row.values.map((value, index) => categoryName(FARM_CATEGORIES[index]) + ' ' + value + '%').join(', ')}>
              {[3, 1, 2, 0].map((category) => {
                const value = row.values[category];
                if (!value) return null;
                return <i className={'c' + category} style={{ width: value + '%' }} title={categoryName(FARM_CATEGORIES[category]) + ' ' + value + '%'} key={category}>{value >= 9 ? numberInLocale(Math.round(value)) + '%' : ''}</i>;
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function LandDashboard({ language, weatherData, state, error, onRetry, activeTab, onTabChange }) {
  const [selectedRegion, setSelectedRegion] = useState(1);
  const [activeCategory, setActiveCategory] = useState(null);
  const weather = Array.isArray(weatherData) ? weatherData[selectedRegion] : weatherData;
  return (
    <div className="weather-land-dashboard" data-mobile-panel={activeTab}>
      <WeatherPanelTabs language={language} value={activeTab} onChange={onTabChange} />
      {state === 'stale' && (
        <p className="weather-land-stale" role="status">
          {language === 'en' ? 'Weather data could not be refreshed.' : 'تعذر تحديث بيانات الطقس؛ تُعرض آخر قراءة محفوظة.'}
        </p>
      )}
      <div className="weather-land-grid">
        <WeatherLandMap
          language={language}
          selectedRegion={selectedRegion}
          onSelectRegion={setSelectedRegion}
          activeCategory={activeCategory}
        />
        <CurrentConditions language={language} weather={weather} status={state} error={error} onRetry={onRetry} />
        <SoilProfile language={language} region={LAND_REGIONS[selectedRegion]} weather={weather} />
        <AgriculturalLand language={language} activeCategory={activeCategory} onCategoryChange={setActiveCategory} />
      </div>
      <p className="weather-land-source">
        {language === 'en'
          ? 'Agricultural land: FAO and UNOSAT, assessment dated June 24, 2026 (damage through April 29, 2026). Lines: OCHA, November 2026; their placement here is approximate and not for navigation. Weather and soil are Open-Meteo model estimates and do not replace field measurements.'
          : 'الأراضي الزراعية: الفاو ويونوسات، تقييم 24 يونيو 2026 (الأضرار حتى 29 أبريل 2026). الخطوط: أوتشا، نوفمبر 2026، ورسمها هنا تقريبي نقلًا عن خرائط الجزيرة ولا يصلح للتنقل. الطقس والتربة: تقديرات نموذجية من Open-Meteo، ولا تغني عن القياس في الحقل.'}
      </p>
    </div>
  );
}

export default function WeatherSection({ language, variant }) {
  const isHeader = variant === 'header';
  const isHero = variant === 'hero';
  const isHome = variant === 'home';
  const isPage = variant === 'page';
  const isDashboard = isHome || isPage || isHero;
  const [state, setState] = useState({ status: 'loading', data: null, error: null, lastUpdated: null });
  const [activeTab, setActiveTab] = useState('weather');
  const retryRef = useRef(null);

  useEffect(() => {
    const selectTabFromHash = () => {
      const match = window.location.hash.match(/^#weather-land-tab-(weather|soil|farm)$/);
      if (match) setActiveTab(match[1]);
    };
    selectTabFromHash();
    window.addEventListener('hashchange', selectTabFromHash);
    return () => window.removeEventListener('hashchange', selectTabFromHash);
  }, []);

  useEffect(() => {
    let active = true;
    let retryTimer = null;
    let requestController = null;
    let failureCount = 0;

    async function fetchWeather() {
      const controller = new AbortController();
      requestController = controller;
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      let nextDelay = REFRESH_MS;
      setState((previous) => previous.data ? previous : { ...previous, status: 'loading', error: null });
      try {
        const response = await fetch(isDashboard ? LAND_ENDPOINT : ENDPOINT, { signal: controller.signal });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const json = await response.json();
        if (!active || requestController !== controller) return;
        failureCount = 0;
        setState({
          status: 'ok',
          data: isDashboard ? (Array.isArray(json) ? json : [json]) : json,
          error: null,
          lastUpdated: new Date(),
        });
      } catch (err) {
        if (!active || requestController !== controller) return;
        failureCount += 1;
        nextDelay = Math.min(30000 * (2 ** (failureCount - 1)), 5 * 60 * 1000);
        setState((previous) => ({
          status: previous.data ? 'stale' : 'error',
          data: previous.data,
          error: err && err.name === 'AbortError' ? 'Request timed out' : (err && err.message) || 'fetch failed',
          lastUpdated: previous.lastUpdated,
        }));
      } finally {
        window.clearTimeout(timeout);
        if (active && requestController === controller) retryTimer = window.setTimeout(fetchWeather, nextDelay);
      }
    }

    const retryNow = () => {
      if (retryTimer) window.clearTimeout(retryTimer);
      if (requestController) requestController.abort();
      failureCount = 0;
      void fetchWeather();
    };
    retryRef.current = retryNow;
    void fetchWeather();
    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
      if (requestController) requestController.abort();
      if (retryRef.current === retryNow) retryRef.current = null;
    };
  }, [isDashboard]);

  const languageValue = language || 'ar';
  if (isHeader) return <HeaderWeatherSummary language={languageValue} status={state.status} data={state.data} />;
  if (isHero) {
    return (
      <HeroWeatherSummary
        language={languageValue}
        status={state.status}
        data={state.data}
        error={state.error}
        onRetry={() => retryRef.current && retryRef.current()}
      />
    );
  }

  const isEn = languageValue === 'en';
  const sectionClass = 'weather-section section-pad weather-section--' + (isHome ? 'home' : 'page');
  const contentClass = isPage ? 'weather-page-content' : 'container';
  return (
    <section
      id={isHome ? 'weather' : undefined}
      className={sectionClass}
      aria-label={isEn ? 'Land conditions and weather in Gaza' : 'حال الأرض والطقس في غزة'}
      aria-busy={state.status === 'loading'}
    >
      <div className={contentClass}>
        <LandHeading language={languageValue} showLink={isHome} />
        <LandDashboard
          language={languageValue}
          weatherData={state.data}
          state={state.status}
          error={state.error}
          onRetry={() => retryRef.current && retryRef.current()}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>
    </section>
  );
}
