import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

/** Who shares this kitchen, and the link that lets one more person in. */
export default function KitchenSection({ onLeave }) {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const load = async () => setMembers((await api.getKitchen()).members);

  async function attempt(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    attempt(load);
  }, []);

  const handleInvite = () =>
    attempt(async () => {
      setCopied(false);
      const { code } = await api.createInvite();
      setLink(`${window.location.origin}/join/${code}`);
    });

  const handleCopy = () =>
    attempt(async () => {
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        throw new Error("Your browser didn't allow copying. Select the link and copy it instead.");
      }
      setCopied(true);
    });

  const handleRemove = (member) =>
    attempt(async () => {
      const isMe = member.id === user.id;
      const question = isMe
        ? 'Leave this kitchen? You go back to your own plan, fridge and lists.'
        : `Remove ${member.name}? They go back to their own plan, fridge and lists.`;
      if (!window.confirm(question)) return;
      await api.removeMember(member.id);
      if (isMe) await onLeave();
      setLink(''); // Removing someone also stops links that were made before.
      await load();
    });

  const iAmOwner = members.some((m) => m.isOwner && m.id === user.id);

  return (
    <section className="panel space-y-4 p-5 sm:p-7">
      <div>
        <h2 className="text-xl font-bold">Who shares this kitchen?</h2>
        <p className="mt-1 text-muted">Everyone here sees the same meal plan, fridge, grocery list and receipts.</p>
      </div>

      <ul className="divide-y divide-line">
        {members.map((member) => {
          const isMe = member.id === user.id;
          return (
            <li key={member.id} className="flex items-center justify-between gap-4 py-2">
              <span className="min-w-0">
                <span className="block font-semibold">
                  {member.name}
                  {isMe && ' (you)'}
                </span>
                <span className="block truncate text-sm text-muted">{member.email}</span>
              </span>
              {!member.isOwner && (isMe || iAmOwner) && (
                <button type="button" onClick={() => handleRemove(member)} className="min-h-[44px] flex-none font-semibold text-tomato underline">
                  {isMe ? 'Leave' : 'Remove'}
                  {!isMe && <span className="sr-only"> {member.name}</span>}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {link && (
        <div>
          <label className="label">
            Invite link
            <input readOnly value={link} onFocus={(e) => e.target.select()} className="field mt-1 w-full font-normal" />
          </label>
          <p className="mt-1 text-sm text-muted">It works for one person, for 7 days. Send it only to someone you want in your kitchen.</p>
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        {link && (
          <button type="button" onClick={handleCopy} className="btn-secondary">
            Copy link
          </button>
        )}
        <button type="button" onClick={handleInvite} className={link ? 'link min-h-[44px]' : 'btn-secondary'}>
          {link ? 'Make another link' : 'Invite someone'}
        </button>
        <p role="status">{copied && 'Link copied.'}</p>
      </div>
    </section>
  );
}
