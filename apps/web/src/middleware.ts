import { defineMiddleware } from "astro:middleware";
import { getCurrentUser } from "./lib/current-user";

export const onRequest = defineMiddleware(async (context, next) => {
  const isAuthPage = context.url.pathname.startsWith("/login") || context.url.pathname.startsWith("/register");
  if (!isAuthPage) {
    return next();
  }

  const user = await getCurrentUser(context.request);
  if (user !== null) {
    return context.redirect("/trips");
  }
  return next();
});
