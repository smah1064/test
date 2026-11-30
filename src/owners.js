'use strict';

/**
 * Management («الإدارة»): the accounts with full access are set here, in the code, never from the dashboard
 * (Management's rule, 30 Nov 2026: "it is unethical that the dashboard lets anyone edit or delete them"). The dashboard
 * can't add, edit, switch off, remove or send a set-up link to a Management account, and can't give the Management role.
 *
 * The Management accounts made before this rule stay as they are (their role is kept in the data, locked).
 *
 * To make someone Management:
 *   1. Add them from the dashboard («الفريق والأدوار» → «ضيف حد للفريق») with any role, and send them their link, so
 *      they choose their own password.
 *   2. Put their sign-in name below (lower case, as in the dashboard) and publish: they are Management from the next
 *      start of the site, signed out once so they sign in again with it.
 */
const OWNERS = [];

module.exports = { OWNERS };
