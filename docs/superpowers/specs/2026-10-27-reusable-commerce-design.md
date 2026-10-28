# Reusable commerce starter

The user approved a reusable, single-store foundation and independent projects, prioritizing delivery speed. SaaS and multitenancy are explicitly deferred.

Keep this clothing repository and its data intact. Export its committed source into a new sibling `commerce-starter` repository with no inherited remote, environments, databases, uploads or dependencies. Preserve provenance. Work in that independent checkout, using the current Django/React/Next stack.

The starter retains tested commerce flows, deployment and admin content management. Make child-specific product fields optional, support variants without size/color, and provide editable descriptive specifications. Existing variant IDs, stock reservation and order snapshots must retain their guarantees. Null-option combinations must stay unique in both API validation and database constraints.

Provide a safe project generator with generic and bags presets. It exports committed tracked source into a new destination, refuses existing destinations and dirty source, initializes independent Git history, removes inherited environment/data, and records the exact base revision. Generic/bags content must not show child-specific branding or invent paid-provider credentials. Each project gets its own database, secrets and local ports. A bags preset is a functional starting point; custom bag-store art direction is later work.

Considered approaches: permanent site branches make delivery/update boundaries unclear; a shared SaaS runtime adds unrequested work; separate projects generated from a maintained foundation match the approved short-term goal. Keep the foundation small and document manual propagation of reviewed bug fixes instead of promising automatic updates.

Verify optionless/color-only variants through admin create/update, public listing/detail/filter, cart/order snapshots and stock. Exercise generator safety and secret exclusion. Run full backend tests and relevant frontend/admin checks. Generate and inspect a real independent bags project. Do not publish a live site or change the clothing database.
