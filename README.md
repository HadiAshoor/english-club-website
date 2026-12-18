# English Club website

Students register with name, class and ID number (checked against the teacher-uploaded list), play challenges, enter competitions and see a leaderboard. Teachers manage the list, results, challenges, competitions, posts and other teacher accounts.

- `public/` front end (plain HTML/CSS/JS)
- `lib/core.mjs` the API, `netlify/functions/api.mjs` runs it on Netlify with Netlify Blobs as the database
- `dev/server.mjs` local test server: `node dev/server.mjs` then open http://localhost:8787

Deploy: `npm install`, then `npx netlify-cli deploy --prod` (first time: `npx netlify-cli login` and create a site).
First visit shows a setup screen: the setup code is in `lib/setup-code.mjs`.
