import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Bus,
  Gauge,
  MapPin,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Users,
  Volume2,
  Wifi,
} from 'lucide-react';
import { L, l, sim, type Lang, type Localized } from './content';

type SimulationEvent = {
  id: string;
  type: 'ENTER' | 'EXIT';
  sensor: 'IR_A' | 'IR_B';
  ts: string;
  count: number;
};

type SimulationState = {
  entered: number;
  exited: number;
  current: number;
  events: SimulationEvent[];
  running: boolean;
  direction: 1 | -1;
  progress: number;
};

const SIM_STATIONS = [
  {
    id: 'sports',
    name: l('المدينة الرياضية', 'Sports City'),
    lat: 31.9936,
    lng: 35.8579,
  },
  {
    id: 'sweileh',
    name: l('صويلح', 'Sweileh'),
    lat: 32.0197,
    lng: 35.8347,
  },
];

const SIM_CAPACITY = 120;

function emptySimulation(): SimulationState {
  return {
    entered: 0,
    exited: 0,
    current: 0,
    events: [],
    running: false,
    direction: 1,
    progress: 0,
  };
}

function addSimulationEvent(
  state: SimulationState,
  type: 'ENTER' | 'EXIT',
): SimulationState {
  const event: SimulationEvent = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    sensor: type === 'ENTER' ? 'IR_A' : 'IR_B',
    ts: new Date().toISOString(),
    count:
      type === 'ENTER'
        ? Math.min(SIM_CAPACITY, state.current + 1)
        : Math.max(0, state.current - 1),
  };

  return {
    ...state,
    entered: state.entered + (type === 'ENTER' ? 1 : 0),
    exited: state.exited + (type === 'EXIT' ? 1 : 0),
    current: event.count,
    events: [event, ...state.events].slice(0, 30),
  };
}

function SimulationPage({
  lang,
  speak,
}: {
  lang: Lang;
  speak: (text: string) => void;
}) {
  const tr = (value: Localized) => L(value, lang);
  const [state, setState] = useState<SimulationState>(emptySimulation);
  const [randomOn, setRandomOn] = useState(false);

  useEffect(() => {
    if (!state.running) return;
    const timer = window.setInterval(() => {
      setState((current) => {
        if (!current.running) return current;
        const step = 100 / (90 * 10);
        const progress = Math.max(
          0,
          Math.min(100, current.progress + current.direction * step),
        );
        const atStation = progress >= 100 || progress <= 0;
        return { ...current, progress, running: !atStation };
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [state.running]);

  useEffect(() => {
    if (!randomOn) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setState((current) =>
          addSimulationEvent(
            current,
            current.current === 0 || Math.random() < 0.6 ? 'ENTER' : 'EXIT',
          ),
        );
        schedule();
      }, 1400 + Math.random() * 1600);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [randomOn]);

  const addEvent = (type: 'ENTER' | 'EXIT') => {
    setState((current) => addSimulationEvent(current, type));
  };

  const start = () => {
    setState((current) => {
      let direction = current.direction;
      if (current.progress >= 100) direction = -1;
      if (current.progress <= 0) direction = 1;
      return { ...current, direction, running: true };
    });
  };

  const reset = () => {
    setRandomOn(false);
    setState(emptySimulation());
  };

  const runDemo = async () => {
    setRandomOn(false);
    const steps: Array<'ENTER' | 'EXIT'> = [
      'ENTER',
      'ENTER',
      'ENTER',
      'ENTER',
      'ENTER',
      'EXIT',
      'EXIT',
      'ENTER',
      'ENTER',
      'ENTER',
      'ENTER',
    ];
    for (const step of steps) {
      setState((current) => addSimulationEvent(current, step));
      await new Promise((resolve) => window.setTimeout(resolve, 320));
    }
  };

  const occupancy = Math.min(
    100,
    Math.round((state.current / SIM_CAPACITY) * 100),
  );
  const nextStation =
    state.direction > 0 ? SIM_STATIONS[1] : SIM_STATIONS[0];
  const latitude =
    SIM_STATIONS[0].lat +
    (SIM_STATIONS[1].lat - SIM_STATIONS[0].lat) * (state.progress / 100);
  const longitude =
    SIM_STATIONS[0].lng +
    (SIM_STATIONS[1].lng - SIM_STATIONS[0].lng) * (state.progress / 100);
  const hasMoved =
    state.progress > 0 || state.entered > 0 || state.exited > 0;
  const atStation =
    state.progress >= 100 ||
    (state.progress <= 0 && state.direction < 0 && hasMoved);
  const status = state.running
    ? tr(sim.moving)
    : atStation
      ? tr(sim.arrived)
      : tr(sim.stopped);
  const summary = `${tr(sim.current)} ${state.current}. ${tr(sim.occupancy)} ${occupancy}%. ${tr(sim.nextStop)} ${L(nextStation.name, lang)}.`;
  const busLeft = `calc(${state.progress}% + ${18 - state.progress * 0.36}px)`;

  return (
    <section id="simulation" className="section section-tint page">
      <div className="container">
        <div className="sim-head">
          <div>
            <span className="eyebrow">{tr(sim.simulation)}</span>
            <h1>{tr(sim.title)}</h1>
            <p className="note">{tr(sim.subtitle)}</p>
          </div>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => speak(summary)}
          >
            <Volume2 size={15} aria-hidden="true" />
            {tr(sim.readStatus)}
          </button>
        </div>

        <div className="sim-toolbar">
          <span className="sim-pill">
            <Wifi size={15} aria-hidden="true" />
            {tr(sim.simulation)}
          </span>
          <span className={`sim-pill ${state.running ? 'is-live' : ''}`}>
            <span className="sim-status-dot" />
            {status}
          </span>
          <span className="sim-pill sim-pill-muted">
            <Bus size={15} aria-hidden="true" />
            {tr(sim.hardwareReady)}
          </span>
        </div>

        <div className="sim-stats" aria-live="polite">
          <article className="sim-stat">
            <span className="sim-stat-icon">
              <Users size={18} aria-hidden="true" />
            </span>
            <strong>{state.current}</strong>
            <span>{tr(sim.current)}</span>
          </article>
          <article className="sim-stat">
            <span className="sim-stat-icon enter">
              <ArrowUp size={18} aria-hidden="true" />
            </span>
            <strong>{state.entered}</strong>
            <span>{tr(sim.entered)}</span>
          </article>
          <article className="sim-stat">
            <span className="sim-stat-icon exit">
              <ArrowDown size={18} aria-hidden="true" />
            </span>
            <strong>{state.exited}</strong>
            <span>{tr(sim.exited)}</span>
          </article>
          <article className="sim-stat">
            <span className="sim-stat-icon occupancy">
              <Gauge size={18} aria-hidden="true" />
            </span>
            <strong>{occupancy}%</strong>
            <span>
              {tr(sim.occupancy)} · {state.current}/{SIM_CAPACITY}
            </span>
            <div className="sim-capacity" aria-hidden="true">
              <i style={{ width: `${occupancy}%` }} />
            </div>
          </article>
        </div>

        <div className="sim-controls" aria-label={tr(sim.controls)}>
          <button
            type="button"
            className="btn primary small"
            onClick={start}
            disabled={state.running}
          >
            <Play size={15} aria-hidden="true" />
            {tr(sim.start)}
          </button>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => setState((current) => ({ ...current, running: false }))}
            disabled={!state.running}
          >
            <Pause size={15} aria-hidden="true" />
            {tr(sim.pause)}
          </button>
          <button type="button" className="btn secondary small" onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" />
            {tr(sim.reset)}
          </button>
          <button
            type="button"
            className="btn secondary small"
            onClick={() =>
              setState((current) => ({
                ...current,
                direction: current.direction === 1 ? -1 : 1,
              }))
            }
          >
            <ArrowLeftRight size={15} aria-hidden="true" />
            {tr(sim.reverse)}
          </button>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => addEvent('ENTER')}
          >
            <Plus size={15} aria-hidden="true" />
            {tr(sim.enter)}
          </button>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => addEvent('EXIT')}
          >
            <Minus size={15} aria-hidden="true" />
            {tr(sim.exit)}
          </button>
          <button
            type="button"
            className={`btn secondary small ${randomOn ? 'is-active' : ''}`}
            aria-pressed={randomOn}
            onClick={() => setRandomOn((value) => !value)}
          >
            <Shuffle size={15} aria-hidden="true" />
            {tr(sim.random)}
          </button>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => void runDemo()}
          >
            <Activity size={15} aria-hidden="true" />
            {tr(sim.demo)}
          </button>
        </div>

        <div className="sim-grid">
          <article className="sim-card sim-route-card">
            <div className="sim-card-head">
              <h2>{tr(sim.route)}</h2>
              <span className="sim-progress-value">{Math.round(state.progress)}%</span>
            </div>
            <div className="sim-route" dir="ltr" aria-hidden="true">
              <div className="sim-route-line">
                <i style={{ width: `${state.progress}%` }} />
              </div>
              <span className="sim-station start">
                <MapPin size={15} />
                <b>{L(SIM_STATIONS[0].name, lang)}</b>
              </span>
              <span className="sim-station end">
                <MapPin size={15} />
                <b>{L(SIM_STATIONS[1].name, lang)}</b>
              </span>
              <span
                className="sim-bus-marker"
                style={{ left: busLeft }}
              >
                <Bus size={18} />
              </span>
            </div>
            <div className="sim-route-meta">
              <span>
                {tr(sim.nextStop)}: <b>{tr(nextStation.name)}</b>
              </span>
              <span>{status}</span>
            </div>

          </article>

          <article className="sim-card">
            <div className="sim-card-head">
              <h2>{tr(sim.busStatus)}</h2>
              <Wifi size={18} aria-hidden="true" />
            </div>
            <div className="sim-kv">
              <span>{tr(sim.gps)}</span>
              <b dir="ltr">
                {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </b>
            </div>
            <div className="sim-kv">
              <span>{tr(sim.position)}</span>
              <b>{Math.round(state.progress)}%</b>
            </div>
            <div className="sim-kv">
              <span>{tr(sim.nextStop)}</span>
              <b>{tr(nextStation.name)}</b>
            </div>
            <div className="sim-kv">
              <span>{tr(sim.capacity)}</span>
              <b>{SIM_CAPACITY}</b>
            </div>
          </article>
        </div>

        <article className="sim-card sim-activity">
          <div className="sim-card-head">
            <h2>{tr(sim.activity)}</h2>
            <Activity size={18} aria-hidden="true" />
          </div>
          <div className="sim-events" aria-live="polite">
            {state.events.length ? (
              state.events.map((event) => (
                <div
                  className={`sim-event ${event.type === 'ENTER' ? 'enter' : 'exit'}`}
                  key={event.id}
                >
                  <span className="sim-event-icon">
                    {event.type === 'ENTER' ? (
                      <ArrowUp size={15} aria-hidden="true" />
                    ) : (
                      <ArrowDown size={15} aria-hidden="true" />
                    )}
                  </span>
                  <b>{event.type === 'ENTER' ? tr(sim.enter) : tr(sim.exit)}</b>
                  <span>{event.sensor}</span>
                  <span className="sim-event-time">
                    {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    }).format(new Date(event.ts))}
                  </span>
                  <strong>{event.count}</strong>
                </div>
              ))
            ) : (
              <p className="note">{tr(sim.noEvents)}</p>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}

export default SimulationPage;
