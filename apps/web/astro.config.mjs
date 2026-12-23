// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

const apiTarget = 'http://127.0.0.1:3000';
const apiAllowedOrigin = 'http://localhost:4321';

/** @type {(proxyRequest: import('node:http').ClientRequest, request: import('node:http').IncomingMessage) => void} */
const useAllowedOrigin = (proxyRequest, request) => {
	if (request.headers.origin === `http://${request.headers.host}`) {
		proxyRequest.setHeader('origin', apiAllowedOrigin);
	}
};

/** @type {import('vite').ProxyOptions} */
const apiProxy = {
	target: apiTarget,
	ws: true,
	rewrite: (path) => path.replace(/^\/api/, ''),
	configure: (proxy) => {
		proxy.on('proxyReq', useAllowedOrigin);
		proxy.on('proxyReqWs', useAllowedOrigin);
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
