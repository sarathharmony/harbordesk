import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { StudioService } from './studio.service';
import {
  CreateBookingDto,
  CreateClientDto,
  CreateInvoiceDto,
  PublicBookDto,
} from './studio.dto';

@Controller('api')
export class StudioController {
  constructor(private readonly studio: StudioService) {}

  @Get('services')
  services() {
    return this.studio.listServices();
  }

  @Get('clients')
  clients() {
    return this.studio.listClients();
  }

  @Post('clients')
  createClient(@Body() dto: CreateClientDto) {
    return this.studio.createClient(dto);
  }

  @Get('bookings')
  bookings() {
    return this.studio.listBookings();
  }

  @Post('bookings')
  createBooking(@Body() dto: CreateBookingDto) {
    return this.studio.createBooking(dto);
  }

  @Patch('bookings/:id/cancel')
  cancelBooking(@Param('id') id: string) {
    return this.studio.cancelBooking(id);
  }

  @Get('invoices')
  invoices() {
    return this.studio.listInvoices();
  }

  @Post('invoices')
  createInvoice(@Body() dto: CreateInvoiceDto) {
    return this.studio.createInvoice(dto);
  }

  @Patch('invoices/:id/paid')
  markPaid(@Param('id') id: string) {
    return this.studio.markInvoicePaid(id);
  }

  @Get('public/studio')
  publicStudio() {
    return {
      name: 'HarborDesk',
      tagline: 'Book a session. Get billed automatically.',
      services: this.studio.listServices(),
    };
  }

  @Post('public/book')
  publicBook(@Body() dto: PublicBookDto) {
    return this.studio.publicBook(dto);
  }
}
