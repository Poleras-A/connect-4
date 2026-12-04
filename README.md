# Connect 4

A clean, responsive Connect 4 web app with an email allowlist login gate, built with vanilla HTML, CSS, JavaScript, and a zero-dependency Node.js server.

## Features

- **Email Allowlist Login**: Users sign in with an email address checked against `allowed-emails.json` on the server
- **2 Players (Local)** and **vs. Computer (AI)** modes
- Hover column preview and smooth disc drop animation
- Winning four-in-a-row highlight
- Scoreboard tracking Red, Yellow, and Draws
- Undo move, New Round, and Reset Scores controls
- Keyboard support (press `1`–`7` to drop a disc in a column)

## Allowed Emails Database

Edit `allowed-emails.json` to add or remove allowed email addresses:

```json
{
  "allowedEmails": [
    "player1@example.com",
    "player2@example.com",
    "admin@example.com"
  ]
}
```

## Run Locally

```powershell
node server.js
```

Then open http://localhost:3000 in your browser.

## Run Tests

```powershell
node test.js
```
