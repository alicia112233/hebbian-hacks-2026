# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (React, App Router). The Gemini call runs in a server route so the API key (`GEMINI_API_KEY` in `.env`) never reaches the browser.

## Users

People taking turns acting in front of a webcam, with others watching the same screen. The same team also reviews how often Gemini guesses right. (Setting inferred from the repo name, hebbian-hacks-2026: a hackathon table.)

## Product Purpose

Charades where Gemini is the guesser. A player records a 5-second action, Gemini names it, and a person marks the guess correct or wrong. Success: a round takes seconds, and the marked rounds form an accuracy record.

## Positioning

The AI guesses and humans judge. Each round keeps the clip, the guess and the verdict together, so the game doubles as an evaluation log.

## Operating Context

- Laptop with two cameras: built-in front camera and an external Logitech C922 on the table facing the actor. The player must be able to pick the camera.
- Bright indoor room, several people watching one screen.
- Rounds are played back to back.

## Capabilities and Constraints

- Record exactly 5 seconds from the selected camera, in the browser.
- Send the clip to Gemini (`gemini-3.8-flash`, chosen for ~3–4 s response in testing) and show one guess.
- Mark each guess correct or wrong; marks can be changed.
- History: every round with its video, guess, time and mark. Stored in the browser on this machine (delegated decision).
- Reset is two separate actions: new round (clears the current clip and guess) and clear history (deletes everything).
- The Gemini project is on a paid tier: every guess is billed.

## Brand Commitments

- Minimal copy, binding: no redundant words or sentences. Keep features few.

## Evidence on Hand

No recorded rounds or accuracy figures yet. Never show accuracy claims that are not computed from the user's own marked rounds.

## Product Principles

1. One loop: record, guess, mark.
2. Every guess stays with its clip and verdict.
3. Fewest possible words.
4. Gemini guesses; people judge.
