export interface Owner {
  id: string
  name: string
  email: string
  is_admin: boolean
  created_at: string
}

export interface Apartment {
  id: string
  code: string
  name: string
  address: string | null
  neighborhood: string | null
  m2: string | null
  capacity: number | null
  bedrooms: number | null
  bathrooms: number | null
  beds: string | null
  wifi_user: string | null
  wifi_password: string | null
  appliance_instructions: string | null
  transport_info: string | null
  is_active: boolean
  created_at: string
}

export interface Booking {
  id: string
  apartment_id: string
  access_token: string
  guest_name: string
  guest_email: string | null
  check_in: string
  check_out: string
  total_amount: number | null
  deposit_amount: number | null
  notes: string | null
  created_at: string
}

export type PaymentStatus = 'deposito' | 'al_checkin' | 'pendiente' | 'pagado'

export interface BookingPayment {
  id: string
  booking_id: string
  label: string
  due_date: string | null
  amount: number | null
  status: PaymentStatus
  display_order: number
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  deposito: 'Depósito',
  al_checkin: 'Al check-in',
  pendiente: 'Pendiente',
  pagado: 'Pagado',
}

export const PAYMENT_STATUS_COLORS: Record<string, string> = {
  deposito: 'bg-stone-100 text-stone-600',
  al_checkin: 'bg-orange-100 text-orange-700',
  pendiente: 'bg-amber-100 text-amber-700',
  pagado: 'bg-green-100 text-green-700',
}

export interface ApartmentPhoto {
  id: string
  apartment_id: string
  url: string
  caption: string | null
  display_order: number
  created_at: string
}

export interface BillingReport {
  id: string
  apartment_id: string
  month: number
  year: number
  title: string | null
  pdf_url: string
  created_at: string
}

export interface MaintenanceLog {
  id: string
  apartment_id: string
  date: string
  title: string
  description: string | null
  status: 'pendiente' | 'en_progreso' | 'completado'
  cost: number | null
  created_at: string
}

export const MONTH_NAMES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
]

export const STATUS_LABELS: Record<string, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  completado: 'Completado',
}

export const STATUS_COLORS: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-800',
  en_progreso: 'bg-blue-100 text-blue-800',
  completado: 'bg-green-100 text-green-800',
}
