export type InterestId =
  | 'ai' | 'software' | 'career' | 'security' | 'science'
  | 'sport' | 'art' | 'social' | 'volunteer' | 'selfdev';

export type EventType =
  | 'Seminer' | 'Konferans' | 'Workshop' | 'Eğitim' | 'Kariyer Fuarı'
  | 'Hackathon' | 'Sosyal Sorumluluk' | 'Kültür ve Sanat' | 'Spor';

export interface Club {
  id: string;
  name: string;
  category: string;
  interests: InterestId[];
  description: string;
  about: string;
  goals: string[];
  members: number;
  email: string;
  instagram: string;
  hue: string; // tailwind gradient classes
  verified: boolean;
  advisorId?: string;
  advisorName?: string;
  createdByUserId?: string;
  approvalStatus?: 'pending_advisor' | 'approved' | 'rejected';
}

export interface AdvisorOption {
  id: string;
  name: string;
  department: string;
  title: string;
  email: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentNo?: string;
  faculty?: string;
  department?: string;
  grade?: string;
  unit?: string;
  managedClubId?: string;
}

export interface ClubCreationRequest {
  id: string;
  name: string;
  category: string;
  interests: InterestId[];
  description: string;
  about: string;
  goals: string[];
  email: string;
  instagram: string;
  requesterUserId: string;
  requesterName: string;
  advisorId: string;
  advisorName: string;
  advisorNote?: string;
  status: 'pending_advisor' | 'approved' | 'rejected';
  createdClubId?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  clubId: string;
  type: EventType;
  interests: InterestId[];
  date: string; // ISO yyyy-mm-dd
  time: string;
  location: string;
  online: boolean;
  certificate: boolean;
  price: number; // 0 = ücretsiz
  capacity: number;
  registered: number; // demo: başlangıçtaki kayıt sayısı
  points: number;
  description: string;
  status: 'approved' | 'pending';
  createdBy?: string;
}

export interface Comment { id: string; author: string; text: string; at: string }

export type PostKind =
  | 'Etkinlik duyurusu' | 'Kulüp duyurusu' | 'Üyelik çağrısı'
  | 'Eğitim / atölye duyurusu' | 'Kampüs paylaşımı';

export type FeedCategory = 'Etkinlikler' | 'Kulüpler' | 'Eğitimler' | 'Kariyer' | 'Kampüs';

export interface Post {
  id: string;
  authorName: string;
  clubId?: string;
  mine?: boolean;
  kind: PostKind;
  category: FeedCategory;
  title: string;
  body: string;
  tags: string[];
  eventId?: string;
  sponsored?: boolean;
  sponsorName?: string;
  sponsorStatus?: 'approved' | 'pending' | 'rejected';
  date?: string;
  time?: string;
  location?: string;
  link?: string;
  imageName?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  createdAt: string;
  likes: number;
  liked: boolean;
  shares: number;
  comments: Comment[];
  reported?: string;
  interests: InterestId[];
}

export interface Membership {
  id: string;
  clubId: string;
  status: 'Beklemede' | 'Onaylandı' | 'Reddedildi';
  motivation: string;
  at: string;
  student: string;
}

export interface Reminder { id: string; title: string; date: string; time: string; note?: string }

export interface PointEntry { id: string; text: string; delta: number; at: string; kind: 'kazanç' | 'harcama' }

export interface Reward { id: string; title: string; cost: number; place: string; desc: string }

export interface Voucher {
  id: string;
  rewardId: string;
  code: string;
  status: 'aktif' | 'kullanıldı';
  createdAt: string;
  usedAt?: string;
}

export type NotifType = 'event' | 'club' | 'reminder' | 'points' | 'solution' | 'academic';

export interface Notif {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  at: string;
  read: boolean;
  link?: string;
}

export type TicketType = 'Şikâyet' | 'Öneri' | 'Talep' | 'Teşekkür / Memnuniyet';
export type TicketStatus =
  | 'Alındı' | 'İnceleniyor' | 'İlgili birime iletildi' | 'Yanıtlandı' | 'Çözüldü' | 'Reddedildi';

export interface TicketMsg { from: 'öğrenci' | 'yetkili'; text: string; at: string }

export interface Ticket {
  id: string;
  no: string;
  type: TicketType;
  category: string;
  title: string;
  desc: string;
  attachments: string[];
  location: string;
  anonymous: boolean;
  status: TicketStatus;
  priority: 'Düşük' | 'Normal' | 'Yüksek' | 'Acil';
  unit: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  history: { status: TicketStatus; at: string; note?: string }[];
  messages: TicketMsg[];
  mine: boolean;
  student: string;
}

export interface NotifPrefs {
  event: boolean; club: boolean; reminder: boolean; points: boolean; solution: boolean; academic: boolean;
}

export type Role = 'öğrenci' | 'kulüp' | 'danışman' | 'üniversite' | 'personel';

export interface ClubChannel {
  id: string;
  clubId: string;
  name: string;
  description: string;
  type: 'text' | 'announcement';
  createdAt: string;
  createdBy: string;
}

export interface ClubMessage {
  id: string;
  clubId: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface ClubMemberRole {
  clubId: string;
  userId: string;
  role: 'baskan' | 'yonetici' | 'uye';
}

export interface ChatRead {
  clubId: string;
  channelId: string;
  userId: string;
  lastReadAt: string;
}

export interface AppState {
  onboarded: boolean;
  interests: InterestId[];
  profile: { name: string; faculty: string; department: string; grade: string; studentNo: string; email: string };
  clubs: Club[];
  events: CampusEvent[];
  posts: Post[];
  registrations: string[]; // event ids
  attended: string[]; // event ids (QR doğrulanmış)
  memberships: Membership[];
  memberOf: string[]; // onaylı kulüpler
  reminders: Reminder[];
  points: number;
  pointHistory: PointEntry[];
  vouchers: Voucher[];
  notifs: Notif[];
  notifPrefs: NotifPrefs;
  tickets: Ticket[];
  calendarSync: { google: boolean; apple: boolean; obs: boolean };
  role: Role;
  ticketSeq: number;
  chat: { from: 'ben' | 'asistan'; text: string }[];
  privacy: { showProfile: boolean; shareAttendance: boolean };
  userId?: string;
  managedClubId?: string;
  staffUnit?: string;
  advisors?: AdvisorOption[];
  clubRequests?: ClubCreationRequest[];
  chatChannels: ClubChannel[];
  chatMessages: ClubMessage[];
  chatRoles: ClubMemberRole[];
  chatReads: ChatRead[];
}
