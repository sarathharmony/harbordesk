export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface Booking {
  id: string;
  clientId: string;
  service: string;
  startsAt: string;
  durationMin: number;
  status: 'confirmed' | 'cancelled';
}

export interface Invoice {
  id: string;
  clientId: string;
  bookingId?: string;
  amountCents: number;
  status: 'draft' | 'sent' | 'paid';
  dueAt: string;
}

export interface StudioServiceOffering {
  id: string;
  name: string;
  minutes: number;
  priceCents: number;
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Request failed (${res.status}): ${text || res.statusText}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export async function fetchClients(): Promise<Client[]> {
  return handle(await fetch('/api/clients'));
}

export async function createClient(body: {
  name: string;
  email: string;
  phone?: string;
}): Promise<Client> {
  return handle(
    await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

export async function fetchBookings(): Promise<Booking[]> {
  return handle(await fetch('/api/bookings'));
}

export async function createBooking(body: {
  clientId: string;
  service: string;
  startsAt: string;
}): Promise<Booking> {
  return handle(
    await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

export async function cancelBooking(id: string): Promise<Booking> {
  return handle(await fetch(`/api/bookings/${id}/cancel`, { method: 'PATCH' }));
}

export async function fetchInvoices(): Promise<Invoice[]> {
  return handle(await fetch('/api/invoices'));
}

export async function markInvoicePaid(id: string): Promise<Invoice> {
  return handle(await fetch(`/api/invoices/${id}/paid`, { method: 'PATCH' }));
}

export async function fetchPublicStudio(): Promise<{
  name: string;
  tagline: string;
  services: StudioServiceOffering[];
}> {
  return handle(await fetch('/api/public/studio'));
}

export async function publicBook(body: {
  name: string;
  email: string;
  phone?: string;
  service: string;
  startsAt: string;
}): Promise<{ client: Client; booking: Booking; invoice: Invoice }> {
  return handle(
    await fetch('/api/public/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

export function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function when(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
