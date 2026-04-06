/* ───────────────────────────────────────────────────────────
   Zoom Server-to-Server OAuth Service
   Requires env vars: ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET
─────────────────────────────────────────────────────────── */

const ZOOM_OAUTH_URL = "https://zoom.us/oauth/token";
const ZOOM_API_BASE = "https://api.zoom.us/v2";

let _cachedToken: { access_token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (_cachedToken && _cachedToken.expiresAt > now + 60_000) {
    return _cachedToken.access_token;
  }

  const accountId = process.env.ZOOM_ACCOUNT_ID;
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;

  if (!accountId || !clientId || !clientSecret) {
    throw new Error("Zoom credentials not configured. Set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET.");
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const res = await fetch(
    `${ZOOM_OAUTH_URL}?grant_type=account_credentials&account_id=${accountId}`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Zoom OAuth failed: ${err}`);
  }

  const data = await res.json() as { access_token: string; expires_in: number };
  _cachedToken = {
    access_token: data.access_token,
    expiresAt: now + data.expires_in * 1000,
  };
  return _cachedToken.access_token;
}

async function zoomRequest(
  method: string,
  path: string,
  body?: object
): Promise<any> {
  const token = await getAccessToken();
  const res = await fetch(`${ZOOM_API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Zoom API error ${res.status}: ${err}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

export interface CreateMeetingOptions {
  topic: string;
  scheduledAt: string; // ISO string
  durationMinutes: number;
  agenda?: string;
  password?: string;
  hostEmail?: string;
}

export interface ZoomMeeting {
  id: string;
  uuid: string;
  topic: string;
  joinUrl: string;
  startUrl: string;
  password: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
}

export async function createZoomMeeting(opts: CreateMeetingOptions): Promise<ZoomMeeting> {
  const userEmail = opts.hostEmail ?? "me";
  const data = await zoomRequest("POST", `/users/${userEmail}/meetings`, {
    topic: opts.topic,
    type: 2, // Scheduled meeting
    start_time: opts.scheduledAt,
    duration: opts.durationMinutes,
    agenda: opts.agenda ?? "",
    password: opts.password ?? generatePassword(),
    settings: {
      host_video: true,
      participant_video: true,
      join_before_host: false,
      mute_upon_entry: true,
      waiting_room: true,
      auto_recording: "none",
    },
  });

  return mapMeeting(data);
}

export async function getZoomMeeting(meetingId: string): Promise<ZoomMeeting> {
  const data = await zoomRequest("GET", `/meetings/${meetingId}`);
  return mapMeeting(data);
}

export async function deleteZoomMeeting(meetingId: string): Promise<void> {
  await zoomRequest("DELETE", `/meetings/${meetingId}`);
}

export async function listZoomMeetings(hostEmail = "me"): Promise<ZoomMeeting[]> {
  const data = await zoomRequest("GET", `/users/${hostEmail}/meetings?type=scheduled&page_size=100`);
  return (data.meetings ?? []).map(mapMeeting);
}

export function isZoomConfigured(): boolean {
  return !!(
    process.env.ZOOM_ACCOUNT_ID &&
    process.env.ZOOM_CLIENT_ID &&
    process.env.ZOOM_CLIENT_SECRET
  );
}

function mapMeeting(data: any): ZoomMeeting {
  return {
    id: String(data.id),
    uuid: data.uuid ?? "",
    topic: data.topic ?? "",
    joinUrl: data.join_url ?? "",
    startUrl: data.start_url ?? "",
    password: data.password ?? "",
    scheduledAt: data.start_time ?? new Date().toISOString(),
    durationMinutes: data.duration ?? 60,
    status: data.status ?? "waiting",
  };
}

function generatePassword(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}
