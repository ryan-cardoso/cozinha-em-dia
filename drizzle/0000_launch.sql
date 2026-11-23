CREATE TABLE ced_team (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  name TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  snapshot TEXT NOT NULL,
  last_mutation TEXT,
  updated INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX ced_team_by_owner ON ced_team(owner);
--> statement-breakpoint
CREATE TABLE ced_member (
  team TEXT NOT NULL REFERENCES ced_team(id),
  user TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('editor','viewer')),
  PRIMARY KEY(team,user)
);
--> statement-breakpoint
CREATE INDEX ced_member_by_user ON ced_member(user,team);
--> statement-breakpoint
CREATE TABLE ced_invite (
  digest TEXT PRIMARY KEY,
  team TEXT NOT NULL REFERENCES ced_team(id),
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('editor','viewer')),
  until_ms INTEGER NOT NULL,
  accepted_user TEXT
);
--> statement-breakpoint
CREATE INDEX ced_invite_by_team ON ced_invite(team,until_ms);
--> statement-breakpoint
CREATE TABLE ced_quote (
  id TEXT PRIMARY KEY,
  user TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created INTEGER NOT NULL,
  mode TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX ced_quote_by_user_time ON ced_quote(user,created);
--> statement-breakpoint
CREATE TABLE ced_payment (
  id TEXT PRIMARY KEY,
  user TEXT NOT NULL,
  quote TEXT NOT NULL REFERENCES ced_quote(id),
  approved INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX ced_payment_by_user ON ced_payment(user,mode,revoked,expires);
--> statement-breakpoint
CREATE TABLE ced_rate (
  user TEXT NOT NULL,
  action TEXT NOT NULL,
  hour INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY(user,action)
);
