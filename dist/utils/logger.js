"use strict";
/**
 * 日志工具
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
const chalk_1 = __importDefault(require("chalk"));
const config_1 = require("../config");
const LOG_LEVELS = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};
const currentLevel = LOG_LEVELS[config_1.config.logging.level];
function formatTimestamp() {
    return new Date().toISOString();
}
function log(level, message, ...args) {
    if (LOG_LEVELS[level] < currentLevel) {
        return;
    }
    const timestamp = formatTimestamp();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    let coloredPrefix;
    let coloredMessage = message;
    switch (level) {
        case 'debug':
            coloredPrefix = chalk_1.default.gray(prefix);
            coloredMessage = chalk_1.default.gray(message);
            break;
        case 'info':
            coloredPrefix = chalk_1.default.blue(prefix);
            break;
        case 'warn':
            coloredPrefix = chalk_1.default.yellow(prefix);
            coloredMessage = chalk_1.default.yellow(message);
            break;
        case 'error':
            coloredPrefix = chalk_1.default.red(prefix);
            coloredMessage = chalk_1.default.red(message);
            break;
        default:
            coloredPrefix = prefix;
    }
    console.log(`${coloredPrefix} ${coloredMessage}`, ...args);
}
exports.logger = {
    debug: (message, ...args) => log('debug', message, ...args),
    info: (message, ...args) => log('info', message, ...args),
    warn: (message, ...args) => log('warn', message, ...args),
    error: (message, ...args) => log('error', message, ...args),
};
//# sourceMappingURL=logger.js.map