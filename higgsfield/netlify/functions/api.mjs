import { handle } from '../../api.mjs';

// Online, a passcode is mandatory: anyone who finds the address could otherwise spend your balance.
export default (req) => handle(req, { ...process.env, REQUIRE_PASSCODE: '1' });
export const config = { path: '/api/*' };
