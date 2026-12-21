import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { badgeNames, badgeEmojis, accountEmojis } from '../services/ui/config.js';

const DEFAULT_FILE = path.resolve('src/services/database/continhas.txt');

const FLAG_ALIASES = {
    DISCORD_EMPLOYEE: 'STAFF',
    STAFF: 'DISCORD_EMPLOYEE',
    PARTNERED_SERVER_OWNER: 'PARTNER',
    PARTNER: 'PARTNERED_SERVER_OWNER',
    HYPESQUAD_EVENTS: 'HYPESQUAD',
    HYPESQUAD: 'HYPESQUAD_EVENTS',
    BUGHUNTER_LEVEL_1: 'BUGHUNTER_LEVEL_1',
    BUG_HUNTER_LEVEL_1: 'BUGHUNTER_LEVEL_1',
    EARLY_SUPPORTER: 'PREMIUM_EARLY_SUPPORTER',
    PREMIUM_EARLY_SUPPORTER: 'EARLY_SUPPORTER',
    BUGHUNTER_LEVEL_2: 'BUGHUNTER_LEVEL_2',
    BUG_HUNTER_LEVEL_2: 'BUGHUNTER_LEVEL_2',
    EARLY_VERIFIED_BOT_DEVELOPER: 'VERIFIED_DEVELOPER',
    VERIFIED_DEVELOPER: 'EARLY_VERIFIED_BOT_DEVELOPER',
    DISCORD_CERTIFIED_MODERATOR: 'CERTIFIED_MODERATOR',
    CERTIFIED_MODERATOR: 'DISCORD_CERTIFIED_MODERATOR',
    ACTIVE_DEVELOPER: 'ACTIVE_DEVELOPER'
};

const sleep = (sec) => new Promise((r) => setTimeout(r, Math.max(0, Number(sec) || 0) * 1000));

function resolveFilePath(filePath) {
    const target = path.resolve(filePath || DEFAULT_FILE);
    return path.extname(target) ? target : `${target}.txt`;
}

function getMemberBadges(member) {
    const rawFlags = member.user.flags ? member.user.flags.toArray() : [];
    const expanded = new Set(rawFlags);

    for (const flag of rawFlags) {
        if (FLAG_ALIASES[flag]) expanded.add(FLAG_ALIASES[flag]);
    }

    return [...expanded];
}

export function buildScrapMessage(member, guild, filteredBadges) {
    const { id, username } = member.user;
    const cleanLen = username.trim().length;

    const emojis = filteredBadges.map((b) => badgeEmojis[b]).filter(Boolean);
    const sizeEmoji = accountEmojis[String(cleanLen)] || accountEmojis[`${cleanLen}c`];
    if (sizeEmoji) emojis.push(sizeEmoji);

    const names = filteredBadges.map((b) => badgeNames[b] || b);
    const badgesText = names.length ? names.join(', ') : 'Nothing';
    const emojisText = emojis.length ? ` ${emojis.join(' ')}` : '';

    return `[Scrapper] ${username}${emojisText} | ID: ${id} | Server: ${guild.name} | Badges: ${badgesText}`;
}

export async function sendWebhookText(webhookUrl, content) {
    if (!webhookUrl) return console.error('    Webhook URL não configurada.');
    try {
        await axios.post(webhookUrl, { content });
    } catch (err) {
        const status = err?.response?.status ? ` (${err.response.status})` : '';
        console.error(`    Falha ao enviar para webhook${status}:`, err?.response?.data || err?.message || err);
    }
}

export function saveToContinhas(filePath, lines) {
    if (!lines.length) return;
    const target = resolveFilePath(filePath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.appendFileSync(target, `${lines.join('\n')}\n`, 'utf8');
}

export async function scrapGuild(guild, option, config) {
    console.log(`\n    Scrappando Servidor: ${guild.name}`);

    const seenIds = new Set();
    let badgeCount = 0;
    let rareNameCount = 0;

    async function processBatch(membersIterable) {
        const linesToSave = [];

        for (const member of membersIterable) {
            if (!member?.user || member.user.bot) continue;
            if (seenIds.has(member.id)) continue;
            seenIds.add(member.id);

            if (config.scrapOnlineOnly && (!member.presence?.status || member.presence.status === 'offline')) {
                continue;
            }

            const hasRareName = member.user.username.trim().length <= 3;
            const filteredBadges = getMemberBadges(member).filter((b) => config.badges?.[b]);

            const matches =
                (option === '1' && hasRareName) ||
                (option === '2' && filteredBadges.length > 0) ||
                (option === '3' && (filteredBadges.length > 0 || hasRareName));

            if (!matches) continue;

            if (filteredBadges.length) badgeCount++;
            if (hasRareName) rareNameCount++;

            const line = buildScrapMessage(member, guild, filteredBadges);

            if (config.sendMethod === 'webhook') {
                await sendWebhookText(config.webhookUrl, line);
                await sleep(config.delay);
            } else {
                linesToSave.push(line);
            }

            if (config.openDMs) {
                await member.createDM().catch(() => {});
            }
        }

        if (config.sendMethod === 'file' && linesToSave.length) {
            saveToContinhas(config.outputFileName, linesToSave);
        }
    }

    if (guild.members.cache.size > 0) {
        await processBatch(guild.members.cache.values());
    }

    try {
        const initial = await guild.members.fetch({ cache: true, force: false, time: 30000 });
        await processBatch(initial.values());
    } catch {}

    const prefixes = 'abcdefghijklmnopqrstuvwxyz0123456789._'.split('');
    for (const prefix of prefixes) {
        try {
            const batch = await guild.members.fetch({ query: prefix, limit: 100, time: 20000 });
            if (batch.size > 0) {
                await processBatch(batch.values());
            }
            await sleep(1.0);
        } catch {}
    }

    await processBatch(guild.members.cache.values());

    console.log(`\n    ${guild.name} (total de membros únicos lidos: ${seenIds.size}):`);
    if (option !== '1') console.log(`    - ${badgeCount} usuários com badges raras`);
    if (option !== '2') console.log(`    - ${rareNameCount} usuários com usernames raros`);
}