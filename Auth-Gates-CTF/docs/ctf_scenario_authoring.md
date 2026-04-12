# 🏁 CTF Scenario Authoring Guide

Auth-Gates includes a built-in education mode where users can learn about web security by completing guided scenarios. Scenarios are defined as JSON files.

## Scenario Schema

Scenario files are located in `src/configs/scenarios/`.

```json
{
  "id": "scenario-unique-id",
  "title": "Scenario Title",
  "category": "RateLimiting",
  "difficulty": "Beginner",
  "points": 100,
  "description": "A long description of the challenge goal.",
  "hints": [
    { "id": "hint-1", "text": "Basic hint text", "penalty": 10 }
  ],
  "steps": [
    {
      "order": 1,
      "instruction": "Send 5 requests to /api/data",
      "expected_action": "threshold_reached",
      "hint_id": "hint-1"
    }
  ]
}
```

### Fields:
- **`category`**: One of `RateLimiting`, `Jwt`, `Replay`, `Waf`, `GraphQL`, `WebSocket`.
- **`difficulty`**: One of `Beginner`, `Intermediate`, `Advanced`, `Expert`.
- **`points`**: Maximum points awarded for completion.
- **`steps`**: An ordered list of objectives the user must complete.

## Integrating with the Mock Server

To make a scenario interactive, you may need to add specialized behavior to the internal mock server:
1. Open `src/engine/src/ctf/mock_server.rs`.
2. Add a new route/handler for your scenario ID.
3. Simulate the vulnerability (e.g., return a weak JWT or a 429 after exactly 10 requests).

## Testing Your Scenario

1. Place your `.json` file in `src/configs/scenarios/`.
2. Restart the engine.
3. Navitage to the "CTF Mode" in the Panel.
4. Your new scenario should appear in the catalog.

---
*Created with ⚡ by Antigravity*
