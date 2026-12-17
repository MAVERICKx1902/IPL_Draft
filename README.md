# IPL Draft

Open Play IPL Draft.cmd for local play. Node.js is required. The current PC already has Node installed. If the server is already running, visit http://127.0.0.1:3187/. Use Practice to play solo or open a separate private browser window to join your own room.

For two devices on a trusted network open Play on WiFi.cmd. Use the address for your Wi-Fi adapter on the second device, then enter the six-character code. The Wi-Fi launcher listens on all interfaces at port 3188 and Windows Firewall may ask about private network access. Keep the server window open. This is an in-memory prototype without accounts, encryption or public hosting. Do not forward ports. Closing the server ends its rooms. Refresh the same tab to reconnect. Exiting a room gives up access to the seat. Idle rooms expire after two hours.

## Files

Deck contains the 2027 collection, organised by franchise. Each PNG has a matching single-layer FigCraft document. RCB contains the earlier prototype collection. The browser uses game/players.json and Deck. The 93 Kohli card retains its illustrated skill ratings.

## Sources and methodology

Squads, overseas status and squad values come from https://www.iplt20.com/auction/2027/teams as retrieved 16 December 2026. Roles use one fantasy position per player. Earlier IPL squad portraits were matched by player ID. Transfers can show previous jerseys. Personalized rear-view jersey illustrations stand in for six unverified portraits. See Portrait sources.json for the supplemental sources. Verify rights to portraits and trademarks before public release.

IPL results from https://cricsheet.org/downloads/ipl_json.zip by Cricsheet, licensed CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Aggregated 2024–26 runs, sixes, strike rate, wickets, economy and balls faced include all recorded innings. Names matched by exact name, unique initial and surname or an alias. The match field in players.json records the source name. No match means unavailable, not zero performance.

Overall ratings are game estimates. The baseline uses the log of squad price plus capped status. Batting uses strike rate, runs per dismissal and sample size. Bowling uses economy, wickets relative to balls bowled and sample size. All-rounders blend the two, favouring their stronger discipline. Performance contributes up to 72 percent depending on samples. Kohli and Bumrah have fixed headline ratings. These scores are provisional and not official IPL ratings.

A standard match offers 40 players with some guaranteed nominations. There is no auction timer: a lot closes once everyone except the top bidder has passed, and the host can close a stuck one. Up to 10 managers can join a room, with 20 lots each, followed by a knockout. The supplementary round alternates when teams are tied and otherwise gives the shorter side priority. Finishing picks cost 30 lakh each. Use Lakh or Crore for jump bids. Switching converts the field, so 250 lakh becomes 2.50 crore. All bids use whole lakhs internally.

## Match day

The room host calls heads or tails. The toss winner chooses to bat or bowl. Coach AI chooses automatically when it wins. The simulation orders batters and picks five bowling options using roles and ratings. Each side bats for up to 120 legal deliveries, until 10 wickets fall or the chase succeeds. A tied game proceeds to a six-ball, two-wicket Super Over, repeated if necessary. The match is a simplified simulation using runs, wides and bowled dismissals. No fielding, no-balls, rain or tactical substitutions are modelled.

The host can pause, step one ball, advance to the next over, change playback speed or skip the rest of the innings. Both managers can review batting and bowling scorecards and over history. New auction starts a rematch when both are ready.

## Play with a friend online

Run `npm start`, then in a second terminal run `cloudflared tunnel --url http://127.0.0.1:3187` and share the `trycloudflare.com` address it prints. Anyone with the address can open the game. Closing either terminal takes it offline.
