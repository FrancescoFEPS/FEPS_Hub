-- Run once in the Neon SQL Editor (teams of the people: Comms, Events, Social, Training...). Safe to run twice.
ALTER TABLE people ADD COLUMN IF NOT EXISTS teams text NOT NULL DEFAULT '';
