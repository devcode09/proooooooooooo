import { api, destroySession, json } from "@/lib/server";

export const POST = api(async () => {
  await destroySession();
  return json({ ok: true });
});
