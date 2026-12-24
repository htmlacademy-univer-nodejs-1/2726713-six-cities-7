import { convict } from './convict-with-formats.js';
import { STORAGE_SETTINGS, StorageSchema } from './storage.schema.js';

export type RestSchema = StorageSchema & {
  PORT: number;
  UPLOAD_DIRECTORY: string;
  JWT_SECRET: string;
  CORS_ORIGIN: string;
};

export const configRestSchema = convict<RestSchema>({
  PORT: {
    doc: 'Port for incoming connections',
    format: 'port',
    env: 'PORT',
    default: null,
  },
  ...STORAGE_SETTINGS,
  UPLOAD_DIRECTORY: {
    doc: 'Directory for files uploaded by users (absolute or relative to the project root)',
    format: String,
    env: 'UPLOAD_DIRECTORY',
    default: null,
  },
  JWT_SECRET: {
    doc: 'Secret for signing JWT tokens',
    format: String,
    env: 'JWT_SECRET',
    default: null,
  },
  CORS_ORIGIN: {
    doc: 'Client addresses allowed to call the API, separated by commas',
    format: String,
    env: 'CORS_ORIGIN',
    default: null,
  },
});
