import { Router, type IRouter } from "express";
import { z } from "zod";
import {
  createZoomMeeting,
  getZoomMeeting,
  deleteZoomMeeting,
  listZoomMeetings,
  isZoomConfigured,
} from "../services/zoom";

const router: IRouter = Router();

/* ─── Status ─── */
router.get("/zoom/status", (_req, res): void => {
  res.json({ configured: isZoomConfigured() });
});

/* ─── List meetings ─── */
router.get("/zoom/meetings", async (_req, res): Promise<void> => {
  if (!isZoomConfigured()) {
    res.status(503).json({ error: "Zoom not configured", configured: false });
    return;
  }
  try {
    const meetings = await listZoomMeetings();
    res.json(meetings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* ─── Create meeting ─── */
const CreateMeetingBody = z.object({
  topic: z.string().min(1),
  scheduledAt: z.string(), // ISO date string
  durationMinutes: z.number().int().min(1).default(60),
  agenda: z.string().optional(),
  password: z.string().optional(),
  hostEmail: z.string().email().optional(),
});

router.post("/zoom/meetings", async (req, res): Promise<void> => {
  if (!isZoomConfigured()) {
    res.status(503).json({ error: "Zoom not configured", configured: false });
    return;
  }
  const parsed = CreateMeetingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const meeting = await createZoomMeeting(parsed.data);
    res.status(201).json(meeting);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* ─── Get single meeting ─── */
router.get("/zoom/meetings/:meetingId", async (req, res): Promise<void> => {
  if (!isZoomConfigured()) {
    res.status(503).json({ error: "Zoom not configured", configured: false });
    return;
  }
  try {
    const meeting = await getZoomMeeting(req.params.meetingId);
    res.json(meeting);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* ─── Delete meeting ─── */
router.delete("/zoom/meetings/:meetingId", async (req, res): Promise<void> => {
  if (!isZoomConfigured()) {
    res.status(503).json({ error: "Zoom not configured", configured: false });
    return;
  }
  try {
    await deleteZoomMeeting(req.params.meetingId);
    res.sendStatus(204);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
