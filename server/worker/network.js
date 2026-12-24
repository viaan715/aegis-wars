/** Who to count sign-in tries for. One IPv6 connection has billions of addresses that share their first four groups. */
export function networkOf(ip) {
  if (!ip.includes(':')) return ip;
  const [start, end] = ip.split('::').map((part) => (part ? part.split(':') : []));
  if (!end) return start.slice(0, 4).join(':');
  return [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill('0'), ...end].slice(0, 4).join(':');
}
