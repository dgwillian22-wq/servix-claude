export type UserType = 'client' | 'pro' | 'company' | 'admin';
export type Plan = 'free' | 'pro' | 'empresarial' | 'vip';

export interface User {
  id: string;
  auth_id?: string;
  name: string;
  email: string;
  user_type: UserType;
  plan: Plan;
  plan_expires_at?: string;
  avatar: string;
  photos: string[];
  bio: string;
  role: string;
  tags: string[];
  rating: number;
  reviews_count: number;
  whatsapp: string;
  location_name: string;
  coords: { lat?: number; lng?: number };
  pro_data: {
    company?: string;
    years?: number;
    employees?: number;
    businessHours?: string;
    socialLinks?: { instagram?: string; linkedin?: string };
  };
  is_online: boolean;
  available_now: boolean;
  available_until?: string;
  is_ai: boolean;
  rep_score: number;
  response_time: number;
  completed_matches: number;
  created_at: string;
  updated_at: string;
  // computed client-side
  compat?: number;
  distance?: number;
}

export interface Like {
  id: string;
  from_id: string;
  to_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  is_super_like: boolean;
  created_at: string;
}

export interface Chat {
  id: string;
  user1_id: string;
  user2_id: string;
  last_message: string;
  last_message_at: string;
  created_at: string;
  // populated client-side
  other_user?: User;
  unread_count?: number;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  type: 'text' | 'quote' | 'review' | 'system';
  quote_price?: number;
  quote_desc?: string;
  quote_status?: 'pending' | 'accepted' | 'rejected';
  is_read: boolean;
  created_at: string;
}

export interface SosRequest {
  id: string;
  user_id: string;
  category: string;
  description: string;
  location: string;
  coords: { lat?: number; lng?: number };
  budget?: number;
  status: 'active' | 'in_progress' | 'resolved';
  created_at: string;
  updated_at: string;
  // populated
  user?: User;
  responses_count?: number;
}

export interface SosResponse {
  id: string;
  sos_id: string;
  pro_id: string;
  client_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  title: string;
  description: string;
  location: string;
  salary: string;
  type: 'CLT' | 'PJ' | 'Freelance' | 'Estágio';
  category: string;
  is_active: boolean;
  created_at: string;
  company?: User;
  applications_count?: number;
}

export interface JobApplication {
  id: string;
  job_id: string;
  candidate_id: string;
  status: 'pending' | 'viewed' | 'accepted' | 'rejected';
  message: string;
  created_at: string;
  candidate?: User;
}

export interface Review {
  id: string;
  reviewer_id: string;
  reviewed_id: string;
  chat_id?: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer?: User;
}

export interface Story {
  id: string;
  user_id: string;
  image: string;
  caption: string;
  expires_at: string;
  created_at: string;
  user?: User;
}

export interface Payment {
  id: string;
  user_id: string;
  mp_payment_id?: string;
  plan: Plan;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  created_at: string;
}

export const CATEGORIES = [
  { id: 'eletricista', label: 'Eletricista', emoji: '⚡' },
  { id: 'encanador', label: 'Encanador', emoji: '🔧' },
  { id: 'pintor', label: 'Pintor', emoji: '🎨' },
  { id: 'faxineira', label: 'Faxina', emoji: '🧹' },
  { id: 'pedreiro', label: 'Pedreiro', emoji: '🧱' },
  { id: 'jardineiro', label: 'Jardineiro', emoji: '🌿' },
  { id: 'tecnico_ti', label: 'Técnico em TI', emoji: '💻' },
  { id: 'motorista', label: 'Motorista', emoji: '🚗' },
  { id: 'cozinheiro', label: 'Cozinheiro', emoji: '👨‍🍳' },
  { id: 'personal_trainer', label: 'Personal Trainer', emoji: '💪' },
  { id: 'fotografo', label: 'Fotógrafo', emoji: '📸' },
  { id: 'designer', label: 'Designer', emoji: '✏️' },
  { id: 'marceneiro', label: 'Marceneiro', emoji: '🪚' },
  { id: 'mecanico', label: 'Mecânico', emoji: '🔩' },
  { id: 'advogado', label: 'Advogado', emoji: '⚖️' },
  { id: 'contador', label: 'Contador', emoji: '📊' },
  { id: 'arquiteto', label: 'Arquiteto', emoji: '🏛️' },
  { id: 'nutricionista', label: 'Nutricionista', emoji: '🥗' },
  { id: 'outros', label: 'Outros', emoji: '🔍' },
];

export const PLANS = {
  free: { label: 'Gratuito', price: 0, msgs: 10, superLike: false, badge: false },
  pro: { label: 'Pro', price: 29, msgs: 100, superLike: true, badge: true, color: '#3b82f6' },
  empresarial: { label: 'Empresarial', price: 79, msgs: Infinity, superLike: true, badge: true, color: '#f59e0b' },
  vip: { label: 'VIP', price: 19, msgs: 30, superLike: true, badge: false, color: '#8b5cf6' },
} as const;
