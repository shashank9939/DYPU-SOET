import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown,
  CircleHelp, Clock3, Compass, Download, ExternalLink, Flame, MapPin, Plus, RefreshCw,
  Search, Sparkles, TicketCheck, Users, X,
} from 'lucide-react';
import { api, API_BASE, capacityOf, filledOf, idOf, statusOf, titleOf } from './api.js';

const people = {
  student: [
    { id: 'usr_9f8a12d4', name: 'Maya Chen', email: 'maya.chen@uni.edu' },
    { id: 'usr_3c4d71b0', name: 'Liam Okafor', email: 'liam.okafor@uni.edu' },
    { id: 'usr_7e2b44f9', name: 'Priya Nair', email: 'priya.nair@uni.edu' },
  ],
  organizer: [{ id: 'usr_4b1e88a2', name: 'Jordan Ellis', email: 'jordan.ellis@uni.edu' }],
  admin: [{ id: 'usr_0d7c55e9', name: 'Dean Patel', email: 'dean.patel@uni.edu' }],
};

const initialPerson = { student: people.student[0], organizer: people.organizer[0], admin: people.admin[0] };
const eventCover = (index = 0) => [
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85',
][index % 4];

function App() {
  const [page, setPage] = useState('discover');
  const [role, setRole] = useState('student');
  const [person, setPerson] = useState(initialPerson.student);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(true);
  const [eventsError, setEventsError] = useState('');
  const [regsError, setRegsError] = useState('');
  const [toast, setToast] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busyIds, setBusyIds] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All events');
  const [rosterEvent, setRosterEvent] = useState(null);
  const [roster, setRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    setEventsError('');
    try { setEvents(await api.getEvents()); }
    catch (error) { setEventsError(error.message); }
    finally { setLoadingEvents(false); }
  }, []);

  const loadRegistrations = useCallback(async () => {
    setLoadingRegs(true);
    setRegsError('');
    try { setRegistrations(await api.getMyRegistrations(person.id)); }
    catch (error) { setRegsError(error.message); }
    finally { setLoadingRegs(false); }
  }, [person.id]);

  useEffect(() => { loadEvents(); }, [loadEvents]);
  useEffect(() => { loadRegistrations(); }, [loadRegistrations]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredEvents = useMemo(() => events.filter((event) => {
    const needle = query.trim().toLowerCase();
    const haystack = [titleOf(event), event?.description, event?.location, event?.category].filter(Boolean).join(' ').toLowerCase();
    const matchesQuery = !needle || haystack.includes(needle);
    const matchesFilter = filter === 'All events' ||
      (filter === 'Filling fast' && capacityOf(event) > 0 && filledOf(event) / capacityOf(event) >= 0.75) ||
      String(event?.category || '').toLowerCase() === filter.toLowerCase();
    return matchesQuery && matchesFilter;
  }), [events, query, filter]);

  const changeRole = (nextRole) => {
    setRole(nextRole);
    setPerson(initialPerson[nextRole]);
    setPage(nextRole === 'organizer' ? 'organizer' : nextRole === 'admin' ? 'reports' : 'discover');
  };

  const openDetails = async (event) => {
    setSelectedEvent(event);
    const eventId = idOf(event);
    if (!eventId) return;
    setDetailLoading(true);
    try { setSelectedEvent(await api.getEvent(eventId)); }
    catch (error) { setToast({ type: 'error', title: 'Could not load event', body: error.message }); }
    finally { setDetailLoading(false); }
  };

  const registerFor = async (event) => {
    const eventId = idOf(event);
    if (!eventId) return;
    setBusyIds((items) => [...items, eventId]);
    try {
      await api.register(eventId, person.id);
      setToast({ type: 'success', title: 'Seat reserved', body: `You’re registered for ${titleOf(event)}.` });
      await Promise.all([loadEvents(), loadRegistrations()]);
    } catch (error) {
      setToast({ type: 'error', title: 'Registration not completed', body: error.message });
    } finally { setBusyIds((items) => items.filter((id) => id !== eventId)); }
  };

  const openRoster = async (event) => {
    setRosterEvent(event);
    setRoster([]);
    setRosterError('');
    setRosterLoading(true);
    try { setRoster(await api.getEventRegistrations(idOf(event), person.id)); }
    catch (error) { setRosterError(error.message); }
    finally { setRosterLoading(false); }
  };

  const createEvent = async (eventData) => {
    try {
      await api.createEvent({ ...eventData, organizer_id: person.id });
      setToast({ type: 'success', title: 'Event created', body: 'Your event is now available in the campus feed.' });
      await loadEvents();
    } catch (error) { setToast({ type: 'error', title: 'Event was not created', body: error.message }); }
  };

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#discover" onClick={(e) => { e.preventDefault(); setPage('discover'); }}>
        <span className="brand-mark"><Activity size={20} strokeWidth={2.7} /></span><span>quadpulse</span>
      </a>
      <nav className="main-nav" aria-label="Primary navigation">
        <button className={page === 'discover' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('discover')}><Compass size={16} />Discover</button>
        <button className={page === 'organizer' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('organizer')}><CalendarDays size={16} />Organizer studio</button>
        <button className={page === 'reports' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('reports')}><Activity size={16} />Reports</button>
      </nav>
      <div className="user-controls">
        <label className="select-wrap"><span className="sr-only">View as</span><select value={role} onChange={(e) => changeRole(e.target.value)} aria-label="Choose demo role">
          <option value="student">Student view</option><option value="organizer">Organizer view</option><option value="admin">Admin view</option>
        </select><ChevronDown size={14} /></label>
        <label className="select-wrap user-select"><span className="avatar">{person.name.split(' ').map((part) => part[0]).join('')}</span><span className="sr-only">Demo user</span><select value={person.id} onChange={(e) => setPerson(people[role].find((item) => item.id === e.target.value))} aria-label="Choose demo user">
          {people[role].map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select><ChevronDown size={14} /></label>
      </div>
    </header>

    <main className="page-content">
      {page === 'discover' && <DiscoverPage events={filteredEvents} allEvents={events} registrations={registrations} loading={loadingEvents} loadingRegs={loadingRegs} eventsError={eventsError} regsError={regsError} onRetry={loadEvents} onRetryRegs={loadRegistrations} onDetails={openDetails} onRegister={registerFor} busyIds={busyIds} person={person} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} />}
      {page === 'organizer' && <OrganizerPage events={events} loading={loadingEvents} error={eventsError} onRetry={loadEvents} onCreate={createEvent} onRoster={openRoster} busy={busyIds.length > 0} organizerId={person.id} />}
      {page === 'reports' && <ReportsPage events={events} registrations={registrations} loading={loadingEvents} error={eventsError} onRetry={loadEvents} />}
    </main>

    {selectedEvent && <EventDialog event={selectedEvent} loading={detailLoading} onClose={() => setSelectedEvent(null)} onRegister={registerFor} busy={busyIds.includes(idOf(selectedEvent))} />}
    {rosterEvent && <RosterDialog event={rosterEvent} people={roster} loading={rosterLoading} error={rosterError} onClose={() => setRosterEvent(null)} />}
    {toast && <div className={`toast ${toast.type}`} role="status"><span className="toast-icon">{toast.type === 'success' ? <Check size={18} /> : <CircleHelp size={18} />}</span><span><strong>{toast.title}</strong><small>{toast.body}</small></span><button className="icon-btn" onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={16} /></button></div>}
  </div>;
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function DiscoverPage({ events, allEvents, registrations, loading, loadingRegs, eventsError, regsError, onRetry, onRetryRegs, onDetails, onRegister, busyIds, person, query, setQuery, filter, setFilter }) {
  const featured = events[0];
  const regEventIds = new Set(registrations.map((reg) => reg.event_id ?? reg.event?.id ?? reg.event?.event_id));
  return <>
    <PageHeading eyebrow="Your campus, in motion" title="Find your next thing." description="Meet people, learn something new, and make the most of campus life." action={<div className="api-pill"><span className="pulse-dot" />Live campus feed <span className="api-route">GET /api/events</span></div>} />
    <div className="discover-grid">
      <aside className="side-column">
        <section className="streak-card"><div className="streak-top"><span className="eyebrow">Your campus streak</span><span className="fire-icon"><Flame size={19} fill="currentColor" /></span></div><h2>4 weeks in a row</h2><p>You’re building a great campus rhythm. One more event this week keeps it going.</p><div className="goal-line"><span>This month</span><b>3 <i>/ 4 events</i></b></div><div className="progress"><i style={{ width: '75%' }} /></div><div className="week-dots"><span className="done" /><span className="done" /><span className="done" /><span /></div></section>
        <section className="panel registrations-panel"><div className="section-title"><div><h2>Your registrations</h2><span className="api-route">GET /api/me/registrations</span></div><span className="count-badge">{loadingRegs ? '…' : registrations.length}</span></div>
          {regsError ? <InlineError message={regsError} onRetry={onRetryRegs} compact /> : loadingRegs ? <div className="skeleton-list"><i /><i /></div> : registrations.length ? <div className="registration-list">{registrations.slice(0, 4).map((reg, index) => <RegistrationCard key={reg.id ?? reg.registration_id ?? index} item={reg} index={index} />)}</div> : <Empty message="Your next campus story starts here." />}
        </section>
        <div className="tip-card"><Sparkles size={18} /><div><b>A little nudge</b><p>Try a new category this week. You might find your people in a room you’ve never been in.</p></div></div>
      </aside>
      <section className="feed-column">
        {featured && !loading && <FeaturedEvent event={featured} onDetails={onDetails} onRegister={onRegister} busy={busyIds.includes(idOf(featured))} registered={regEventIds.has(idOf(featured))} />}
        <div className="feed-toolbar"><div><span className="eyebrow">The lineup</span><h2>Events for you <span className="muted-count">{loading ? '—' : events.length}</span></h2></div><label className="search-box"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search campus events" aria-label="Search events" />{query && <button className="icon-btn" onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button>}</label></div>
        <div className="filters">{['All events', 'Filling fast', 'Technology', 'Arts & culture', 'Community'].map((item) => <button key={item} className={filter === item ? 'filter active' : 'filter'} onClick={() => setFilter(item)}>{item}</button>)}</div>
        {eventsError ? <InlineError message={eventsError} onRetry={onRetry} /> : loading ? <div className="event-grid">{[1, 2, 3].map((n) => <div className="event-skeleton" key={n}><i /><span /><span /></div>)}</div> : events.length === 0 ? <Empty message={allEvents.length ? 'No events match those filters. Try another search.' : 'There are no events to show right now.'} /> : <div className="event-grid">{events.filter((e) => idOf(e) !== idOf(featured)).map((event, index) => <EventCard key={idOf(event) || index} event={event} index={index + 1} registered={regEventIds.has(idOf(event))} busy={busyIds.includes(idOf(event))} onDetails={onDetails} onRegister={onRegister} />)}</div>}
        <div className="feed-footnote"><span className="pulse-dot" />Showing live event data from <code>{API_BASE}</code></div>
      </section>
    </div>
  </>;
}

function FeaturedEvent({ event, onDetails, onRegister, busy, registered }) {
  const filled = filledOf(event); const capacity = capacityOf(event); const pct = capacity ? Math.min(100, Math.round(filled / capacity * 100)) : 0;
  return <article className="featured-card"><div className="featured-image" style={{ backgroundImage: `url('${event.image_url || event.image || eventCover(0)}')` }}><span className="image-tag"><Sparkles size={14} />Editor's pick</span><span className="image-index">01 <i>/ CAMPUS</i></span></div><div className="featured-info"><div className="event-meta"><span className="category-tag">{event.category || 'Campus life'}</span><span className={`status-tag ${String(statusOf(event)).toLowerCase()}`}>{statusOf(event)}</span></div><h2>{titleOf(event)}</h2><p className="event-description">{event.description || 'A chance to get together, learn something new, and make this semester count.'}</p><div className="event-details"><span><CalendarDays size={15} />{formatDate(event.starts_at || event.event_date || event.date)}</span><span><MapPin size={15} />{event.location || 'Campus venue'}</span></div><div className="capacity-row"><span>Seats claimed</span><b>{capacity ? `${filled} / ${capacity}` : `${filled} registered`}</b></div><div className="progress capacity"><i style={{ width: `${pct}%` }} /></div><div className="featured-actions"><button className="button primary" onClick={() => onRegister(event)} disabled={busy || registered || (capacity > 0 && filled >= capacity)}>{registered ? <><Check size={16} />You’re going</> : busy ? 'Reserving…' : <><TicketCheck size={17} />Reserve a spot</>}</button><button className="button text-button" onClick={() => onDetails(event)}>Event details <ArrowRight size={16} /></button></div><span className="event-id">{idOf(event)}</span></div></article>;
}

function EventCard({ event, index, registered, busy, onDetails, onRegister }) {
  const filled = filledOf(event); const capacity = capacityOf(event); const pct = capacity ? Math.min(100, Math.round(filled / capacity * 100)) : 0;
  return <article className="event-card"><button className="event-card-image" style={{ backgroundImage: `url('${event.image_url || event.image || eventCover(index)}')` }} onClick={() => onDetails(event)} aria-label={`View ${titleOf(event)}`}><span>{event.category || 'Campus life'}</span><span className="image-open"><ArrowUpRight size={17} /></span></button><div className="event-card-body"><div className="event-card-top"><span className="event-date">{formatDate(event.starts_at || event.event_date || event.date, true)}</span><span className={`status-dot ${String(statusOf(event)).toLowerCase()}`} /></div><button className="title-button" onClick={() => onDetails(event)}><h3>{titleOf(event)}</h3></button><div className="event-details compact"><span><MapPin size={14} />{event.location || 'Campus venue'}</span></div><div className="card-bottom"><span>{capacity ? `${filled} / ${capacity} seats` : `${filled} registered`}</span><button className={registered ? 'round-action registered' : 'round-action'} onClick={() => onRegister(event)} disabled={busy || registered || (capacity > 0 && filled >= capacity)} aria-label={registered ? 'Registered' : 'Reserve a spot'}>{registered ? <Check size={16} /> : busy ? '…' : <ArrowRight size={16} />}</button></div><div className="progress thin"><i style={{ width: `${pct}%` }} /></div></div></article>;
}

function RegistrationCard({ item, index }) {
  const event = item.event || item;
  const name = titleOf(event);
  return <article className="registration-card"><span className={`reg-symbol reg-${index}`}><TicketCheck size={16} /></span><div className="reg-copy"><b>{name}</b><span>{formatDate(item.created_at || item.registered_at || event.starts_at || event.date, true)}</span></div><span className="confirmed"><Check size={12} />Confirmed</span></article>;
}

function OrganizerPage({ events, loading, error, onRetry, onCreate, onRoster, busy, organizerId }) {
  const [title, setTitle] = useState(''); const [capacity, setCapacity] = useState(60); const [status, setStatus] = useState('open'); const [saving, setSaving] = useState(false);
  const hosted = events.filter((event) => (event.organizer_id ?? event.owner_id) === organizerId);
  const submit = async (e) => { e.preventDefault(); if (!title.trim()) return; setSaving(true); await onCreate({ title: title.trim(), capacity: Number(capacity), status }); setSaving(false); setTitle(''); };
  return <>
    <PageHeading eyebrow="Make it happen" title="Organizer studio" description="Create campus moments and see who’s coming along." action={<div className="api-pill"><span className="pulse-dot" />Connected to <span className="api-route">GET /api/events</span></div>} />
    <div className="organizer-grid">
      <section className="panel create-panel"><div className="panel-heading"><span className="panel-icon"><Plus size={18} /></span><div><h2>Create an event</h2><p>Share something worth showing up for.</p></div></div><form className="create-form" onSubmit={submit}><label>Event title<input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Autonomous Drone Demo Day" /></label><div className="form-row"><label>Seat capacity<input type="number" min="1" max="1000" value={capacity} onChange={(e) => setCapacity(e.target.value)} required /></label><label>Visibility<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="open">Open</option><option value="draft">Draft</option></select></label></div><button className="button primary full" disabled={saving || busy}>{saving ? 'Publishing…' : <><Plus size={16} />Publish event</>}</button><small className="form-note">Posted to <code>POST /api/events</code> for organizer <code>{organizerId}</code>.</small></form></section>
      <section className="panel hosted-panel"><div className="section-title"><div><span className="eyebrow">Your work</span><h2>Hosted events</h2></div><span className="count-badge">{loading ? '…' : hosted.length}</span></div><p className="panel-subtitle">Events linked to your organizer ID.</p>{error ? <InlineError message={error} onRetry={onRetry} compact /> : loading ? <div className="skeleton-list"><i /><i /></div> : hosted.length ? <div className="hosted-list">{hosted.map((event, index) => <div className="hosted-card" key={idOf(event) || index}><div className="hosted-art" style={{ backgroundImage: `url('${event.image_url || eventCover(index + 1)}')` }} /><div className="hosted-copy"><span className="event-id">{idOf(event)}</span><span className={`status-tag ${String(statusOf(event)).toLowerCase()}`}>{statusOf(event)}</span><h3>{titleOf(event)}</h3><span>{filledOf(event)} / {capacityOf(event) || '—'} registered</span></div><button className="button outline small" onClick={() => onRoster(event)}><Users size={15} />Attendees</button></div>)}</div> : <Empty message="Your hosted events will appear here." />}</section>
    </div>
    <section className="panel roster-intro"><div className="roster-bubble"><Users size={19} /></div><div><h2>Keep a pulse on your guests</h2><p>Open an event’s attendee list to see the registrations tied to your organizer account.</p></div><span className="api-route">GET /api/events/{'{id}'}/registrations</span></section>
  </>;
}

function ReportsPage({ events, registrations, loading, error, onRetry }) {
  const totalCapacity = events.reduce((sum, event) => sum + capacityOf(event), 0);
  const seatsFilled = events.reduce((sum, event) => sum + filledOf(event), 0);
  const fillRate = totalCapacity ? Math.round(seatsFilled / totalCapacity * 100) : 0;
  const topEvents = [...events].sort((a, b) => (capacityOf(b) ? filledOf(b) / capacityOf(b) : 0) - (capacityOf(a) ? filledOf(a) / capacityOf(a) : 0)).slice(0, 5);
  return <>
    <PageHeading eyebrow="A clearer campus picture" title="Event reports" description="A live snapshot of event activity and seat capacity across campus." action={<button className="button outline" onClick={onRetry} disabled={loading}><RefreshCw size={15} />Refresh data</button>} />
    {error && <InlineError message={error} onRetry={onRetry} />}
    <div className="stats-grid">
      <StatCard icon={<CalendarDays size={18} />} label="Campus events" value={loading ? '—' : events.length} note="Events in the live feed" />
      <StatCard icon={<TicketCheck size={18} />} label="Registrations" value={loading ? '—' : (seatsFilled || registrations.length)} note="Across current events" tone="orange" />
      <StatCard icon={<Activity size={18} />} label="Average capacity" value={loading ? '—' : `${fillRate}%`} note={`${seatsFilled} of ${totalCapacity} seats claimed`} tone="green" />
      <StatCard icon={<Users size={18} />} label="Open events" value={loading ? '—' : events.filter((event) => String(statusOf(event)).toLowerCase() === 'open').length} note="Available for registration" tone="violet" />
    </div>
    <div className="reports-grid"><section className="panel utilization-panel"><div className="section-title"><div><span className="eyebrow">Capacity overview</span><h2>Events filling up</h2></div><span className="live-label"><span className="pulse-dot" />Live</span></div>{loading ? <div className="skeleton-list"><i /><i /><i /></div> : topEvents.length ? <div className="util-list">{topEvents.map((event, index) => { const cap = capacityOf(event); const used = filledOf(event); const pct = cap ? Math.min(100, Math.round(used / cap * 100)) : 0; return <div className="util-row" key={idOf(event) || index}><div className="util-heading"><div><span className="util-number">0{index + 1}</span><b>{titleOf(event)}</b></div><span>{cap ? `${used} / ${cap}` : `${used} registered`} <i>({pct}%)</i></span></div><div className="progress"><i style={{ width: `${pct}%` }} /></div></div>; })}</div> : <Empty message="Capacity insights will appear as events are published." />}</section>
      <section className="panel insights-panel"><div className="section-title"><div><span className="eyebrow">At a glance</span><h2>Campus pulse</h2></div><Sparkles size={18} className="spark-icon" /></div><div className="pulse-score"><strong>{loading ? '—' : events.length ? fillRate : '0'}<span>{events.length ? '%' : ''}</span></strong><div><b>Seat utilization</b><small>Across all event capacity</small></div></div><div className="insight-stat"><span>Available seats</span><b>{loading ? '—' : Math.max(0, totalCapacity - seatsFilled)}</b></div><div className="insight-stat"><span>Avg. event capacity</span><b>{loading || !events.length ? '—' : Math.round(totalCapacity / events.length)}</b></div><div className="insight-caption"><ArrowUpRight size={15} />This view updates with the campus event feed.</div></section></div>
    <section className="panel audit-panel"><div className="section-title"><div><span className="eyebrow">Browse the data</span><h2>Event capacity audit</h2></div><span className="api-route">GET /api/events</span></div><div className="table-wrap"><table><thead><tr><th>Event</th><th>Organizer</th><th>Seat count</th><th>Fill</th><th>Status</th></tr></thead><tbody>{events.map((event, index) => { const cap = capacityOf(event); const used = filledOf(event); return <tr key={idOf(event) || index}><td><div className="table-event"><span className="table-thumb" style={{ backgroundImage: `url('${event.image_url || eventCover(index)}')` }} /><div><b>{titleOf(event)}</b><small>{idOf(event)}</small></div></div></td><td className="mono">{event.organizer_id || event.owner_id || '—'}</td><td className="mono">{used} / {cap || '—'}</td><td><span className="table-fill">{cap ? `${Math.min(100, Math.round(used / cap * 100))}%` : '—'}</span></td><td><span className={`status-tag ${String(statusOf(event)).toLowerCase()}`}>{statusOf(event)}</span></td></tr>; })}</tbody></table>{!loading && events.length === 0 && !error && <Empty message="There are no events to report yet." />}</div></section>
  </>;
}

function StatCard({ icon, label, value, note, tone = 'blue' }) { return <article className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></article>; }

function EventDialog({ event, loading, onClose, onRegister, busy }) {
  const cap = capacityOf(event); const filled = filledOf(event);
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal event-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button><div className="modal-image" style={{ backgroundImage: `url('${event.image_url || event.image || eventCover(0)}')` }} /><div className="modal-content"><span className="api-route">GET /api/events/{idOf(event)}</span><div className="event-meta"><span className="category-tag">{event.category || 'Campus life'}</span><span className={`status-tag ${String(statusOf(event)).toLowerCase()}`}>{statusOf(event)}</span></div><h2 id="modal-title">{titleOf(event)}</h2>{loading && <div className="loading-note"><RefreshCw size={14} className="spin" />Refreshing event details…</div>}<p>{event.description || 'Join your campus community for a memorable event.'}</p><div className="modal-facts"><span><CalendarDays size={16} />{formatDate(event.starts_at || event.event_date || event.date)}</span><span><Clock3 size={16} />{event.time || formatTime(event.starts_at)}</span><span><MapPin size={16} />{event.location || 'Campus venue'}</span><span><Users size={16} />{cap ? `${filled} of ${cap} seats claimed` : `${filled} registered`}</span></div><div className="capacity-row"><span>Seat availability</span><b>{cap ? Math.max(0, cap - filled) : '—'} remaining</b></div><div className="progress"><i style={{ width: `${cap ? Math.min(100, filled / cap * 100) : 0}%` }} /></div><div className="modal-actions"><button className="button primary" onClick={() => onRegister(event)} disabled={busy || (cap > 0 && filled >= cap)}>{busy ? 'Reserving…' : <><TicketCheck size={17} />Reserve a spot</>}</button><span>POST /api/registrations</span></div></div></section></div>;
}

function RosterDialog({ event, people: attendees, loading, error, onClose }) {
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal roster-modal" role="dialog" aria-modal="true" aria-labelledby="roster-title"><div className="roster-modal-head"><div><span className="api-route">GET /api/events/{idOf(event)}/registrations</span><h2 id="roster-title">Attendees</h2><p>{titleOf(event)}</p></div><button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{error ? <InlineError message={error} onRetry={() => {}} compact /> : loading ? <div className="skeleton-list"><i /><i /><i /></div> : attendees.length ? <div className="attendee-list">{attendees.map((person, index) => <div className="attendee-row" key={person.id ?? person.user_id ?? index}><span className="attendee-avatar">{String(person.name || person.email || person.user_id || 'U').slice(0, 1).toUpperCase()}</span><div><b>{person.name || person.full_name || person.email || person.user_id || 'Campus attendee'}</b><small>{person.email || person.role || 'Registered guest'}</small></div><span className="confirmed"><Check size={12} />Registered</span></div>)}</div> : <Empty message="No registrations have come in for this event yet." />}</section></div>;
}

function InlineError({ message, onRetry, compact = false }) { return <div className={`error-state ${compact ? 'compact' : ''}`}><span className="error-symbol"><CircleHelp size={18} /></span><div><b>We couldn’t load this data</b><p>{message}</p>{onRetry && <button className="button outline small" onClick={onRetry}><RefreshCw size={14} />Try again</button>}</div></div>; }
function Empty({ message }) { return <div className="empty-state"><span><Compass size={20} /></span><p>{message}</p></div>; }
function formatDate(value, short = false) { if (!value) return 'Date to be announced'; const date = new Date(value); if (Number.isNaN(date.getTime())) return String(value); return new Intl.DateTimeFormat('en', { month: short ? 'short' : 'long', day: 'numeric', ...(short ? {} : { year: 'numeric' }) }).format(date); }
function formatTime(value) { if (!value) return 'Time to be announced'; const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date); }

export default App;
