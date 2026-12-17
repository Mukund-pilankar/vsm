/**
 * Lists shared by the website forms and the CRM sender. The ids and names are the ones used in the
 * college's ExtraaEdge account, so they must be changed here when they change there.
 */
export const CRM_PROGRAMME = { id: 1, name: 'PGDM' } as const;

export const CRM_COURSES = [
  { id: 5, name: 'Business Analytics' },
  { id: 1, name: 'Finance' },
  { id: 9, name: 'Human Resource' },
  { id: 6, name: 'Marketing' },
  { id: 21, name: 'Operation and Supply chain' },
] as const;

export const CRM_COURSE_NAMES: string[] = CRM_COURSES.map((course) => course.name);

export const CRM_STATES: string[] = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand',
  'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Pondicherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other',
];

/** Source saved with an enquiry sent from the floating Enquire Now pop-up. */
export const POPUP_ENQUIRY_SOURCE = 'website-popup';

/** Delivery states shown in the admin. */
export type CrmStatus = 'NOT_SENT' | 'PENDING' | 'SENT' | 'FAILED';
export type CrmDelivery = { status: CrmStatus; attempts: number; error: string | null; sentAt: string | null; state: string | null; programme: string | null; course: string | null };
