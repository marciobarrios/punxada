import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// Next.js reads this without running it, so it has to be a plain string. Files, with a dot in their name, stay out.
export const config = { matcher: "/((?!_next|_vercel|[^?]*[.][^?]*).*)" };
