import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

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

const SERVICES = [
  { id: 'session', name: 'Studio session', minutes: 60, priceCents: 12000 },
  { id: 'mix', name: 'Mix review', minutes: 45, priceCents: 8500 },
  { id: 'rehearsal', name: 'Rehearsal block', minutes: 90, priceCents: 15000 },
];

@Injectable()
export class StudioService {
  private readonly clients: Client[] = [
    {
      id: randomUUID(),
      name: 'Maya Chen',
      email: 'maya@example.com',
      phone: '555-0101',
    },
    {
      id: randomUUID(),
      name: 'Jordan Hale',
      email: 'jordan@example.com',
      phone: '555-0144',
    },
  ];

  private readonly bookings: Booking[] = [];
  private readonly invoices: Invoice[] = [];

  constructor() {
    const first = this.clients[0];
    const booking: Booking = {
      id: randomUUID(),
      clientId: first.id,
      service: SERVICES[0].name,
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      durationMin: SERVICES[0].minutes,
      status: 'confirmed',
    };
    this.bookings.push(booking);
    this.invoices.push({
      id: randomUUID(),
      clientId: first.id,
      bookingId: booking.id,
      amountCents: SERVICES[0].priceCents,
      status: 'sent',
      dueAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
  }

  listServices() {
    return SERVICES;
  }

  listClients(): Client[] {
    return this.clients;
  }

  createClient(data: { name: string; email: string; phone?: string }): Client {
    const client: Client = {
      id: randomUUID(),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phone: (data.phone ?? '').trim(),
    };
    this.clients.unshift(client);
    return client;
  }

  findOrCreateClient(data: { name: string; email: string; phone?: string }): Client {
    const email = data.email.trim().toLowerCase();
    const existing = this.clients.find((c) => c.email === email);
    if (existing) return existing;
    return this.createClient(data);
  }

  listBookings(): Booking[] {
    return this.bookings;
  }

  createBooking(data: {
    clientId: string;
    service: string;
    startsAt: string;
    durationMin?: number;
  }): Booking {
    const client = this.clients.find((c) => c.id === data.clientId);
    if (!client) throw new NotFoundException('Client not found');
    const svc = SERVICES.find((s) => s.name === data.service) ?? SERVICES[0];
    const booking: Booking = {
      id: randomUUID(),
      clientId: client.id,
      service: svc.name,
      startsAt: data.startsAt,
      durationMin: data.durationMin ?? svc.minutes,
      status: 'confirmed',
    };
    this.bookings.unshift(booking);
    return booking;
  }

  cancelBooking(id: string): Booking {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) throw new NotFoundException('Booking not found');
    booking.status = 'cancelled';
    return booking;
  }

  listInvoices(): Invoice[] {
    return this.invoices;
  }

  createInvoice(data: {
    clientId: string;
    amountCents: number;
    bookingId?: string;
    dueAt?: string;
  }): Invoice {
    const client = this.clients.find((c) => c.id === data.clientId);
    if (!client) throw new NotFoundException('Client not found');
    const invoice: Invoice = {
      id: randomUUID(),
      clientId: client.id,
      bookingId: data.bookingId,
      amountCents: data.amountCents,
      status: 'sent',
      dueAt: data.dueAt ?? new Date(Date.now() + 14 * 86400000).toISOString(),
    };
    this.invoices.unshift(invoice);
    return invoice;
  }

  markInvoicePaid(id: string): Invoice {
    const invoice = this.invoices.find((i) => i.id === id);
    if (!invoice) throw new NotFoundException('Invoice not found');
    invoice.status = 'paid';
    return invoice;
  }

  publicBook(data: {
    name: string;
    email: string;
    phone?: string;
    service: string;
    startsAt: string;
  }): { client: Client; booking: Booking; invoice: Invoice } {
    const client = this.findOrCreateClient(data);
    const svc = SERVICES.find((s) => s.id === data.service || s.name === data.service) ?? SERVICES[0];
    const booking = this.createBooking({
      clientId: client.id,
      service: svc.name,
      startsAt: data.startsAt,
      durationMin: svc.minutes,
    });
    const invoice = this.createInvoice({
      clientId: client.id,
      bookingId: booking.id,
      amountCents: svc.priceCents,
    });
    return { client, booking, invoice };
  }
}
