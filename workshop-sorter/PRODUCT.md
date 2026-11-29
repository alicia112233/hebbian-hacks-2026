# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (React, App Router). Gemini calls run in server routes so `GEMINI_API_KEY` (in `.env`) never reaches the browser. Data lives on the laptop in `data/` (JSON plus JPEG photos).

## Users

Workshop staff at a station with a laptop and an external webcam (Logitech C922), registering and scanning tools, parts and consumables. A manager receives unknown-object alerts on a phone and reviews the catalog and its history.

## Product Purpose

Keep a camera-based catalog of workshop items: register an item by photo (Gemini proposes its name, category, description and details), scan items in to count them and update their last-checked date, and flag unknown objects to the manager. Success: every item's count and last check are trustworthy, and anything unrecognised reaches the manager within seconds.

## Positioning

No barcodes or labels: the camera and Gemini recognise the item itself, and every count is backed by the photo that produced it.

## Operating Context

- Station page on the laptop (camera works only on localhost or HTTPS); manager chat can be opened on a phone over the same Wi-Fi via the production server.
- Hackathon demo setting (repo hebbian-hacks-2026), bright room, items held up to the camera by hand.

## Capabilities and Constraints

- Register: Gemini proposes name, category, description and details; it also checks the catalog photos and flags items that are already registered (scan in +1, add photo, or register as new).
- Scan: a match adds 1 to the count and sets last checked to now; no match creates an unknown-object alert for the manager chat.
- Catalog: grid or list, search, category and due filters, sorting; items not checked in 7 days are due.
- Item page: photos, details, count with − / +, last checked, scan log, edit, delete.
- Manager chat: phone-style feed of unknown-object alerts; can be cleared.
- Logs: a detailed record of registrations, scans, unknown objects and catalog changes (photo added, count adjusted, edited, deleted), used both as an audit trail and to check Gemini's matches.
- Matching is product-level: a visibly different model of the same tool type counts as a different item.
- Each scan sends the catalog's reference photos to Gemini; suited to about 40 items.

## Brand Commitments

- Visual world carried over from the charades app (Photo Booth: black bar, curtain red, Archivo Black and Courier Prime). Binding: keep it consistent across pages.
- Minimal copy, no redundant words.

## Evidence on Hand

No real usage data yet. Never show counts, accuracy or activity that the app did not record.

## Product Principles

1. The photo is the proof: every count and event keeps the image behind it.
2. Last checked matters as much as the count.
3. Unknowns go to a person, never silently dropped.
4. Few words, standard controls.
