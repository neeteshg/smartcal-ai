const BASE_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

function headers(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Calendar API error ${res.status}: ${body}`);
  }
  return res.json();
}

export interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  [key: string]: unknown;
}

export async function fetchCalendarEvents(
  accessToken: string,
): Promise<GoogleCalendarEvent[]> {
  const now = new Date();
  const timeMin = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const timeMax = new Date(now.getTime() + 7 * 86400000).toISOString();

  const url = `${BASE_URL}?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`;

  const res = await fetch(url, { headers: headers(accessToken) });
  const data = await handleResponse<{ items?: GoogleCalendarEvent[] }>(res);
  return data.items ?? [];
}

export async function writeEventToGoogle(
  accessToken: string,
  event: {
    summary: string;
    start: { dateTime: string; timeZone?: string };
    end: { dateTime: string; timeZone?: string };
    location?: string;
    description?: string;
  },
): Promise<GoogleCalendarEvent> {
  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers: headers(accessToken),
    body: JSON.stringify(event),
  });
  return handleResponse<GoogleCalendarEvent>(res);
}

export async function updateEventInGoogle(
  accessToken: string,
  eventId: string,
  updates: Partial<{
    summary: string;
    start: { dateTime: string; timeZone?: string };
    end: { dateTime: string; timeZone?: string };
    location: string;
    description: string;
  }>,
): Promise<GoogleCalendarEvent> {
  const res = await fetch(`${BASE_URL}/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    headers: headers(accessToken),
    body: JSON.stringify(updates),
  });
  return handleResponse<GoogleCalendarEvent>(res);
}

export async function deleteEventFromGoogle(
  accessToken: string,
  eventId: string,
): Promise<void> {
  const res = await fetch(`${BASE_URL}/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: headers(accessToken),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Calendar API error ${res.status}: ${body}`);
  }
}

// Helper: convert CalEvent → Google Calendar event payload
import type { CalEvent } from '@/lib/data';

export function calEventToGoogleEvent(
  event: CalEvent,
  baseDate: Date = new Date(),
) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  let startISO: string;
  let endISO: string;

  if (event.startISO && event.endISO) {
    startISO = event.startISO;
    endISO = event.endISO;
  } else {
    const s = new Date(baseDate);
    s.setHours(event.startHour, event.startMin, 0, 0);
    startISO = s.toISOString();

    const e = new Date(baseDate);
    e.setHours(event.endHour, event.endMin, 0, 0);
    endISO = e.toISOString();
  }

  return {
    summary: event.title,
    start: { dateTime: startISO, timeZone: tz },
    end: { dateTime: endISO, timeZone: tz },
    ...(event.location ? { location: event.location } : {}),
  };
}
