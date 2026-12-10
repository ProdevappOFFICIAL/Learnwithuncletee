// Inlines Vike's production entry into the deployment bundle. Without this,
// Vercel's function is bundled while the server-entry auto-importer is still in
// its build-time state, so the function crashes with "The server production
// entry is missing".
import 'virtual:vike:global-entry:server';
import server from 'vike/__internal/fetch';

export default server;
