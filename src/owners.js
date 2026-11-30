'use strict';

/**
 * The protected Management («الإدارة») accounts (Management's rule, 30 Nov 2026): these two are Management for good.
 * The dashboard shows them in the team list with nothing to change, turn off or remove, and the server refuses any
 * change to them (rename, roles, turning off, removing, a new set-up link, a password typed by someone else). Each of
 * them still changes their own password from «غيّر كلمة السر».
 *
 * Other Management accounts are added, changed and removed from the dashboard («الفريق والصلاحيات») like anyone else,
 * by Management.
 *
 * A sign-in name listed here (lower case, as in the dashboard) is made Management at the site's next start if it isn't
 * already. To protect another account, add its sign-in name here and publish.
 */
const PROTECTED = ['ezzat', 'sherif'];

module.exports = { PROTECTED };
