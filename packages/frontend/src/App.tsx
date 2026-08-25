import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Booking,
  cancelBooking,
  Client,
  createBooking,
  createClient,
  fetchBookings,
  fetchClients,
  fetchInvoices,
  fetchPublicStudio,
  Invoice,
  markInvoicePaid,
  money,
  publicBook,
  StudioServiceOffering,
  when,
} from './api';

type Tab = 'desk' | 'bookings' | 'invoices' | 'public';

function tabFromHash(): Tab {
  const h = window.location.hash.replace('#', '');
  if (h === 'book' || h === 'public') return 'public';
  if (h === 'bookings' || h === 'invoices') return h;
  return 'desk';
}

export function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [clients, setClients] = useState<Client[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [services, setServices] = useState<StudioServiceOffering[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const clientById = useMemo(() => {
    const map = new Map<string, Client>();
    for (const c of clients) map.set(c.id, c);
    return map;
  }, [clients]);

  async function load() {
    try {
      setError(null);
      const [c, b, i, pub] = await Promise.all([
        fetchClients(),
        fetchBookings(),
        fetchInvoices(),
        fetchPublicStudio(),
      ]);
      setClients(c);
      setBookings(b);
      setInvoices(i);
      setServices(pub.services);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load HarborDesk');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function go(next: Tab) {
    setTab(next);
    window.location.hash = next === 'desk' ? '' : next === 'public' ? 'book' : next;
  }

  return (
    <main className="app">
      <header className="app__header">
        <p className="app__eyebrow">Independent studios</p>
        <h1>HarborDesk</h1>
        <p className="app__subtitle">Book clients. Send invoices. Share a public booking page.</p>
      </header>

      <nav className="tabs" aria-label="HarborDesk">
        {([
          ['desk', 'Clients'],
          ['bookings', 'Bookings'],
          ['invoices', 'Invoices'],
          ['public', 'Public page'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'tabs__btn tabs__btn--on' : 'tabs__btn'}
            onClick={() => go(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {error && <p className="app__error">{error}</p>}
      {loading ? (
        <p className="app__muted">Loading studio…</p>
      ) : tab === 'desk' ? (
        <ClientsPane
          clients={clients}
          onCreated={(c) => setClients((prev) => [c, ...prev])}
          onError={setError}
        />
      ) : tab === 'bookings' ? (
        <BookingsPane
          clients={clients}
          bookings={bookings}
          services={services}
          clientById={clientById}
          onCreated={(b) => setBookings((prev) => [b, ...prev])}
          onUpdated={(b) =>
            setBookings((prev) => prev.map((x) => (x.id === b.id ? b : x)))
          }
          onError={setError}
        />
      ) : tab === 'invoices' ? (
        <InvoicesPane
          invoices={invoices}
          clientById={clientById}
          onUpdated={(inv) =>
            setInvoices((prev) => prev.map((x) => (x.id === inv.id ? inv : x)))
          }
          onError={setError}
        />
      ) : (
        <PublicPane services={services} onError={setError} onBooked={load} />
      )}

      <footer className="app__footer">HarborDesk — booking and invoicing for independent studios.</footer>
    </main>
  );
}

function ClientsPane({
  clients,
  onCreated,
  onError,
}: {
  clients: Client[];
  onCreated: (c: Client) => void;
  onError: (m: string | null) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      onError(null);
      onCreated(await createClient({ name, email, phone }));
      setName('');
      setEmail('');
      setPhone('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not add client');
    }
  }

  return (
    <section>
      <form className="stack-form" onSubmit={onSubmit}>
        <input required placeholder="Client name" value={name} onChange={(e) => setName(e.target.value)} />
        <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button type="submit">Add client</button>
      </form>
      {clients.length === 0 ? (
        <p className="app__muted">No clients yet.</p>
      ) : (
        <ul className="card-list">
          {clients.map((c) => (
            <li key={c.id} className="card">
              <strong>{c.name}</strong>
              <span>{c.email}</span>
              {c.phone && <span className="muted">{c.phone}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BookingsPane({
  clients,
  bookings,
  services,
  clientById,
  onCreated,
  onUpdated,
  onError,
}: {
  clients: Client[];
  bookings: Booking[];
  services: StudioServiceOffering[];
  clientById: Map<string, Client>;
  onCreated: (b: Booking) => void;
  onUpdated: (b: Booking) => void;
  onError: (m: string | null) => void;
}) {
  const [clientId, setClientId] = useState(clients[0]?.id ?? '');
  const [service, setService] = useState(services[0]?.name ?? '');
  const [startsAt, setStartsAt] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientId || !startsAt) return;
    try {
      onError(null);
      onCreated(await createBooking({ clientId, service, startsAt: new Date(startsAt).toISOString() }));
      setStartsAt('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not book');
    }
  }

  return (
    <section>
      <form className="stack-form" onSubmit={onSubmit}>
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} required>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={service} onChange={(e) => setService(e.target.value)}>
          {services.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name} · {money(s.priceCents)}
            </option>
          ))}
        </select>
        <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        <button type="submit">Book session</button>
      </form>
      <ul className="card-list">
        {bookings.map((b) => (
          <li key={b.id} className="card">
            <strong>{b.service}</strong>
            <span>{clientById.get(b.clientId)?.name ?? 'Client'}</span>
            <span className="muted">{when(b.startsAt)} · {b.durationMin} min</span>
            <span className={b.status === 'cancelled' ? 'pill pill--warn' : 'pill'}>{b.status}</span>
            {b.status === 'confirmed' && (
              <button
                type="button"
                className="linkish"
                onClick={() => cancelBooking(b.id).then(onUpdated).catch((e) => onError(String(e)))}
              >
                Cancel
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function InvoicesPane({
  invoices,
  clientById,
  onUpdated,
  onError,
}: {
  invoices: Invoice[];
  clientById: Map<string, Client>;
  onUpdated: (i: Invoice) => void;
  onError: (m: string | null) => void;
}) {
  return (
    <section>
      <ul className="card-list">
        {invoices.map((inv) => (
          <li key={inv.id} className="card">
            <strong>{money(inv.amountCents)}</strong>
            <span>{clientById.get(inv.clientId)?.name ?? 'Client'}</span>
            <span className="muted">Due {when(inv.dueAt)}</span>
            <span className={inv.status === 'paid' ? 'pill pill--ok' : 'pill'}>{inv.status}</span>
            {inv.status !== 'paid' && (
              <button
                type="button"
                className="linkish"
                onClick={() => markInvoicePaid(inv.id).then(onUpdated).catch((e) => onError(String(e)))}
              >
                Mark paid
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PublicPane({
  services,
  onError,
  onBooked,
}: {
  services: StudioServiceOffering[];
  onError: (m: string | null) => void;
  onBooked: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(services[0]?.id ?? '');
  const [startsAt, setStartsAt] = useState('');
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      onError(null);
      await publicBook({
        name,
        email,
        phone,
        service,
        startsAt: new Date(startsAt).toISOString(),
      });
      setDone(true);
      onBooked();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Booking failed');
    }
  }

  if (done) {
    return (
      <p className="app__muted">
        Booked. An invoice was created automatically. Share this page as <code>#book</code>.
      </p>
    );
  }

  return (
    <section>
      <p className="lede">This is the public booking page customers see. Share <code>#book</code>.</p>
      <form className="stack-form" onSubmit={onSubmit}>
        <input required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <select value={service} onChange={(e) => setService(e.target.value)}>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.minutes} min · {money(s.priceCents)}
            </option>
          ))}
        </select>
        <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        <button type="submit">Request session</button>
      </form>
    </section>
  );
}
