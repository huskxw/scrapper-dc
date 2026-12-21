import fs from 'fs';
import path from 'path';
import { Client as RPCClient } from 'discord-rpc';

export const colors = {
    purple: "\x1b[35m",
    lightPurple: "\x1b[95m",
    reset: '\x1b[0m',
    green: "\x1b[32m",
    lightGreen: "\x1b[92m",
    blue: "\x1b[34m",
    lightBlue: "\x1b[94m",
    black: "\x1b[30m",
    red: "\x1b[31m",
    lightRed: "\x1b[91m",
    yellow: "\x1b[33m",
    lightYellow: "\x1b[93m",
    cyan: "\x1b[36m",
    lightCyan: "\x1b[96m",
    white: "\x1b[37m",
    gray: "\x1b[90m",
    lightGray: "\x1b[37m",
    darkGray: "\x1b[90m"
};

export const badgeNames = {
    DISCORD_EMPLOYEE: 'Ex Moderator',
    PARTNERED_SERVER_OWNER: 'Partner',
    HYPESQUAD_EVENTS: 'Hypesquad',
    BUGHUNTER_LEVEL_1: 'Bug Hunter 1',
    EARLY_SUPPORTER: 'Pig',
    BUGHUNTER_LEVEL_2: 'Bug Hunter 2',
    EARLY_VERIFIED_BOT_DEVELOPER: 'Developer',
    DISCORD_CERTIFIED_MODERATOR: 'Moderator'
};

export const badgeEmojis = {
    DISCORD_EMPLOYEE: "<:staff:1466501219404091656>",
    PARTNERED_SERVER_OWNER: "<:partner:1433907430072254514>",
    HYPESQUAD_EVENTS: "<:hypesquead:1466498916731326624>",
    BUGHUNTER_LEVEL_1: "<:bug_hunter_level_1:1466501035672473783>",
    EARLY_SUPPORTER: "<:early_supporter:1466501144267329657>",
    BUGHUNTER_LEVEL_2: "<:bug_hunter_level_2:1466501169341010086>",
    EARLY_VERIFIED_BOT_DEVELOPER: "<:verified_developer:1466501197690179758>",
    DISCORD_CERTIFIED_MODERATOR: "<:certified_moderator:1433907221409959957>"
};

export const accountEmojis = {
    "2c": "<:2c:1466894180465901578>",
    "3c": "<:3c:1466894201026514986>"
};

export const defaultConfig = {
    rpcClientId: '1329967294834675712',
    defaultToken: '',
    outputFileName: 'continhas',
    webhookUrl: '',
    delay: 0.5,
    openDMs: false,
    badges: {
        DISCORD_EMPLOYEE: true,
        PARTNERED_SERVER_OWNER: true,
        HYPESQUAD_EVENTS: true,
        BUGHUNTER_LEVEL_1: true,
        EARLY_SUPPORTER: true,
        BUGHUNTER_LEVEL_2: true,
        EARLY_VERIFIED_BOT_DEVELOPER: true,
        DISCORD_CERTIFIED_MODERATOR: true
    },
    guildIds: [],
    scrapOnlineOnly: false,
    sendMethod: 'webhook',
    scrapMultiple: false,
    scrapAll: false,
    panelColor: colors.blue
};

const colorOptions = {
    '1': colors.purple,
    '2': colors.green,
    '3': colors.blue,
    '4': colors.red,
    '5': colors.yellow,
    '6': colors.cyan,
    '7': colors.white,
    '8': colors.gray,
    '9': colors.lightPurple,
    '10': colors.lightGreen,
    '11': colors.lightBlue,
    '12': colors.lightRed,
    '13': colors.lightYellow,
    '14': colors.lightCyan,
    '15': colors.lightGray,
    '16': colors.darkGray
};

export function loadConfig(settingsPath) {
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });

    if (!fs.existsSync(settingsPath)) {
        const initial = structuredClone(defaultConfig);
        fs.writeFileSync(settingsPath, JSON.stringify(initial, null, 4), 'utf8');
        return initial;
    }

    try {
        const saved = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        return {
            ...structuredClone(defaultConfig),
            ...saved,
            badges: { ...defaultConfig.badges, ...(saved.badges || {}) },
            panelColor: saved.panelColor || defaultConfig.panelColor
        };
    } catch (error) {
        console.error('Erro ao ler settings.json:', error);
        const fallback = structuredClone(defaultConfig);
        fs.writeFileSync(settingsPath, JSON.stringify(fallback, null, 4), 'utf8');
        return fallback;
    }
}

export function saveConfig(settingsPath, config) {
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    fs.writeFileSync(settingsPath, JSON.stringify(config, null, 4), 'utf8');
}

export function initRichPresence(config) {
    if (!config.rpcClientId) return;

    const rpc = new RPCClient({ transport: 'ipc' });

    rpc.on('ready', () => {
        rpc.setActivity({
            details: 'so coder',
            state: 'AmarAmei',
            startTimestamp: new Date(),
            largeImageKey: 'https://cdn.discordapp.com/avatars/1204158405087076404/0a6c720ed978687bb83f95d8967f0a2d.png?size=4096',
            largeImageText: 'Scrapper',
            smallImageKey: 'https://media.discordapp.net/attachments/1374575459177861160/1374744985349521428/kok.png?ex=684399ca&is=6842484a&hm=1eecee75ff1780c2940eaf9d475288b4f2ceebb073ac47d0ad9c191f15957160&=&format=webp&quality=lossless',
            smallImageText: 'Scrapping',
            instance: false
        }).catch(() => {});
    });

    rpc.login({ clientId: config.rpcClientId }).catch(() => {});
}

function ask(rl, query) {
    return new Promise((resolve) => rl.question(query, resolve));
}

export async function configurePanel({ rl, config, settingsPath, banner, validateToken }) {
    const paint = (text) => `${config.panelColor}${text}${colors.reset}`;

    while (true) {
        console.clear();
        console.log(paint(banner));
        console.log(`
    [ ${paint('10')} ] Configurar Token
    [ ${paint('11')} ] Configurar Arquivo
    [ ${paint('12')} ] Configurar Webhook
    [ ${paint('13')} ] Escolher Badges
    [ ${paint('14')} ] Definir Delay
    [ ${paint('15')} ] Escolher Cor do Painel
    [ ${paint('16')} ] Abrir DMs dos Usuários Scrappados
    [ ${paint('0')} ] Voltar para o Inicio
        `);

        const option = (await ask(rl, paint('    > '))).trim();
        console.clear();
        console.log(paint(banner));

        if (option === '0') return;

        if (option === '10') {
            const answer = (await ask(rl, '\n    [ ? ] Token\n\n    > ')).trim();
            const isValid = await validateToken(answer);
            if (isValid) {
                config.defaultToken = answer;
                saveConfig(settingsPath, config);
                console.log('    Configuração concluída!');
            } else {
                console.log('    Token inválido.');
            }
        } else if (option === '11') {
            const answer = (await ask(rl, '    [ ? ] Arquivo onde ficará salvo os Resultados (Ex: continhas)\n\n    > ')).trim();
            if (answer) {
                config.outputFileName = answer;
                saveConfig(settingsPath, config);
                console.log('    Configuração concluída!');
            } else {
                console.log('    Caminho inválido.');
            }
        } else if (option === '12') {
            const answer = (await ask(rl, '    [ ? ] Escolha seu Webhook\n\n    > ')).trim();
            config.webhookUrl = answer;
            saveConfig(settingsPath, config);
            console.log('    Configuração concluída!');
        } else if (option === '13') {
            for (const badge of Object.keys(config.badges)) {
                while (true) {
                    const answer = (await ask(rl, `    ${badgeNames[badge] || badge}? [Yes] or [No]\n    > `)).trim().toLowerCase();
                    if (answer === 'yes' || answer === 'no') {
                        config.badges[badge] = answer === 'yes';
                        break;
                    }
                    console.log('    Opção inválida, "Yes" ou "No".');
                }
            }
            saveConfig(settingsPath, config);
            console.log('    Configuração concluída!');
        } else if (option === '14') {
            const answer = await ask(rl, '    [ ? ] Defina o delay (Recomendado 0.5)\n\n    > ');
            const parsed = parseFloat(answer);
            if (Number.isFinite(parsed) && parsed >= 0) {
                config.delay = parsed;
                saveConfig(settingsPath, config);
                console.log('    Configuração concluída!');
            } else {
                console.log('    Valor inválido para o delay.');
            }
        } else if (option === '15') {
            console.log(`
    [ ${colors.purple}1${colors.reset} ] Purple
    [ ${colors.green}2${colors.reset} ] Green
    [ ${colors.blue}3${colors.reset} ] Blue
    [ ${colors.red}4${colors.reset} ] Red
    [ ${colors.yellow}5${colors.reset} ] Yellow
    [ ${colors.cyan}6${colors.reset} ] Cyan
    [ ${colors.white}7${colors.reset} ] White
    [ ${colors.gray}8${colors.reset} ] Gray
    [ ${colors.lightPurple}9${colors.reset} ] Light Purple
    [ ${colors.lightGreen}10${colors.reset} ] Light Green
    [ ${colors.lightBlue}11${colors.reset} ] Light Blue
    [ ${colors.lightRed}12${colors.reset} ] Light Red
    [ ${colors.lightYellow}13${colors.reset} ] Light Yellow
    [ ${colors.lightCyan}14${colors.reset} ] Light Cyan
    [ ${colors.lightGray}15${colors.reset} ] Light Gray
    [ ${colors.darkGray}16${colors.reset} ] Dark Gray
            `);
            const choice = (await ask(rl, '    > ')).trim();
            if (colorOptions[choice]) {
                config.panelColor = colorOptions[choice];
                saveConfig(settingsPath, config);
                console.log('    Configuração concluída!');
            } else {
                console.log('    Opção inválida!');
            }
        } else if (option === '16') {
            const answer = (await ask(rl, '    Abrir DM dos usuários? [Yes] or [No]\n\n    > ')).trim().toLowerCase();
            config.openDMs = answer === 'yes';
            saveConfig(settingsPath, config);
            console.log('    Configuração concluída!');
        } else {
            console.log('    Opção inválida!');
        }

        await ask(rl, '\n    Pressione Enter para continuar...');
    }
}