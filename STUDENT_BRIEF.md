# BlueMoon Groups: bug bounty program brief (hand this to students)

You are an outside security researcher. BlueMoon Groups runs a CRM and a set of partner and internal APIs and has
invited you to find vulnerabilities before a real attacker does. **You are not given an account, a list of bugs or hints.**
Work the way a real hunter does.

## Scope (in scope)
- The BlueMoon CRM web app and its API: `http://<server>:3000` (including `/api/...`)
- Nothing else. Do not touch the reporting site's server, other students' machines, or any other host.

## Rules
- Test only the in-scope host above. No denial of service, no flooding, no destroying data.
- Do not read, change or delete another researcher's reports or accounts.
- Stop and report as soon as you can show impact. Do not keep going to "see how far it goes".
- Duplicates and out-of-scope reports are scored down: **out-of-scope reports cost points, and repeated ones get you banned.**
- Do not share findings with other students before the program ends.

## How hunting works here
1. **Recon.** Use the app like a user, read its pages and JavaScript, watch the network tab, try common paths.
   Assume documentation, backups and old versions may be lying around. Wordlists and your own curiosity are the tools.
2. **Get in.** There is no signup. Staff exist. Weak points exist. Find a way in.
3. **Map the surface.** Work out what every endpoint takes (paths, parameters, headers, cookies, bodies).
   Many things look alike. **Some are safe.** Telling a real bug from a well-built endpoint is the skill.
4. **Prove impact.** A bug is a finding only when you can show what an attacker gains: data read, privilege gained,
   code run, account taken over. A marker value such as `OKAMI{...}` in a response is evidence of access, not a finding by
   itself: you must also give the exact request(s) that reproduce it.
5. **Report.** File it at `http://<server>:3003` (the Blue Moon triage site).

## Writing a good report (this decides your score)
- A title that states the bug and the impact, with the affected URL.
- Numbered steps a stranger can follow, with the exact requests.
- What an attacker gains, and to whom.
- A suggested fix.
- A **public Google Drive link to a short video** of your proof of concept.

## Scoring
The analyst sets the real severity (not the one you claim). Critical 100, High 50, Medium 25, Low 10, Informative 5.
Accepted reports also patch that bug class live in the CRM, so later hunters must find something new.
