import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageSquare, Send, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import {
  fetchConversations, fetchThread, sendMessage, markThreadRead,
} from '@/lib/api';
import type { ConversationSummary } from '@/lib/api';
import type { Message as ThreadMessage, Profile } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { timeAgo } from '@/lib/types';
import { EmptyState, ErrorState, PageLoader } from '@/components/States';
import { notify } from '@/components/Toast';

async function fetchPartnerProfile(id: string): Promise<Pick<Profile, 'id' | 'full_name' | 'role'> | null> {
  const { data } = await supabase.from('profiles').select('id, full_name, role').eq('id', id).maybeSingle();
  return (data as Pick<Profile, 'id' | 'full_name' | 'role'>) ?? null;
}

export default function Messages() {
  const { profile, session } = useAuth();
  const { partnerId } = useParams<{ partnerId: string }>();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [partner, setPartner] = useState<Pick<Profile, 'id' | 'full_name' | 'role'> | null>(null);
  const [thread, setThread] = useState<ThreadMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!profile) return;
    try {
      setConversations(await fetchConversations(profile.id));
    } catch {
      setError('We could not load your messages. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    let alive = true;
    async function loadThread() {
      if (!profile || !partnerId) {
        setPartner(null);
        setThread([]);
        return;
      }
      setThreadLoading(true);
      try {
        const [p, msgs] = await Promise.all([
          fetchPartnerProfile(partnerId),
          fetchThread(profile.id, partnerId),
        ]);
        if (!alive) return;
        setPartner(p);
        setThread(msgs);
        await markThreadRead(profile.id, partnerId);
      } catch {
        if (alive) setError('We could not open this conversation. Please try again.');
      } finally {
        if (alive) setThreadLoading(false);
      }
    }
    loadThread();
    return () => {
      alive = false;
    };
  }, [profile, partnerId]);

  // Live updates for the open thread and conversation list
  useEffect(() => {
    if (!profile) return;
    const channel = supabase
      .channel('messages-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const m = payload.new as ThreadMessage;
          const involvesMe = m.sender_id === profile.id || m.receiver_id === profile.id;
          if (!involvesMe) return;
          if (partnerId && (m.sender_id === partnerId || m.receiver_id === partnerId)) {
            setThread((t) => (t.some((x) => x.id === m.id) ? t : [...t, m]));
            if (m.receiver_id === profile.id) markThreadRead(profile.id, partnerId);
          }
          loadConversations();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, partnerId, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !partnerId || !draft.trim()) return;
    setSending(true);
    try {
      await sendMessage(profile.id, partnerId, draft.trim(), null);
      setDraft('');
      const msgs = await fetchThread(profile.id, partnerId);
      setThread(msgs);
    } catch {
      notify('Your message could not be sent. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  }

  if (loading) return <PageLoader label="Loading messages…" />;
  if (error) return <ErrorState title="Messages unavailable" message={error} retry={loadConversations} />;

  const listPane = (
    <div className={`border-navy-100 lg:w-80 lg:shrink-0 lg:border-r ${partnerId ? 'hidden lg:block' : ''}`}>
      <div className="border-b border-navy-100 p-4">
        <h2 className="text-lg font-semibold">Messages</h2>
        <p className="text-xs text-navy-500">Conversations with {profile?.role === 'tenant' ? 'landlords' : 'tenants'}</p>
      </div>
      {conversations.length === 0 ? (
        <div className="p-6 text-sm text-navy-500">
          No conversations yet. Start one from a property page with "Contact Landlord".
        </div>
      ) : (
        <ul className="max-h-[60vh] overflow-y-auto">
          {conversations.map((c) => (
            <li key={c.partner.id}>
              <Link
                to={`/dashboard/messages/${c.partner.id}`}
                className={`flex items-center gap-3 border-b border-navy-50 px-4 py-3.5 transition hover:bg-mint-50 ${
                  partnerId === c.partner.id ? 'bg-teal-50' : ''
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-semibold text-white">
                  {c.partner.full_name.charAt(0).toUpperCase() || '?'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-navy-900">{c.partner.full_name}</span>
                    <span className="shrink-0 text-[11px] text-navy-400">{timeAgo(c.lastMessage.created_at)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-navy-500">{c.lastMessage.message_content}</span>
                    {c.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1.5 text-[11px] font-semibold text-white">
                        {c.unreadCount}
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="-m-4 lg:-m-8">
      <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:min-h-[calc(100vh-8rem)] lg:flex-row">
        {listPane}

        <div className={`flex min-w-0 flex-1 flex-col ${partnerId ? '' : 'hidden lg:flex'}`}>
          {!partnerId ? (
            <div className="flex flex-1 items-center justify-center p-8">
              <EmptyState
                icon={<MessageSquare size={34} />}
                title="Select a conversation"
                message="Choose a conversation from the list to read and reply."
              />
            </div>
          ) : threadLoading ? (
            <PageLoader label="Opening conversation…" />
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-navy-100 bg-white p-4">
                <Link to="/dashboard/messages" className="rounded-lg p-2 text-navy-500 hover:bg-navy-50 lg:hidden" aria-label="Back to conversations">
                  <ArrowLeft size={18} />
                </Link>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-600 text-sm font-semibold text-white">
                  {partner?.full_name.charAt(0).toUpperCase() || '?'}
                </span>
                <div>
                  <p className="text-sm font-semibold text-navy-900">{partner?.full_name ?? 'Conversation'}</p>
                  <p className="text-xs capitalize text-navy-500">{partner?.role ?? ''}</p>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-navy-50/40 p-4">
                {thread.length === 0 ? (
                  <p className="py-8 text-center text-sm text-navy-500">
                    No messages yet — say hello and introduce yourself.
                  </p>
                ) : (
                  thread.map((m) => {
                    const mine = m.sender_id === profile?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[70%] ${
                            mine
                              ? 'rounded-br-md bg-teal-600 text-white'
                              : 'rounded-bl-md border border-navy-100 bg-white text-navy-900'
                          }`}
                        >
                          <p className="whitespace-pre-line">{m.message_content}</p>
                          <p className={`mt-1 text-[11px] ${mine ? 'text-teal-100' : 'text-navy-400'}`}>
                            {timeAgo(m.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-navy-100 bg-white p-3">
                <input
                  className="input"
                  placeholder="Type your message…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  aria-label="Message"
                />
                <button type="submit" disabled={sending || !draft.trim()} className="btn-primary shrink-0 px-4" aria-label="Send message">
                  <Send size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
