import type { AppState, ChatRead, ClubChannel, ClubMemberRole, ClubMessage } from '../types';

export const CURRENT_USER_ID = 'u-yagmur';

export type ChatActor = { userId: string; name: string; avatar?: string };

export type ChatResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface ChatRepository {
  getChannels(state: AppState, clubId: string): ClubChannel[];
  getMessages(state: AppState, clubId: string, channelId: string): ClubMessage[];
  sendMessage(state: AppState, input: { clubId: string; channelId: string; text: string; actor: ChatActor }): ChatResult<ClubMessage>;
  deleteMessage(state: AppState, input: { clubId: string; messageId: string; actorId: string }): ChatResult<ClubMessage>;
  createChannel(state: AppState, input: { clubId: string; name: string; description: string; type: ClubChannel['type']; actorId: string }): ChatResult<ClubChannel>;
  updateChannel(state: AppState, input: { clubId: string; channelId: string; name: string; description: string; actorId: string }): ChatResult<ClubChannel>;
  deleteChannel(state: AppState, input: { clubId: string; channelId: string; actorId: string }): ChatResult<{ channelId: string }>;
}

const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const nowISO = () => new Date().toISOString();

export function normalizeChannelName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9çğıöşü_-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 40);
}

export function getMemberRole(state: AppState, clubId: string, userId: string): ClubMemberRole['role'] | null {
  return state.chatRoles.find((r) => r.clubId === clubId && r.userId === userId)?.role ?? null;
}

export function isApprovedMember(state: AppState, clubId: string, userId: string): boolean {
  // Primary: explicit chat role / membership role record.
  if (getMemberRole(state, clubId, userId)) return true;
  // Approved memberOf check for active authenticated user (or legacy fallback).
  if ((userId === state.userId || userId === CURRENT_USER_ID) && state.memberOf.includes(clubId)) return true;
  return false;
}

export function canManageChannels(role: ClubMemberRole['role'] | null): boolean {
  return role === 'baskan' || role === 'yonetici';
}

export function canPostToChannel(role: ClubMemberRole['role'] | null, channel: ClubChannel): boolean {
  if (!role) return false;
  if (channel.type === 'announcement') return role === 'baskan' || role === 'yonetici';
  return true; // members can post in text channels
}

export function canDeleteAnyMessage(role: ClubMemberRole['role'] | null): boolean {
  return role === 'baskan' || role === 'yonetici';
}

export function canAccessClubChat(state: AppState, clubId: string, userId: string): boolean {
  return isApprovedMember(state, clubId, userId);
}

export function getUnreadCount(state: AppState, clubId: string, channelId: string, userId: string): number {
  const read = state.chatReads.find((r) => r.clubId === clubId && r.channelId === channelId && r.userId === userId);
  const lastReadAt = read?.lastReadAt ?? '';
  return state.chatMessages.filter((m) => {
    if (m.clubId !== clubId || m.channelId !== channelId || m.deletedAt) return false;
    if (m.senderId === userId) return false;
    return !lastReadAt || m.createdAt > lastReadAt;
  }).length;
}

export function markChannelRead(reads: ChatRead[], input: { clubId: string; channelId: string; userId: string; at?: string }): ChatRead[] {
  const at = input.at ?? nowISO();
  const idx = reads.findIndex((r) => r.clubId === input.clubId && r.channelId === input.channelId && r.userId === input.userId);
  if (idx === -1) return [...reads, { clubId: input.clubId, channelId: input.channelId, userId: input.userId, lastReadAt: at }];
  if (reads[idx].lastReadAt >= at) return reads;
  return reads.map((r, i) => (i === idx ? { ...r, lastReadAt: at } : r));
}

function ensureMember(state: AppState, clubId: string, userId: string): ChatResult<ClubMemberRole['role']> {
  const role = getMemberRole(state, clubId, userId) ?? (isApprovedMember(state, clubId, userId) ? 'uye' : null);
  if (!role) return { ok: false, error: 'Bu sohbet alanına yalnızca onaylı kulüp üyeleri erişebilir.' };
  return { ok: true, data: role };
}

export const localChatRepo: ChatRepository = {
  getChannels(state, clubId) {
    return state.chatChannels
      .filter((c) => c.clubId === clubId)
      .sort((a, b) => (a.createdAt === b.createdAt ? a.name.localeCompare(b.name, 'tr') : a.createdAt.localeCompare(b.createdAt)));
  },

  getMessages(state, clubId, channelId) {
    return state.chatMessages
      .filter((m) => m.clubId === clubId && m.channelId === channelId && !m.deletedAt)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  sendMessage(state, input) {
    const membership = ensureMember(state, input.clubId, input.actor.userId);
    if (!membership.ok) return membership;
    const channel = state.chatChannels.find((c) => c.id === input.channelId && c.clubId === input.clubId);
    if (!channel) return { ok: false, error: 'Kanal bulunamadı.' };
    if (!canPostToChannel(membership.data, channel)) {
      return { ok: false, error: 'Bu kanala yalnızca yöneticiler mesaj gönderebilir.' };
    }
    const text = input.text.replace(/\r\n/g, '\n').trim();
    if (!text) return { ok: false, error: 'Mesaj boş olamaz.' };
    if (text.length > 2000) return { ok: false, error: 'Mesaj çok uzun (en fazla 2000 karakter).' };
    const msg: ClubMessage = {
      id: uid('msg'),
      clubId: input.clubId,
      channelId: input.channelId,
      senderId: input.actor.userId,
      senderName: input.actor.name,
      senderAvatar: input.actor.avatar,
      text,
      createdAt: nowISO(),
    };
    return { ok: true, data: msg };
  },

  deleteMessage(state, input) {
    const membership = ensureMember(state, input.clubId, input.actorId);
    if (!membership.ok) return membership;
    const msg = state.chatMessages.find((m) => m.id === input.messageId && m.clubId === input.clubId);
    if (!msg || msg.deletedAt) return { ok: false, error: 'Mesaj bulunamadı.' };
    const isOwner = msg.senderId === input.actorId;
    if (!isOwner && !canDeleteAnyMessage(membership.data)) {
      return { ok: false, error: 'Bu mesajı silme yetkin yok.' };
    }
    return { ok: true, data: { ...msg, deletedAt: nowISO() } };
  },

  createChannel(state, input) {
    const membership = ensureMember(state, input.clubId, input.actorId);
    if (!membership.ok) return membership;
    if (!canManageChannels(membership.data)) return { ok: false, error: 'Kanal yönetimi için yönetici yetkisi gerekli.' };
    const name = normalizeChannelName(input.name);
    if (!name) return { ok: false, error: 'Geçerli bir kanal adı girin.' };
    const exists = state.chatChannels.some((c) => c.clubId === input.clubId && c.name === name);
    if (exists) return { ok: false, error: 'Bu isimde bir kanal zaten var.' };
    const channel: ClubChannel = {
      id: uid('ch'),
      clubId: input.clubId,
      name,
      description: input.description.trim().slice(0, 120),
      type: input.type,
      createdAt: nowISO(),
      createdBy: input.actorId,
    };
    return { ok: true, data: channel };
  },

  updateChannel(state, input) {
    const membership = ensureMember(state, input.clubId, input.actorId);
    if (!membership.ok) return membership;
    if (!canManageChannels(membership.data)) return { ok: false, error: 'Kanal düzenleme için yönetici yetkisi gerekli.' };
    const channel = state.chatChannels.find((c) => c.id === input.channelId && c.clubId === input.clubId);
    if (!channel) return { ok: false, error: 'Kanal bulunamadı.' };
    const name = normalizeChannelName(input.name);
    if (!name) return { ok: false, error: 'Geçerli bir kanal adı girin.' };
    const conflict = state.chatChannels.some((c) => c.clubId === input.clubId && c.id !== input.channelId && c.name === name);
    if (conflict) return { ok: false, error: 'Bu isimde bir kanal zaten var.' };
    return { ok: true, data: { ...channel, name, description: input.description.trim().slice(0, 120) } };
  },

  deleteChannel(state, input) {
    const membership = ensureMember(state, input.clubId, input.actorId);
    if (!membership.ok) return membership;
    if (!canManageChannels(membership.data)) return { ok: false, error: 'Kanal silme için yönetici yetkisi gerekli.' };
    const channel = state.chatChannels.find((c) => c.id === input.channelId && c.clubId === input.clubId);
    if (!channel) return { ok: false, error: 'Kanal bulunamadı.' };
    const channelCount = state.chatChannels.filter((c) => c.clubId === input.clubId).length;
    if (channelCount <= 1) return { ok: false, error: 'Kulüpte en az bir kanal kalmalı.' };
    return { ok: true, data: { channelId: input.channelId } };
  },
};
