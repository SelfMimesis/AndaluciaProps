// The deployed review has no client opt-ins. Never redirect authentication messages here.
export const adminMailbox = process.env.AP_ADMIN_MAILBOX || "admin@example.invalid";
export function activityRecipients(kind, selected, contacts = []) {
  const targets = [adminMailbox];
  if (
    !["evento", "recogida", "entrega"].includes(kind) ||
    typeof selected !== "string"
  )
    return targets;
  const address = selected.trim().toLowerCase();
  if (
    address === adminMailbox ||
    address.length > 254 ||
    !/^[a-z0-9][a-z0-9._+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address)
  )
    return targets;
  if (contacts.some((c) => c.address === address && c[kind] === true))
    targets.push(address);
  return targets;
}
