// Cloudflare Pages Function: same contact handler as the Worker.
import { handleContact } from "../../src/worker.js";

export const onRequest = ({ request, env }) => handleContact(request, env);
