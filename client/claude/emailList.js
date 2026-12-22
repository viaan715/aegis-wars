import { shoppingEmailHtml } from '../../server/src/services/shoppingEmails.js';
import { getShoppingList } from '../../server/src/services/shoppingList.js';

const PROBLEMS = {
  server_not_connected: 'Connect Gmail to Claude first (Settings, then Connectors), then try again.',
  server_not_found: 'Connect Gmail to Claude first (Settings, then Connectors), then try again.',
  needs_reauth: 'Claude needs you to sign in to Gmail again (Settings, then Connectors).',
  approval_required: "The email wasn't sent, because sending wasn't allowed.",
  consent_required: "The email wasn't sent, because sending wasn't allowed.",
  not_granted: "The email wasn't sent, because sending wasn't allowed.",
  cancelled: "The email wasn't sent, because sending wasn't allowed.",
};

/** Sends the shopping list from the person's own Gmail. Only ever runs from the button they press. */
export default async function emailList(req, res) {
  const { to } = req.body;
  if (typeof to !== 'string' || !/^\S+@\S+\.\S+$/.test(to)) {
    return res.status(400).json({ error: 'Type the email address to send the list to.' });
  }
  const mcp = await window.claude.use('mcp');
  if (!mcp) return res.status(503).json({ error: "Email isn't available here. Copy your list instead." });
  try {
    await mcp.callTool('Gmail', 'send_message', {
      to: [to],
      subject: 'Your shopping list',
      htmlBody: shoppingEmailHtml('there', getShoppingList(req.user.id)),
    });
    res.json({ sent: true });
  } catch (err) {
    console.error('Emailing the list failed:', err);
    res.status(502).json({ error: PROBLEMS[err.code] ?? "Gmail didn't confirm the email. Check your Sent folder before you try again." });
  }
}
