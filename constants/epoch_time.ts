const SEVENDAYS = 604800000;
const THIRTYDAYS = 2592000000;
const SIXTYDAYS = 5184000000;
const NINETYDAYS = 7776000000;
/** Seconds, not milliseconds: what Typesense itself stores for "no expiry". */
const NEVER_EXPIRES_AT = 64723363199;

export { SEVENDAYS, THIRTYDAYS, SIXTYDAYS, NINETYDAYS, NEVER_EXPIRES_AT };
