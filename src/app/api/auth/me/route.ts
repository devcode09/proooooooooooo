import { api, getSessionUser, json, mailConfigured } from "@/lib/server";

export const dynamic = "force-dynamic";

export const GET = api(async () => {
  const user = await getSessionUser();
  if (!user) return json({ user: null }, 401);
  return json({ user, mailConfigured: mailConfigured() });
});
