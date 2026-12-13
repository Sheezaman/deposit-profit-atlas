import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getGateStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { gateIsUnlocked } = await import("./gate.server");
  return { unlocked: await gateIsUnlocked() };
});

export const unlockSite = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().min(1).max(512) }))
  .handler(async ({ data }) => {
    const { unlockPassword } = await import("./gate.server");
    return unlockPassword(data.password);
  });

export const lockSite = createServerFn({ method: "POST" }).handler(async () => {
  const { clearGate } = await import("./gate.server");
  return clearGate();
});