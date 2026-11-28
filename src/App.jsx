
import { useEffect, useMemo, useState } from "react";
import {
  Wind, MapPin, Search, Activity, Sun, Home, Leaf, Clock,
  ShieldCheck, RefreshCw, CloudSun, AlertCircle, CheckCircle2,
  Users, BarChart3, ArrowLeftRight, Menu, X, Navigation,
  HeartPulse, Sparkles, Droplets, ThermometerSun, Globe2,
  ChevronRight, RotateCcw
} from "lucide-react";
import "./App.css";

const API = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEO = "https://geocoding-api.open-meteo.com/v1/search";

const menuItems = [
  { name: "Dashboard", icon: Activity },
  { name: "Air Quality", icon: Wind },
  { name: "Indoor Air", icon: Home },
  { name: "Smart Tips", icon: Leaf },
  { name: "Daily Routine", icon: Clock },
  { name: "Family Mode", icon: Users },
  { name: "City Compare", icon: ArrowLeftRight },
  { name: "Green Travel", icon: Navigation },
  { name: "Ask AirCare AI", icon: Sparkles }
];

const routineTasks = [
  "Check today's air quality",
  "Check AQI before outdoor activities",
  "Keep indoor spaces dust-free",
  "Avoid unnecessary indoor smoke",
  "Ventilate rooms when outdoor air is suitable",
  "Review air quality in the evening"
];

function getAQIInfo(aqi) {
  if (aqi == null) return {
    label: "No data", color: "#8D99AE",
    advice: "Refresh to load current air quality."
  };
  if (aqi <= 50) return {
    label: "Good", color: "#16A36A",
    advice: "Air quality is good. Enjoy normal outdoor activities."
  };
  if (aqi <= 100) return {
    label: "Moderate", color: "#D69E20",
    advice: "Air quality is acceptable. Sensitive people should take care."
  };
  if (aqi <= 150) return {
    label: "Unhealthy for Sensitive Groups", color: "#E88735",
    advice: "Sensitive groups should reduce prolonged outdoor activity."
  };
  if (aqi <= 200) return {
    label: "Unhealthy", color: "#E05252",
    advice: "Consider reducing prolonged outdoor activities."
  };
  if (aqi <= 300) return {
    label: "Very Unhealthy", color: "#9B65C7",
    advice: "Limit outdoor exposure and keep indoor air cleaner."
  };
  return {
    label: "Hazardous", color: "#8B3549",
    advice: "Avoid outdoor exertion and follow local health guidance."
  };
}

async function getCityCoordinates(cityName) {
  const response = await fetch(
    `${GEO}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`
  );
  if (!response.ok) throw new Error("City search failed. Please try again.");
  const data = await response.json();
  if (!data.results?.length) throw new Error(`Could not find ${cityName}.`);
  return data.results[0];
}

async function getAirData(cityName) {
  const place = await getCityCoordinates(cityName);
  const url = `${API}?latitude=${place.latitude}&longitude=${place.longitude}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone&hourly=us_aqi,pm2_5&forecast_days=1&timezone=auto`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Air quality data is unavailable.");
  const data = await response.json();

  if (!data.current || data.current.us_aqi == null) {
    throw new Error("Current AQI is not available for this location.");
  }

  return {
    city: place.name,
    country: place.country,
    latitude: place.latitude,
    longitude: place.longitude,
    aqi: Math.round(data.current.us_aqi),
    pm25: data.current.pm2_5,
    pm10: data.current.pm10,
    no2: data.current.nitrogen_dioxide,
    ozone: data.current.ozone,
    time: data.current.time,
    hourlyTimes: data.hourly?.time || [],
    hourlyAqi: data.hourly?.us_aqi || [],
    hourlyPm25: data.hourly?.pm2_5 || []
  };
}

function MetricCard({ label, value, unit, icon: Icon, tone, note }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className="card-kicker">{label}</span>
        <span className={`metric-icon ${tone}`}><Icon size={20} /></span>
      </div>
      <div className="metric-value">
        {value ?? "--"} <small>{unit}</small>
      </div>
      <p>{note}</p>
    </article>
  );
}

function App() {
  const [city, setCity] = useState("Pune");
  const [inputCity, setInputCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [familyType, setFamilyType] = useState("General adult");
  const [compareCity, setCompareCity] = useState("Mumbai");
  const [comparison, setComparison] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState([]);
  const [mobileNav, setMobileNav] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  async function refreshAir(searchCity = city) {
    if (!searchCity.trim()) {
      setError("Please enter a city name.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await getAirData(searchCity.trim());
      setWeather(result);
      setCity(result.city);
      setInputCity("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshAir("Pune");
  }, []);

  const info = getAQIInfo(weather?.aqi);

  const recommendations = useMemo(() => {
  if (!weather) return [];

  const aqi = weather.aqi;

  const profiles = {
    "General adult": {
      outdoor: "Check the AQI before outdoor activities. Reduce prolonged activity when air quality is poor.",
      indoor: "Keep rooms clean, reduce dust and indoor smoke, and ventilate when outdoor air is suitable.",
      timing: "Plan outdoor activities when air quality is better and check the AQI again before going out."
    },
    "Child": {
      outdoor: "Children should limit prolonged outdoor play when air quality is poor. Follow local air-quality advice.",
      indoor: "Keep children's indoor spaces clean and reduce dust, smoke, and other indoor pollutants.",
      timing: "Choose outdoor play times when air quality is better. Check the AQI before children go outside."
    },
    "Older adult": {
      outdoor: "Older adults should consider reducing strenuous outdoor activity when air quality is poor.",
      indoor: "Keep indoor spaces clean and reduce smoke and dust. Ventilate when outdoor air quality is suitable.",
      timing: "Plan necessary outdoor activities for periods with better air quality and check conditions first."
    },
    "Person with respiratory sensitivity": {
      outdoor: "Monitor air quality and reduce outdoor exposure when pollution levels are elevated. Follow your healthcare professional's advice.",
      indoor: "Reduce indoor smoke, dust, and strong fragrances. Keep windows closed during polluted periods if safe and comfortable.",
      timing: "Check AQI before going outdoors and choose lower-pollution periods when possible."
    }
  };

  const guidance = profiles[familyType] || profiles["General adult"];

  if (aqi <= 50) {
    return [
      ["Outdoor activity", guidance.outdoor],
      ["Indoor air", guidance.indoor],
      ["Outdoor timing", guidance.timing]
    ];
  }

  if (aqi <= 100) {
    return [
      ["Check conditions", guidance.outdoor],
      ["Indoor air", guidance.indoor],
      ["Outdoor timing", guidance.timing]
    ];
  }

  return [
    ["Reduce exposure", guidance.outdoor],
    ["Keep indoor air cleaner", guidance.indoor],
    ["Plan outdoor time", guidance.timing]
  ];

}, [weather, familyType]);

  const forecastPoints = useMemo(() => {
    if (!weather?.hourlyTimes?.length) return [];
    const now = weather.time;
    let start = weather.hourlyTimes.findIndex((time) => time >= now);
    if (start < 0) start = 0;
    return weather.hourlyTimes.slice(start, start + 12).map((time, index) => ({
      time: time.slice(11, 16),
      value: weather.hourlyAqi[start + index]
    })).filter((point) => point.value != null);
  }, [weather]);

  async function runComparison() {
    if (!compareCity.trim()) return;
    setCompareLoading(true);
    setError("");
    try {
      const result = await getAirData(compareCity.trim());
      setComparison(result);
    } catch (err) {
      setError(err.message || "Could not compare this city.");
    } finally {
      setCompareLoading(false);
    }
  }
async function askAirCare(e) {
  e.preventDefault();

  if (!aiQuestion.trim()) return;

  setAiLoading(true);
  setAiError("");
  setAiAnswer("");

  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: aiQuestion.trim(),
        city: weather?.city || city,
        aqi: weather?.aqi ?? null,
        profile: familyType
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    setAiAnswer(data.answer || "No answer received.");
  } catch (err) {
    setAiError(err.message || "Could not reach AirCare AI.");
  } finally {
    setAiLoading(false);
  }
}
  function toggleTask(task) {
    setCheckedTasks((old) =>
      old.includes(task) ? old.filter((item) => item !== task) : [...old, task]
    );
  }

  function changePage(name) {
    setActiveMenu(name);
    setMobileNav(false);
  }

  function renderForecast() {
    if (!forecastPoints.length) {
      return <div className="empty-state">Hourly forecast is not available right now.</div>;
    }
    const max = Math.max(100, ...forecastPoints.map((p) => p.value));
    const points = forecastPoints.map((p, i) => {
      const x = 12 + (i / Math.max(1, forecastPoints.length - 1)) * 276;
      const y = 112 - (p.value / max) * 94;
      return `${x},${y}`;
    }).join(" ");

    return (
      <div className="chart-wrap">
        <svg viewBox="0 0 300 130" role="img" aria-label="Hourly AQI forecast chart">
          <line x1="10" y1="112" x2="290" y2="112" className="chart-axis" />
          <line x1="10" y1="65" x2="290" y2="65" className="chart-gridline" />
          <polyline points={points} className="chart-line" />
          {forecastPoints.map((p, i) => {
            const x = 12 + (i / Math.max(1, forecastPoints.length - 1)) * 276;
            const y = 112 - (p.value / max) * 94;
            return <circle key={`${p.time}-${i}`} cx={x} cy={y} r="3.5" className="chart-dot">
              <title>{`${p.time}: AQI ${Math.round(p.value)}`}</title>
            </circle>;
          })}
        </svg>
        <div className="chart-labels">
          {forecastPoints.filter((_, i) => i % 3 === 0).map((p) => (
            <span key={p.time}>{p.time}</span>
          ))}
        </div>
        <p className="chart-caption">Hourly forecast · US AQI · Open-Meteo</p>
      </div>
    );
  }

  function renderDashboard() {
    return (
      <>
        <section className="welcome-banner">
          <div>
            <span className="banner-tag"><CloudSun size={15} /> AIRCARE DAILY INSIGHT</span>
            <h2>Make every breath<br />a better one.</h2>
            <p>Understand your air and make smarter everyday choices.</p>
          </div>
          <div className="banner-art"><Wind size={100} strokeWidth={1.1} /></div>
        </section>

        <div className="location-row">
          <div>
            <span className="live-dot" />
            <strong>{weather ? `${weather.city}, ${weather.country}` : city}</strong>
            <span className="location-caption">Current air quality</span>
          </div>
          <button className="refresh-button" onClick={() => refreshAir()} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            {loading ? "Updating..." : "Refresh"}
          </button>
        </div>

        <section className="metrics-grid">
          <article className="aqi-card">
            <div className="card-heading">
              <div>
                <span className="card-kicker">AIR QUALITY INDEX</span>
                <h3>Current AQI</h3>
              </div>
              <div className="metric-icon blue"><Activity size={21} /></div>
            </div>
            <div className="aqi-number" style={{ color: info.color }}>
              {weather ? weather.aqi : "--"}
            </div>
            <span className="aqi-badge" style={{
              color: info.color, background: `${info.color}18`
            }}>{info.label}</span>
            <p className="metric-description">{weather ? info.advice : "Loading live air quality..."}</p>
          </article>

          <MetricCard label="PM2.5 LEVEL" value={weather?.pm25?.toFixed(1)} unit="µg/m³"
            icon={Wind} tone="cyan" note="Fine particles in the air." />
          <MetricCard label="PM10 LEVEL" value={weather?.pm10?.toFixed(1)} unit="µg/m³"
            icon={Droplets} tone="blue" note="Coarse particulate matter." />
          <MetricCard label="NITROGEN DIOXIDE" value={weather?.no2?.toFixed(1)} unit="µg/m³"
            icon={Activity} tone="cyan" note="A traffic and combustion-related pollutant." />
        </section>

        <div className="section-heading">
          <div><span className="card-kicker">AIR QUALITY OUTLOOK</span><h2>Hourly AQI Forecast</h2></div>
          <BarChart3 size={25} />
        </div>
        <section className="panel">{renderForecast()}</section>

        <div className="section-heading">
          <div><span className="card-kicker">PERSONALIZED GUIDANCE</span><h2>Smart Recommendations</h2></div>
          <ShieldCheck size={25} />
        </div>
        <section className="recommendation-grid">
          {recommendations.map(([title, body], index) => (
            <article className="recommendation-card" key={title}>
              <div className={`recommendation-icon icon-${index}`}>
                {index === 0 ? <Sun size={21} /> : index === 1 ? <Home size={21} /> : <Leaf size={21} />}
              </div>
              <h3>{title}</h3><p>{body}</p>
            </article>
          ))}
          {!weather && <div className="empty-state">Waiting for live air quality data.</div>}
        </section>
      </>
    );
  }

  function renderPage() {
    if (activeMenu === "Dashboard") return renderDashboard();

    if (activeMenu === "Air Quality") {
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">LIVE MONITORING</span><h2>Air Quality Details</h2></div><Wind /></div>
          <section className="metrics-grid">
            <article className="aqi-card">
              <span className="card-kicker">CURRENT US AQI</span>
              <div className="aqi-number" style={{ color: info.color }}>{weather?.aqi ?? "--"}</div>
              <span className="aqi-badge" style={{ color: info.color, background: `${info.color}18` }}>{info.label}</span>
              <p className="metric-description">{info.advice}</p>
            </article>
            <MetricCard label="PM2.5" value={weather?.pm25?.toFixed(1)} unit="µg/m³" icon={Wind} tone="cyan" note="Fine particulate matter." />
            <MetricCard label="PM10" value={weather?.pm10?.toFixed(1)} unit="µg/m³" icon={Droplets} tone="blue" note="Coarse particulate matter." />
            <MetricCard label="OZONE" value={weather?.ozone?.toFixed(1)} unit="µg/m³" icon={Sun} tone="cyan" note="Ground-level ozone." />
          </section>
          <div className="section-heading"><div><span className="card-kicker">NEXT HOURS</span><h2>Forecast Trend</h2></div><BarChart3 /></div>
          <section className="panel">{renderForecast()}</section>
          <p className="data-note">Data is provided by Open-Meteo. AQI shown here uses the US AQI scale.</p>
        </>
      );
    }

    if (activeMenu === "Indoor Air") {
      const tips = [
        ["Ventilation", "Check outdoor AQI before opening windows. Ventilate when outdoor air is cleaner."],
        ["Dust control", "Use a damp cloth for dusting to reduce airborne dust."],
        ["Smoke reduction", "Avoid smoking and reduce indoor smoke from cooking or burning materials."],
        ["Filter care", "Maintain air filters and follow the device manufacturer's replacement guidance."]
      ];
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">HEALTHIER HOME</span><h2>Indoor Air Guide</h2></div><Home /></div>
          <section className="recommendation-grid">
            {tips.map(([title, body], i) => <article className="recommendation-card" key={title}>
              <div className={`recommendation-icon icon-${i % 3}`}><Home size={21} /></div>
              <h3>{title}</h3><p>{body}</p>
            </article>)}
          </section>
          <section className="indoor-card">
            <div className="indoor-icon"><ShieldCheck size={27} /></div>
            <div><h3>Indoor air reminder</h3><p>Indoor air quality depends on ventilation, outdoor pollution, cooking, cleaning products and other sources. No single tip works for every home.</p></div>
          </section>
        </>
      );
    }

    if (activeMenu === "Smart Tips") {
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">SMART GUIDANCE ENGINE</span><h2>Recommendations for today</h2></div><Sparkles /></div>
          <section className="panel guidance-panel">
            <div className="guidance-top"><Sparkles /><div><h3>{weather ? info.label : "Waiting for data"}</h3><p>{weather ? info.advice : "Refresh the dashboard to load live AQI."}</p></div></div>
            <label className="field-label" htmlFor="family-select">Guidance profile</label>
            <select id="family-select" value={familyType} onChange={(e) => setFamilyType(e.target.value)}>
              <option>General adult</option><option>Child</option><option>Older adult</option><option>Person with respiratory sensitivity</option>
            </select>
          </section>
          <section className="recommendation-grid">
            {recommendations.map(([title, body], i) => <article className="recommendation-card" key={title}>
              <div className={`recommendation-icon icon-${i}`}><ShieldCheck size={21} /></div>
              <h3>{title}</h3><p>{body}</p>
            </article>)}
          </section>
          <p className="data-note">Guidance is generated by transparent AQI rules and is general information, not a medical diagnosis.</p>
        </>
      );
    }

    if (activeMenu === "Daily Routine") {
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">EVERYDAY AIRCARE</span><h2>Daily Routine</h2></div><Clock /></div>
          <section className="panel routine-panel">
            <div className="routine-progress">
              <div><h3>Today's checklist</h3><p>{checkedTasks.length} of {routineTasks.length} tasks completed</p></div>
              <strong>{Math.round(checkedTasks.length / routineTasks.length * 100)}%</strong>
            </div>
            <div className="progress-track"><span style={{ width: `${checkedTasks.length / routineTasks.length * 100}%` }} /></div>
            {routineTasks.map((task) => (
              <label className="task-row" key={task}>
                <input type="checkbox" checked={checkedTasks.includes(task)} onChange={() => toggleTask(task)} />
                <span>{task}</span>
                {checkedTasks.includes(task) && <CheckCircle2 size={18} />}
              </label>
            ))}
            <button className="text-button" onClick={() => setCheckedTasks([])}><RotateCcw size={15} /> Reset checklist</button>
          </section>
        </>
      );
    }

    if (activeMenu === "Family Mode") {
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">FAMILY AIRCARE</span><h2>Family Mode</h2></div><Users /></div>
          <section className="panel guidance-panel">
            <h3>Choose a guidance profile</h3>
            <p>Recommendations will adjust their wording to the selected profile.</p>
            <select value={familyType} onChange={(e) => setFamilyType(e.target.value)}>
              <option>General adult</option><option>Child</option><option>Older adult</option><option>Person with respiratory sensitivity</option>
            </select>
            <div className="family-result">
              <HeartPulse size={25} />
              <div>
                <h3>{familyType}</h3>
                <p>
                   {familyType === "General adult"
                     ? "Follow local air-quality updates. Reduce prolonged outdoor activity when air quality is poor."
                     : familyType === "Child"
                     ? "Children should reduce prolonged outdoor activity when air quality is poor. Keep outdoor play flexible and follow local air-quality advice."
                     : familyType === "Older adult"
                     ? "Older adults should take extra care during poor air quality. Consider lighter outdoor activity and follow local health advice."
                     : "People with respiratory sensitivity should monitor air quality, reduce exposure when conditions are poor, and follow their healthcare professional's advice."}
                </p>
               </div>
            </div>
            <p className="data-note">This profile provides general guidance only. It does not assess a person's health.</p>
          </section>
          <section className="recommendation-grid">
            {recommendations.map(([title, body], i) => <article className="recommendation-card" key={title}>
              <div className={`recommendation-icon icon-${i}`}><ShieldCheck /></div><h3>{title}</h3><p>{body}</p>
            </article>)}
          </section>
        </>
      );
    }
    if (activeMenu === "Ask AirCare AI") {
  return (
    <>
      <div className="section-heading">
        <div>
          <span className="card-kicker">GEMINI-POWERED ASSISTANT</span>
          <h2>Ask AirCare AI</h2>
        </div>
        <Sparkles />
      </div>

      <section className="panel guidance-panel">
        <div className="guidance-top">
          <Sparkles />
          <div>
            <h3>How can I help you today?</h3>
            <p>Ask about your city's air quality and practical everyday steps.</p>
          </div>
        </div>

        <p className="data-note">
          Current context: {weather?.city || city} · AQI {weather?.aqi ?? "loading"} · Profile: {familyType}
        </p>

        <form onSubmit={askAirCare}>
          <label className="field-label" htmlFor="ai-question">
            Your question
          </label>

          <textarea
            id="ai-question"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder="e.g. What precautions should my family take today?"
            rows={4}
            required
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "10px",
              border: "1px solid #dbe3ea",
              font: "inherit",
              resize: "vertical",
              marginBottom: "12px"
            }}
          />

          <button
            className="primary-button"
            type="submit"
            disabled={aiLoading || !aiQuestion.trim()}
          >
            {aiLoading ? "Thinking..." : "Ask AirCare AI"}
          </button>
        </form>

        {aiError && <p role="alert" className="error-message">{aiError}</p>}

        {aiAnswer && (
          <div className="family-result" aria-live="polite">
            <Sparkles size={25} />
            <div>
              <h3>AirCare AI Answer</h3>
              <p style={{ whiteSpace: "pre-wrap" }}>{aiAnswer}</p>
            </div>
          </div>
        )}

        <p className="data-note">
          AI responses are general awareness information, not medical advice.
          Verify local alerts and follow public-health guidance.
        </p>
      </section>
    </>
  );
}
    if (activeMenu === "City Compare") {
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">CITY INTELLIGENCE</span><h2>Compare Air Quality</h2></div><Globe2 /></div>
          <section className="panel compare-panel">
            <p>Compare the current AQI of your selected city with another city.</p>
            <div className="compare-form">
              <div className="compare-city"><span>Your city</span><strong>{weather?.city || city}</strong><small>{weather ? `AQI ${weather.aqi}` : "No data"}</small></div>
              <ArrowLeftRight />
              <input value={compareCity} onChange={(e) => setCompareCity(e.target.value)} placeholder="Enter another city" />
              <button className="primary-button" onClick={runComparison} disabled={compareLoading}>{compareLoading ? "Checking..." : "Compare"}</button>
            </div>
            {comparison && (
              <div className="compare-results">
                <div><span>{weather?.city || city}</span><strong>{weather?.aqi ?? "--"}</strong><small>{getAQIInfo(weather?.aqi).label}</small></div>
                <div><span>{comparison.city}</span><strong>{comparison.aqi}</strong><small>{getAQIInfo(comparison.aqi).label}</small></div>
              </div>
            )}
            {comparison && weather && <p className="compare-verdict">
              {weather.aqi === comparison.aqi ? "Both cities currently have the same AQI." :
                weather.aqi < comparison.aqi ? `${weather.city} currently has the lower AQI.` :
                `${comparison.city} currently has the lower AQI.`}
            </p>}
          </section>
        </>
      );
    }

    if (activeMenu === "Green Travel") {
      return (
        <>
          <div className="section-heading"><div><span className="card-kicker">LOW-EMISSION LIVING</span><h2>Green Travel</h2></div><Navigation /></div>
          <section className="recommendation-grid">
            {[
              ["Walk short distances", "For short, safe journeys, walking can avoid vehicle emissions."],
              ["Choose public transport", "Buses and trains can reduce per-person emissions compared with single-occupancy car trips."],
              ["Share a ride", "When public transport is not practical, consider sharing a ride."],
              ["Combine errands", "Plan nearby errands together to reduce repeated journeys."]
            ].map(([title, body], i) => <article className="recommendation-card" key={title}>
              <div className={`recommendation-icon icon-${i % 3}`}><Leaf size={21} /></div><h3>{title}</h3><p>{body}</p>
            </article>)}
          </section>
          <section className="indoor-card"><div className="indoor-icon"><Leaf /></div><div><h3>Travel smarter</h3><p>Choose a safe and practical option for your route, weather and local air-quality conditions.</p></div></section>
        </>
      );
    }
  }

  return (
    <div className="app">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Wind size={25} /></div>
          <div><h2>AirCare<span> AI</span></h2><small>SMART AIR ASSISTANT</small></div>
          <button className="mobile-close" onClick={() => setMobileNav(false)}><X /></button>
        </div>
        <p className="nav-label">MENU</p>
        <nav>
          {menuItems.map((item) => {
            const Icon = item.icon;
            return <button key={item.name} type="button"
              className={activeMenu === item.name ? "active" : ""}
              onClick={() => changePage(item.name)}>
              <Icon size={19} /><span>{item.name}</span><ChevronRight className="nav-chevron" size={15} />
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-leaf"><Leaf size={22} /></div>
          <h3>Breathe better.</h3><p>Small steps can make a difference.</p>
          <span className="sidebar-version">AIRCARE AI · LIVE DATA</span>
        </div>
      </aside>

      {mobileNav && <button className="nav-overlay" onClick={() => setMobileNav(false)} aria-label="Close menu" />}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title">
            <button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu /></button>
            <div>
              <p className="eyebrow">AIR QUALITY INTELLIGENCE</p>
              <h1>{activeMenu === "Dashboard" ? "Your Air, Your Health." : activeMenu}</h1>
              <p className="subtitle">Understand your air. Make smarter everyday choices.</p>
            </div>
          </div>
          <form className="search-box" onSubmit={(e) => { e.preventDefault(); refreshAir(inputCity); }}>
            <MapPin size={19} />
            <input value={inputCity} onChange={(e) => setInputCity(e.target.value)} placeholder="Search a city..." />
            <button type="submit" aria-label="Search city" disabled={loading}><Search size={19} /></button>
          </form>
        </header>

        {error && <div className="error-message"><AlertCircle size={18} />{error}<button onClick={() => setError("")}>Dismiss</button></div>}

        {renderPage()}

        <footer className="footer">
          <span>Data source: Open-Meteo Air Quality API</span>
          <span>{weather?.time ? `Data time: ${weather.time.replace("T", " ")}` : "Loading live data..."}</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
