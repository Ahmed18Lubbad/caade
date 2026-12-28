import { useEffect, useRef, useState } from 'react';

const GAZA_LAT = 31.5017;
const GAZA_LON = 34.4668;
const REFRESH_MS = 15 * 60 * 1000;
const ENDPOINT = `https://api.open-meteo.com/v1/forecast?latitude=${GAZA_LAT}&longitude=${GAZA_LON}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,precipitation&hourly=temperature_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=Asia%2FGaza&forecast_days=3`;

const WMO = {
  0: { ar: 'صحو', en: 'Clear' },
  1: { ar: 'صحو غالباً', en: 'Mainly clear' },
  2: { ar: 'غائم جزئياً', en: 'Partly cloudy' },
  3: { ar: 'غائم', en: 'Overcast' },
  45: { ar: 'ضباب', en: 'Fog' },
  48: { ar: 'ضباب متجمد', en: 'Depositing rime fog' },
  51: { ar: 'رذاذ خفيف', en: 'Light drizzle' },
  53: { ar: 'رذاذ متوسط', en: 'Moderate drizzle' },
  55: { ar: 'رذاذ كثيف', en: 'Dense drizzle' },
  61: { ar: 'مطر خفيف', en: 'Slight rain' },
  63: { ar: 'مطر متوسط', en: 'Moderate rain' },
  65: { ar: 'مطر كثيف', en: 'Heavy rain' },
  71: { ar: 'ثلج خفيف', en: 'Slight snow' },
  73: { ar: 'ثلج متوسط', en: 'Moderate snow' },
  75: { ar: 'ثلج كثيف', en: 'Heavy snow' },
  80: { ar: 'زخات مطر خفيفة', en: 'Slight rain showers' },
  81: { ar: 'زخات مطر متوسطة', en: 'Moderate rain showers' },
  82: { ar: 'زخات مطر كثيفة', en: 'Violent rain showers' },
  95: { ar: 'عاصفة رعدية', en: 'Thunderstorm' },
  96: { ar: 'عاصفة رعدية مع برد', en: 'Thunderstorm with hail' },
  99: { ar: 'عاصفة رعدية شديدة', en: 'Severe thunderstorm' },
};

function WeatherIcon({ code, size = 48 }) {
  const s = size;
  if (code === 0) return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>;
  if (code <= 3) return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>;
  if (code <= 48) return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><path d="M8 16h.01M12 16h.01M16 16h.01"/></svg>;
  if (code <= 67) return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 9 18h11a4 4 0 0 0-.5-1.8z"/><path d="M8 20l-1 2M12 20l-1 2M16 20l-1 2"/></svg>;
  if (code <= 77) return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 9 18h11a4 4 0 0 0-.5-1.8z"/><path d="M8 20l1-1M12 20l1-1M16 20l1-1"/></svg>;
  if (code <= 82) return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 9 18h11a4 4 0 0 0-.5-1.8z"/><path d="M9 20l-2 2M13 20l-2 2M17 20l-2 2"/></svg>;
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M19 16.9A5 5 0 0 0 17 7h-1.7A7 7 0 1 0 9 18h10a4 4 0 0 0 .5-1.1z"/><path d="M13 18l-1 2M17 18l-1 2"/></svg>;
}

function HeroWeatherSummary({ language, status, data, error, onRetry }) {
  const t = (ar, en) => (language === 'en' ? en : ar);
  const current = data?.current;
  const description = WMO[current?.weather_code] || { ar: '—', en: '—' };
  const metrics = [
    {
      key: 'temperature',
      value: current ? `${Math.round(current.temperature_2m)}°` : '—',
      label: current ? (language === 'en' ? description.en : description.ar) : t('درجة الحرارة', 'Temperature'),
      icon: current ? (
        <WeatherIcon code={current.weather_code} size={24} />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" /></svg>
      ),
    },
    {
      key: 'humidity',
      value: current ? `${current.relative_humidity_2m}%` : '—',
      label: t('الرطوبة', 'Humidity'),
      icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" /></svg>,
    },
    {
      key: 'wind',
      value: current ? `${Math.round(current.wind_speed_10m)} km/h` : '—',
      label: t('سرعة الرياح', 'Wind speed'),
      icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" /></svg>,
    },
  ];

  if (status === 'error') {
    return (
      <div className="hero-weather-summary">
        <p className="hero-weather-status" role="status">
          {t('تعذر جلب بيانات الطقس حالياً.', 'Weather data is currently unavailable.')}
        </p>
        <button className="hero-weather-retry" onClick={onRetry} type="button">
          {t('إعادة المحاولة', 'Try again')}
        </button>
      </div>
    );
  }

  return (
    <div
      className="hero-weather-summary"
      role="group"
      aria-label={t('الطقس الحالي في غزة', 'Current weather in Gaza')}
    >
      <ul className="hero-weather-metrics" aria-busy={status === 'loading'}>
        {metrics.map((metric) => (
          <li className="hero-weather-metric" key={metric.key}>
            <div className="hero-weather-value">
              {metric.icon}
              <strong dir={metric.key === 'wind' ? 'ltr' : undefined}>{metric.value}</strong>
            </div>
            <span className="hero-weather-label">{metric.label}</span>
          </li>
        ))}
      </ul>
      {status === 'stale' && (
        <p className="hero-weather-status" role="status">
          {t('تعذر تحديث بيانات الطقس.', 'Weather data could not be refreshed.')}
        </p>
      )}
      {error && status === 'stale' ? <span className="sr-only">{error}</span> : null}
    </div>
  );
}

function HeaderWeatherSummary({ language, status, data }) {
  const current = data?.current;
  const description = WMO[current?.weather_code] || { ar: '—', en: '—' };
  const isEn = language === 'en';
  const loading = status === 'loading';

  return (
    <div
      className="header-weather-summary"
      role="group"
      aria-label={isEn ? 'Current weather in Gaza' : 'الطقس الحالي في غزة'}
      aria-busy={loading}
    >
      {current ? (
        <>
          <span className="header-weather-icon" aria-hidden="true">
            <WeatherIcon code={current.weather_code} size={16} />
          </span>
          <strong className="header-weather-temp" dir="ltr">
            {Math.round(current.temperature_2m)}°
          </strong>
          <span className="header-weather-description">
            {isEn ? description.en : description.ar}
          </span>
        </>
      ) : (
        <>
          <strong className="header-weather-temp" dir="ltr">—°</strong>
          <span className="header-weather-description">
            {loading ? (isEn ? 'Loading weather' : 'جارٍ تحميل الطقس') : isEn ? 'Unavailable' : 'غير متاح'}
          </span>
        </>
      )}
    </div>
  );
}

const DAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WeatherSection({ language, variant }) {
  const isHero = variant === 'hero';
  const isHeader = variant === 'header';
  const [state, setState] = useState({ status: 'loading', data: null, error: null, lastUpdated: null });
  const retryRef = useRef(null);

  useEffect(() => {
    let active = true;
    let retryTimer = null;
    let requestController = null;
    let failureCount = 0;

    async function fetchWeather() {
      const controller = new AbortController();
      requestController = controller;
      const timeout = window.setTimeout(() => controller.abort(), 10000);
      let nextDelay = REFRESH_MS;

      setState((previous) =>
        previous.data ? previous : { ...previous, status: 'loading', error: null },
      );

      try {
        const res = await fetch(ENDPOINT, { signal: controller.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        if (!active || requestController !== controller) return;
        failureCount = 0;
        setState({ status: 'ok', data: json, error: null, lastUpdated: new Date() });
      } catch (err) {
        if (!active || requestController !== controller) return;
        failureCount += 1;
        nextDelay = Math.min(30_000 * 2 ** (failureCount - 1), 5 * 60_000);
        setState((prev) => ({
          status: prev.data ? 'stale' : 'error',
          data: prev.data,
          error: err?.name === 'AbortError' ? 'Request timed out' : err?.message || 'fetch failed',
          lastUpdated: prev.lastUpdated,
        }));
      } finally {
        window.clearTimeout(timeout);
        if (active && requestController === controller) {
          retryTimer = window.setTimeout(fetchWeather, nextDelay);
        }
      }
    }

    const retryNow = () => {
      if (retryTimer) window.clearTimeout(retryTimer);
      requestController?.abort();
      failureCount = 0;
      void fetchWeather();
    };

    retryRef.current = retryNow;
    void fetchWeather();
    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
      requestController?.abort();
      if (retryRef.current === retryNow) retryRef.current = null;
    };
  }, []);

  const { status, data, error } = state;
  const t = (ar, en) => (language === 'en' ? en : ar);
  const isEn = language === 'en';

  if (isHeader) {
    return <HeaderWeatherSummary language={language} status={status} data={data} />;
  }

  if (isHero) {
    return (
      <HeroWeatherSummary
        language={language}
        status={status}
        data={data}
        error={error}
        onRetry={() => retryRef.current?.()}
      />
    );
  }

  if (status === 'loading') {
    return (
      <section className="weather-section section-pad" aria-busy="true">
        <div className="container">
          <div className={`weather-card${isHero ? ' weather-card--hero' : ''}`}>
            <p className="weather-loading-text">{t('جاري التحميل...', 'Loading...')}</p>
          </div>
        </div>
      </section>
    );
  }
  if (status === 'error' || !data) {
    return (
      <section className="weather-section section-pad">
        <div className="container">
          <div className="weather-card weather-error">
            <p role="alert">{t('تعذر جلب بيانات الطقس.', 'Unable to load weather data.')}</p>
          </div>
        </div>
      </section>
    );
  }

  const c = data.current || {};
  const desc = (WMO[c.weather_code] || { ar: '—', en: '—' });
  const daily = data.daily || {};

  return (
    <section className="weather-section section-pad" aria-label={t('حالة الطقس في Gaza', 'Weather in Gaza')}>
      <div className="container">
        <div className={`weather-card${isHero ? ' weather-card--hero' : ''}`}>
          {status === 'stale' && (
            <p className="weather-stale" role="status">
              {t('بيانات قديمة — تعذر التحديث', 'Stale data — update failed')}: {error}
            </p>
          )}
          <div className="weather-main">
            <div className="weather-temp-block">
              <WeatherIcon code={c.weather_code} size={64} />
              <div className="weather-temp-info">
                <strong className="weather-temp">{Math.round(c.temperature_2m)}°</strong>
                <span className="weather-desc">{isEn ? desc.en : desc.ar}</span>
              </div>
            </div>
          </div>
          <div className="weather-metrics">
            <div className="weather-metric">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>
              <span className="wm-label">{t('محسوسة', 'Feels like')}</span>
              <span className="wm-value">{Math.round(c.apparent_temperature)}°</span>
            </div>
            <div className="weather-metric">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
              <span className="wm-label">{t('رطوبة', 'Humidity')}</span>
              <span className="wm-value">{c.relative_humidity_2m}%</span>
            </div>
            <div className="weather-metric">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>
              <span className="wm-label">{t('رياح', 'Wind')}</span>
              <span className="wm-value">{Math.round(c.wind_speed_10m)} km/h</span>
            </div>
            <div className="weather-metric">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 9 18h11a4 4 0 0 0-.5-1.8z"/><path d="M8 20v2M12 20v2M16 20v2"/></svg>
              <span className="wm-label">{t('أمطار', 'Rain')}</span>
              <span className="wm-value">{c.precipitation ?? 0} mm</span>
            </div>
          </div>
          {Array.isArray(daily.time) && daily.time.length > 0 && (
            <div className="weather-forecast">
              <div className="weather-forecast-row">
                {daily.time.slice(0, 3).map((d, i) => {
                  const date = new Date(d + 'T00:00:00');
                  const dayName = isEn ? DAY_NAMES_EN[date.getDay()] : DAY_NAMES_AR[date.getDay()];
                  return (
                    <div className="weather-forecast-item" key={d}>
                      <span className="wfc-day">{dayName}</span>
                      <WeatherIcon code={daily.weather_code[i]} size={28} />
                      <span className="wfc-temps">
                        {Math.round(daily.temperature_2m_max[i])}° / {Math.round(daily.temperature_2m_min[i])}°
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
