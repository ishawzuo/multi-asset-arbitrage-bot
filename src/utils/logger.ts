/**
 * 日志工具
 */

import chalk from 'chalk';
import { config } from '../config';

const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = LOG_LEVELS[config.logging.level];

function formatTimestamp(): string {
  return new Date().toISOString();
}

function log(level: keyof typeof LOG_LEVELS, message: string, ...args: any[]): void {
  if (LOG_LEVELS[level] < currentLevel) {
    return;
  }

  const timestamp = formatTimestamp();
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

  let coloredPrefix: string;
  let coloredMessage = message;

  switch (level) {
    case 'debug':
      coloredPrefix = chalk.gray(prefix);
      coloredMessage = chalk.gray(message);
      break;
    case 'info':
      coloredPrefix = chalk.blue(prefix);
      break;
    case 'warn':
      coloredPrefix = chalk.yellow(prefix);
      coloredMessage = chalk.yellow(message);
      break;
    case 'error':
      coloredPrefix = chalk.red(prefix);
      coloredMessage = chalk.red(message);
      break;
    default:
      coloredPrefix = prefix;
  }

  console.log(`${coloredPrefix} ${coloredMessage}`, ...args);
}

export const logger = {
  debug: (message: string, ...args: any[]) => log('debug', message, ...args),
  info: (message: string, ...args: any[]) => log('info', message, ...args),
  warn: (message: string, ...args: any[]) => log('warn', message, ...args),
  error: (message: string, ...args: any[]) => log('error', message, ...args),
};
