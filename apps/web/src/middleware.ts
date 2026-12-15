import { defineMiddleware } from 'astro:middleware';
import { getCurrentUser } from './scripts/current-user';

export const onRequest = defineMiddleware(async (context, next) => {
    if (context.url.pathname.startsWith('/login') || context.url.pathname.startsWith('/register')) {
        const user = await getCurrentUser(context.request);
        if (user === null) {
            return next();
        } else {
            return new Response(null, {
                status: 302,
                headers: {
                    Location: '/',
                },
            });
        }
    }

    return next();
});