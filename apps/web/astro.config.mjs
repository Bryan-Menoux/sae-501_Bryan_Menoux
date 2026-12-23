// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

const apiTarget = 'http://127.0.0.1:3000';
const apiAllowedOrigin = 'http://localhost:4321';

/** @type {import('vite').ProxyOptions} */
const apiProxy = {
	target: apiTarget,
	rewrite: (path) => path.replace(/^\/api/, ''),
	configure: (proxy) => {
		proxy.on('proxyReq', (proxyRequest, request) => {
			if (request.headers.origin === `http://${request.headers.host}`) {
				proxyRequest.setHeader('origin', apiAllowedOrigin);
			}
		});
	},
};

export default defineConfig({
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	vite: {
		plugins: [tailwindcss()],
		server: { proxy: { '/api': apiProxy } },
	},
});
