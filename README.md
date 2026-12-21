# BLX Discord Member Scraper

BLX is an interactive Node.js command-line application for finding Discord server members who match selected account criteria. It can filter members by:

- Short/rare usernames (2 or 3 characters)
- Discord profile badges
- Badge and username combinations
- Server scope (one server, several servers, or every server available to the account)

Matched members can be sent to a Discord webhook or appended to a text file.

> [!WARNING]
> This project uses a Discord self-bot package and account-user tokens. Automating a Discord user account may violate Discord's Terms of Service and can put the account at risk of restriction or suspension. Use this project only in environments you own or are authorized to test, and prefer official Discord bot accounts and the Discord Bot API for legitimate integrations.

## Technology Stack

| Language/format | Purpose |
|---|---|
| JavaScript (ES Modules) | Application logic, Discord integration, scraping, and terminal UI |
| JSON | Persisted application configuration |
| Text | Exported scraper results |
| ANSI escape sequences | Terminal colors |

### Main Dependencies

| Package | Role |
|---|---|
| `discord.js-selfbot-v13` | Connects with a Discord user token and provides access to guild/member caches |
| `axios` | Sends matched records to Discord webhook URLs |
| `discord-rpc` | Publishes optional Rich Presence activity |

## Requirements

- Node.js 18 or newer is recommended
- npm
- A valid Discord account token
- Access to the Discord servers that you intend to scan
- Windows, Linux, or macOS terminal support

## Installation

Run this command from the project root:

```bash
npm install
```

The project uses ES Modules, as specified by `"type": "module"` in `package.json`.

## Running the Application

```bash
npm start
```

You can also run the entry point directly:

```bash
node src/sause.js
```

At startup, the application:

1. Clears the console and displays the banner.
2. Loads `src/services/config/settings.json`.
3. Initializes Discord Rich Presence.
4. Requests a token if one is not configured.
5. Validates the token by logging in with `discord.js-selfbot-v13`.
6. Shows the main interactive menu.

## Main Menu

| Option | Behavior |
|---|---|
| `1` | Finds usernames that are 3 characters or fewer |
| `2` | Finds users with at least one enabled Discord badge |
| `3` | Finds users with a short username or an enabled badge |
| `99` | Opens the configuration panel |

After choosing a scraping mode, the application asks whether results should go to:

- A Discord webhook
- A local text file

It then asks whether to scan:

- One server, by guild ID
- Several servers, by selecting numbers from the logged-in account's guild list
- Every available server

## Configuration

Configuration is stored in:

```text
src/services/config/settings.json
```

It is created automatically with defaults if it does not exist.

| Key | Type | Default | Description |
|---|---|---|---|
| `rpcClientId` | string | Discord RPC application ID | Used for Rich Presence |
| `defaultToken` | string | `""` | Discord account token used by the application |
| `outputFileName` | string | `"continhas"` | Base name or path for text exports |
| `webhookUrl` | string | `""` | Discord webhook URL for webhook exports |
| `delay` | number | `0.5` | Seconds between webhook requests |
| `openDMs` | boolean | `false` | Attempts to open a DM channel for each matched member |
| `badges` | object | See below | Enables or disables individual badge matching |
| `guildIds` | string[] | `[]` | Guild IDs used by saved/configured flows |
| `scrapOnlineOnly` | boolean | `false` | Reserved for filtering by presence when supported |
| `sendMethod` | `"webhook"` or `"file"` | `"webhook"` | Output destination |
| `panelColor` | string | Blue ANSI code | Terminal accent color |

### Badge Configuration

The following badge keys are supported:

| Badge key | Display name |
|---|---|
| `DISCORD_EMPLOYEE` | Ex Moderator |
| `PARTNERED_SERVER_OWNER` | Partner |
| `HYPESQUAD_EVENTS` | Hypesquad |
| `BUGHUNTER_LEVEL_1` | Bug Hunter 1 |
| `EARLY_SUPPORTER` | Pig |
| `BUGHUNTER_LEVEL_2` | Bug Hunter 2 |
| `EARLY_VERIFIED_BOT_DEVELOPER` | Developer |
| `DISCORD_CERTIFIED_MODERATOR` | Moderator |

Alias handling also recognizes older or alternate flag names from Discord's public/user flag sets.

In the `99` configuration menu, option `13` asks `Yes` or `No` for every badge. Option `14` defines the webhook delay.

## Project Structure

```text
.
|-- package.json
|-- package-lock.json
|-- src
|   |-- sause.js                 # Application entry point and interactive menu
|   |-- routes
|   |   `-- playboy.js           # Member scraping, filtering, and output logic
|   `-- services
|       |-- config
|       |   `-- settings.json    # Persistent user configuration
|       |-- database
|       |   `-- continhas        # Existing scraped-output example/file
|       `-- ui
|           |-- config.js        # Config defaults, persistence, colors, RPC, settings menu
|           `-- icons.js         # ASCII banner
`-- README.md
```

## Data Flow

```text
Terminal input
    |
    v
src/sause.js
    |
    +--> Load settings.json
    +--> Validate Discord account token
    +--> Resolve guild IDs
    |
    v
src/routes/playboy.js
    |
    +--> Read cached guild members
    +--> Fetch guild members
    +--> Search by name-prefix batches
    +--> Filter bots, duplicates, usernames, and badges
    |
    +--> Webhook (axios)
    `--> Text file (src/services/database/...)
```

## Scraping Behavior

For each guild, the scraper:

1. Processes members already available in the guild member cache.
2. Performs an initial guild-member fetch.
3. Searches with prefixes containing lowercase letters, digits, `.`, and `_`.
4. Processes the cache once more to catch additional members.
5. Uses a `Set` of member IDs to prevent duplicate matches.

Bots are always ignored. A username is considered rare when its trimmed length is 2 or 3 characters.

The final CLI summary reports:

- Unique member IDs read
- Users with enabled badges
- Users with rare usernames

## Output Format

Each matched record uses this format:

```text
[Scrapper] <username> <badge/name emojis> | ID: <discord-user-id> | Server: <guild-name> | Badges: <badge-names>
```

Example:

```text
[Scrapper] mjf <:3c:1466894201026514986> | ID: 1206146850516901980 | Server: Example Server | Badges: Nothing
```

### Example Output

![Scraper webhook output example](assets/scraper-example.png)

For file output:

- `outputFileName` is resolved relative to the current working directory.
- The exporter appends `.txt` when no file extension is supplied.
- Records are appended to the configured file.
- With the default `outputFileName = "continhas"`, the exporter writes to `continhas.txt` in the current working directory.

For webhook output:

- A POST request is sent to `webhookUrl`.
- The payload shape is:

  ```json
  {
    "content": "<formatted match>"
  }
  ```

- `delay` controls the seconds between webhook requests.

## API and Exported Module Reference

The project is currently a CLI application rather than a hosted HTTP API.

### `src/sause.js`

#### `validateToken(token)`

Creates a Discord client, attempts to log in with `token`, and returns a boolean indicating whether authentication succeeded.

```js
const valid = await validateToken(token);
```

#### `parseGuildIndexes(rawInput, totalGuilds)`

Converts a comma-separated 1-based UI selection into valid zero-based guild indexes.

```js
parseGuildIndexes("1,3,4", 10);
// [0, 2, 3]
```

#### `resolveGuildIds(scrapMultiple, scrapAll)`

Resolves guild IDs for one-server, several-server, or all-server modes.

#### `start(option)`

Logs in and runs `scrapGuild()` for every configured guild.

#### `main()`

Loads configuration, initializes Rich Presence, authenticates, and starts the interactive menu.

### `src/routes/playboy.js`

#### `buildScrapMessage(member, guild, filteredBadges)`

Formats a matched guild member into the line written to files or webhooks.

```js
buildScrapMessage(member, guild, ["EARLY_SUPPORTER"]);
```

#### `sendWebhookText(webhookUrl, content)`

Sends a text payload to a Discord-compatible webhook URL.

```js
await sendWebhookText("https://discord.com/api/webhooks/...", "Match");
```

#### `saveToContinhas(filePath, lines)`

Creates the export directory if needed and appends lines to a text file.

```js
saveToContinhas("results.txt", ["first line", "second line"]);
```

#### `scrapGuild(guild, option, config)`

Fetches and processes a guild according to the selected scrape mode and configuration.

Options:

- `"1"`: rare usernames
- `"2"`: enabled badges
- `"3"`: rare usernames or enabled badges

### `src/services/ui/config.js`

#### `loadConfig(settingsPath)`

Reads a JSON configuration file and merges it with `defaultConfig`.

#### `saveConfig(settingsPath, config)`

Writes the current configuration to disk as formatted JSON.

#### `initRichPresence(config)`

Connects to the local Discord RPC IPC transport and sets optional Rich Presence activity.

#### `configurePanel({ rl, config, settingsPath, banner, validateToken })`

Runs the interactive configuration submenu.

## External Services

### Discord Account Gateway

The application logs in with `discord.js-selfbot-v13.Client.login(token)`. It reads:

- Guild cache entries
- Guild names and IDs
- Guild member caches
- Member presence data
- Usernames and account public flags

### Discord Webhooks

Webhook exports use an HTTP POST request:

```text
POST <webhookUrl>
Content-Type: application/json

{"content":"<formatted match>"}
```

### Discord RPC

Rich Presence uses a Discord RPC client with IPC transport and the configured `rpcClientId`.
