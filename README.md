# HarborDesk

Booking and invoicing for independent studios. Built as an ACE PaaS app from the ACE beta starter.

## Product

- Clients, bookings, and invoices (NestJS in-memory API)
- Public booking page (`#book`) that creates a client, booking, and invoice together
- Single process on port 3000 in production (`ace.json`)

## Agent threads used to build this

1. **Plan** — product surface: clients, bookings, invoices, public page
2. **Ask** — keep the starter's in-memory Nest pattern (no DB) so first boot is production-shaped
3. **Agent** — studio API (clients / bookings / invoices / public book)
4. **Agent** — HarborDesk UI (tabs, public `#book` page)

## Run locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173
