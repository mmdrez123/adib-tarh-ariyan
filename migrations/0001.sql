CREATE TABLE users(email TEXT PRIMARY KEY,salt TEXT,key TEXT);
CREATE TABLE sessions(hash TEXT PRIMARY KEY,email TEXT,expires INTEGER,staff INTEGER);
CREATE INDEX expiration ON sessions(expires);
CREATE TABLE tickets(id INTEGER PRIMARY KEY,email TEXT,title TEXT,closed INTEGER DEFAULT 0);
CREATE INDEX owner ON tickets(email);
CREATE TABLE messages(ticket INTEGER,staff INTEGER,body TEXT,created INTEGER);
CREATE INDEX thread ON messages(ticket);
