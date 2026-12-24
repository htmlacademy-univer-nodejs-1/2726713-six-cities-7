import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Request, RequestHandler, Response } from 'express';
import multer, { MulterError } from 'multer';
import { extension } from 'mime-types';
import { nanoid } from 'nanoid';
import { Middleware } from './middleware.interface.js';
import { BadRequestError } from '../errors/http-error.js';
import { FILE_SIGNATURES, SignedMimeType } from '../const.js';

const BYTES_IN_MEGABYTE = 1024 * 1024;

type UploadFileOptions = {
  directory: string;
  fieldName: string;
  allowedTypes: readonly SignedMimeType[];
  maxFileSize: number;
};

function isAllowedType(mimeType: string, allowedTypes: readonly string[]): mimeType is SignedMimeType {
  return allowedTypes.includes(mimeType);
}

function hasSignature(content: Buffer, signatureBytes: readonly number[]): boolean {
  return signatureBytes.every((signatureByte, index) => content[index] === signatureByte);
}

export class UploadFileMiddleware implements Middleware {
  private readonly receiveFile: RequestHandler;

  constructor(
    private readonly options: UploadFileOptions
  ) {
    this.receiveFile = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: options.maxFileSize, files: 1 },
    }).single(options.fieldName);
  }

  private describeMulterError(error: MulterError): string {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return `File is too large: maximum ${this.options.maxFileSize / BYTES_IN_MEGABYTE} MB`;
      case 'LIMIT_FILE_COUNT':
        return `Only one file is allowed in the «${this.options.fieldName}» field`;
      case 'LIMIT_UNEXPECTED_FILE':
        return `Unexpected file field «${String(error.field)}»: send the file in the «${this.options.fieldName}» field`;
      default:
        return error.message;
    }
  }

  private receive(req: Request, res: Response): Promise<void> {
    return new Promise((resolve, reject) => {
      this.receiveFile(req, res, (error?: unknown) => {
        if (error instanceof MulterError) {
          return reject(new BadRequestError(this.describeMulterError(error)));
        }

        if (error instanceof Error) {
          return reject(new BadRequestError(`Invalid multipart/form-data request: ${error.message}`));
        }

        resolve();
      });
    });
  }

  private checkFile(file: Express.Multer.File | undefined): asserts file is Express.Multer.File & { mimetype: SignedMimeType } {
    const { fieldName, allowedTypes } = this.options;

    if (!file) {
      throw new BadRequestError(`File is required: send it as multipart/form-data in the «${fieldName}» field`);
    }

    if (!isAllowedType(file.mimetype, allowedTypes)) {
      throw new BadRequestError(`Unsupported file type ${file.mimetype}: allowed ${allowedTypes.join(', ')}`);
    }

    if (!hasSignature(file.buffer, FILE_SIGNATURES[file.mimetype])) {
      throw new BadRequestError(`File content does not match the declared type ${file.mimetype}`);
    }
  }

  public async execute(req: Request, res: Response): Promise<void> {
    await this.receive(req, res);

    const { file } = req;
    this.checkFile(file);

    const fileName = `${nanoid()}.${extension(file.mimetype)}`;
    const filePath = join(this.options.directory, fileName);
    await writeFile(filePath, file.buffer);

    file.destination = this.options.directory;
    file.filename = fileName;
    file.path = filePath;
  }
}

export function requireUploadedFile(req: Request): Express.Multer.File {
  if (!req.file?.path) {
    throw new BadRequestError('File is required');
  }

  return req.file;
}
