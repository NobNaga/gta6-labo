type Tool = 'map' | 'vehicles' | 'weapons' | 'money';
type Action = 'position' | 'route' | 'check' | 'detail' | 'compare' | 'share' | 'calculate';
const sent = new Set<string>();

// Count each action at most once per document. No form values or map coordinates.
export function trackTool(tool:Tool, action:Action) {
  const event = 'tool_' + tool + '_' + action;
  if (sent.has(event)) return;
  sent.add(event);
  const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
  analytics.gtag?.('event', event, {
    send_to: 'G-JHHY98BYVG',
    page_location: location.origin + location.pathname,
    tool_name: tool, tool_action: action, tool_language: document.documentElement.lang,
  });
}
