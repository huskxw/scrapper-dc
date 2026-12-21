process.noDeprecation = true;
process.title = 'Badge Scrapper';
console.clear();

import path from 'path';
import readline from 'readline';
import { Client } from 'discord.js-selfbot-v13';
import { banner } from './services/ui/icons.js';
import { colors, loadConfig, saveConfig, configurePanel, initRichPresence } from './services/ui/config.js';
import { scrapGuild } from './routes/playboy.js';

const settingsPath = path.resolve('src/services/config/settings.json');
const config = loadConfig(settingsPath);

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const paint = (text) => `${config.panelColor}${text}${colors.reset}`;
const ask = (query) => new Promise((resolve) => rl.question(query, resolve));

function renderBanner() {
    console.clear();
    console.log(paint(banner));
}

function getEnabledBadgeKeys() {
    if (!config.badges || typeof config.badges !== 'object') return [];
    return Object.entries(config.badges)
        .filter(([, enabled]) => Boolean(enabled))
        .map(([key]) => key);
}

async function validateToken(token) {
    if (!token) return false;
    const client = new Client();
    try {
        await client.login(token);
        client.destroy();
        return true;
    } catch {
        client.destroy();
        return false;
    }
}

async function promptForToken() {
    while (true) {
        const answer = (await ask('\n    [ ? ] Token\n\n    > ')).trim();
        if (await validateToken(answer)) {
            config.defaultToken = answer;
            saveConfig(settingsPath, config);
            return;
        }
        console.log('    Token inválido!');
    }
}

function parseGuildIndexes(rawInput, totalGuilds) {
    return rawInput
        .split(',')
        .map((item) => parseInt(item.trim(), 10) - 1)
        .filter((index) => index >= 0 && index < totalGuilds);
}

async function resolveGuildIds(scrapMultiple, scrapAll) {
    if (!scrapMultiple && !scrapAll) {
        renderBanner();
        const guildId = (await ask('    [ ? ] ID do Servidor\n\n    > ')).trim();
        return guildId ? [guildId] : [];
    }

    const client = new Client();
    try {
        await client.login(config.defaultToken);
        const guilds = Array.from(client.guilds.cache.values()).map((g) => ({
            id: g.id,
            name: g.name
        }));

        if (scrapAll) return guilds.map((g) => g.id);

        renderBanner();
        console.log('    Escolha os servidores (Ex: 1,2,3,4...)');
        guilds.forEach((guild, index) => {
            console.log(`    [ ${index + 1} ] ${guild.name}`);
        });

        const selected = await ask('\n    > ');
        return parseGuildIndexes(selected, guilds.length).map((index) => guilds[index].id);
    } catch (err) {
        console.error('    Erro ao buscar servidores:', err?.message || err);
        return [];
    } finally {
        client.destroy();
    }
}

async function start(option) {
    if ((option === '2' || option === '3') && getEnabledBadgeKeys().length === 0) {
        console.log('    Nenhuma badge ativada em config.badges. Abra a opção [ 99 ] -> [ 13 ] para ativar.');
        await ask('\n    Pressione Enter para voltar ao menu...');
        return;
    }

    const client = new Client();
    try {
        await client.login(config.defaultToken);

        for (const guildId of config.guildIds) {
            const guild = client.guilds.cache.get(guildId);
            if (!guild) {
                console.log(`    Servidor não encontrado: ${guildId}`);
                continue;
            }
            await scrapGuild(guild, option, config);
        }
    } catch (err) {
        console.error('    Failed to login:', err?.message || err);
    } finally {
        client.destroy();
    }

    await ask('\n    Pressione Enter para voltar ao menu...');
}

async function handleScrapMenu(option) {
    const sendAnswer = (await ask('    [ 1 ] Webhook\n    [ 2 ] Arquivo\n\n    > ')).trim();
    config.sendMethod = sendAnswer === '1' ? 'webhook' : 'file';

    renderBanner();
    const scopeAnswer = (await ask('    [ 1 ] Um servidor\n    [ 2 ] Vários servidores\n    [ 3 ] Todos os servidores\n\n    > ')).trim();

    config.guildIds = await resolveGuildIds(scopeAnswer === '2', scopeAnswer === '3');
    await start(option);
}

async function showMenu() {
    while (true) {
        renderBanner();
        const activeBadgesCount = getEnabledBadgeKeys().length;
        console.log(`
    [ ${paint('1')} ] Scrappar apenas Usernames
    [ ${paint('2')} ] Scrappar apenas Badges (${activeBadgesCount} ativas)
    [ ${paint('3')} ] Scrappar Badges & Usernames
    [ ${paint('99')} ] Configure o Painel
        `);

        const option = (await ask(paint('    > '))).trim();
        renderBanner();

        if (['1', '2', '3'].includes(option)) {
            await handleScrapMenu(option);
        } else if (option === '99') {
            await configurePanel({ rl, config, settingsPath, banner, validateToken });
        } else {
            console.log('    Opção inválida!');
            await ask('\n    Pressione Enter para continuar...');
        }
    }
}

async function main() {
    renderBanner();
    initRichPresence(config);

    if (!config.defaultToken) {
        await promptForToken();
    } else if (!(await validateToken(config.defaultToken))) {
        console.log('    Token inválido!');
        process.exit(1);
    }

    await showMenu();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});