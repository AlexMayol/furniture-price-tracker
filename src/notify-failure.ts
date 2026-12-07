import { sendFailureEmail } from "./notifier";

const ok = await sendFailureEmail(process.env.RUN_URL ?? "(unknown run)");
process.exit(ok ? 0 : 1);
