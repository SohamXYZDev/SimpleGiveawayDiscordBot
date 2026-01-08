# Simple Giveaway Discord Bot

A Discord bot for managing giveaways with ease.

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   - Open `.env` file
   - Replace `your_bot_token_here` with your Discord bot token
   - Replace `your_client_id_here` with your bot's client ID
   - Replace `your_guild_id_here` with your server's guild ID

3. **Deploy Commands to Guild**
   ```bash
   npm run deploy
   ```

4. **Start the Bot**
   ```bash
   npm start
   ```

## Features

- `/create-gw` - Create a giveaway with customizable prize, winners, and duration
  - Supports duration formats: 1s, 1m, 1h, 1d, 2d, 1w, 2w, 3w, 1mo, 2mo (max)

## Getting Bot Credentials

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application or select existing one
3. Get your Client ID from the "General Information" tab
4. Go to "Bot" tab and get your token
5. To get Guild ID: Enable Developer Mode in Discord > Right-click your server > Copy ID

## Required Bot Permissions

- Send Messages
- Embed Links
- Add Reactions
- Manage Messages
- Read Message History
