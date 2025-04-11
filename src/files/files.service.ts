import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { FileEntity, FileType } from './entities/file.entity';
import { UploadFileDto } from './dto/upload-file.dto';
import { FileResponseDto } from './dto/response-file.dto';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { promisify } from 'util';

const unlinkAsync = promisify(fs.unlink);
const mkdirAsync = promisify(fs.mkdir);

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(FileEntity)
    private readonly fileRepository: Repository<FileEntity>,
  ) {
    this.ensureUploadDirExists();
  }

  private async ensureUploadDirExists(): Promise<void> {
    try {
      if (!fs.existsSync(this.uploadDir)) {
        await mkdirAsync(this.uploadDir, { recursive: true });
        this.logger.log(`Created upload directory: ${this.uploadDir}`);
      }
    } catch (error) {
      this.logger.error(
        `Error creating upload directory: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private getFileTypeDirectory(fileType: FileType): string {
    const typeDir = path.join(this.uploadDir, fileType.toString());

    if (!fs.existsSync(typeDir)) {
      fs.mkdirSync(typeDir, { recursive: true });
    }

    return typeDir;
  }

  private getFileExtension(filename: string): string {
    return path.extname(filename).toLowerCase();
  }

  private generateUniqueFilename(originalName: string): string {
    const extension = this.getFileExtension(originalName);
    return `${uuidv4()}${extension}`;
  }

  private async saveUploadedFile(
    file: any,
    fileType: FileType,
  ): Promise<{ fileName: string; filePath: string }> {
    try {
      const typeDir = this.getFileTypeDirectory(fileType);
      const fileName = this.generateUniqueFilename(file.originalname);
      const filePath = path.join(typeDir, fileName);

      const writeStream = fs.createWriteStream(filePath);

      return new Promise((resolve, reject) => {
        writeStream.write(file.buffer);
        writeStream.end();

        writeStream.on('finish', () => {
          resolve({ fileName, filePath });
        });

        writeStream.on('error', (err) => {
          this.logger.error(`Error writing file: ${err.message}`, err.stack);
          reject(new BadRequestException('Error saving file to disk'));
        });
      });
    } catch (error) {
      this.logger.error(
        `Error in saveUploadedFile: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException('Error processing uploaded file');
    }
  }

  async uploadFile(
    uploadedFile: any,
    uploadDto: UploadFileDto,
  ): Promise<FileResponseDto> {
    try {
      this.logger.log(
        `Uploading file: ${uploadedFile?.originalname || 'unknown'}`,
        'FilesService',
      );

      if (!uploadedFile || !uploadedFile.buffer) {
        throw new BadRequestException('No file uploaded or file is empty');
      }

      const { fileName, filePath } = await this.saveUploadedFile(
        uploadedFile,
        uploadDto.fileType || FileType.OTHER,
      );

      let metadata = {};
      if (uploadDto.metadata) {
        try {
          metadata = JSON.parse(uploadDto.metadata);
        } catch (e) {
          this.logger.warn(`Invalid metadata JSON: ${uploadDto.metadata}`);
          metadata = { rawMetadata: uploadDto.metadata };
        }
      }

      const tags: string[] = [];
      if (uploadDto.tags) {
        tags.push(...uploadDto.tags.split(',').map((tag) => tag.trim()));
      }

      const dimensions = {
        width: undefined as number | undefined,
        height: undefined as number | undefined,
      };

      if (uploadedFile.mimetype.startsWith('image/')) {
      }
      const fileEntity = this.fileRepository.create({
        originalName: uploadedFile.originalname,
        fileName: fileName,
        path: filePath,
        mimeType: uploadedFile.mimetype,
        sizeInBytes: uploadedFile.size,
        fileType: uploadDto.fileType || FileType.OTHER,
        ownerId: uploadDto.ownerId,
        ownerType: uploadDto.ownerType,
        isPublic: uploadDto.isPublic ?? true,
        tags: tags,
        metadata: metadata,
        width: dimensions.width,
        height: dimensions.height,
      });

      const savedFile = await this.fileRepository.save(fileEntity);
      return this.toResponseDto(savedFile);
    } catch (error) {
      this.logger.error(
        `Error in uploadFile(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  async findAll(): Promise<{ data: FileResponseDto[] }> {
    try {
      this.logger.log('Fetching all files', 'FilesService');

      const files = await this.fileRepository.find({
        where: { deletedAt: IsNull() },
        order: { createdAt: 'DESC' },
      });

      const responseData = files.map((file) => this.toResponseDto(file));

      return { data: responseData };
    } catch (error) {
      this.logger.error(
        `Error in findAll(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  async findOne(id: string): Promise<FileResponseDto> {
    try {
      this.logger.log(`Fetching file with ID: ${id}`, 'FilesService');

      const file = await this.fileRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });

      if (!file) {
        this.logger.warn(`File with ID ${id} not found`, 'FilesService');
        throw new NotFoundException(`File with ID ${id} not found`);
      }

      return this.toResponseDto(file);
    } catch (error) {
      this.logger.error(
        `Error in findOne(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  async findByOwner(
    ownerId: string,
    ownerType?: string,
  ): Promise<{ data: FileResponseDto[] }> {
    try {
      this.logger.log(
        `Fetching files for owner: ${ownerId}, type: ${ownerType || 'any'}`,
        'FilesService',
      );

      const whereClause: any = { ownerId, deletedAt: IsNull() };
      if (ownerType) {
        whereClause.ownerType = ownerType;
      }

      const files = await this.fileRepository.find({
        where: whereClause,
        order: { createdAt: 'DESC' },
      });

      const responseData = files.map((file) => this.toResponseDto(file));

      return { data: responseData };
    } catch (error) {
      this.logger.error(
        `Error in findByOwner(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  async findByType(fileType: FileType): Promise<{ data: FileResponseDto[] }> {
    try {
      this.logger.log(`Fetching files of type: ${fileType}`, 'FilesService');

      const files = await this.fileRepository.find({
        where: { fileType, deletedAt: IsNull() },
        order: { createdAt: 'DESC' },
      });

      const responseData = files.map((file) => this.toResponseDto(file));

      return { data: responseData };
    } catch (error) {
      this.logger.error(
        `Error in findByType(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      this.logger.log(`Deleting file with ID: ${id}`, 'FilesService');

      const file = await this.fileRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });

      if (!file) {
        this.logger.warn(`File with ID ${id} not found`, 'FilesService');
        throw new NotFoundException(`File with ID ${id} not found`);
      }
      try {
        await unlinkAsync(file.path);
        this.logger.log(`Physical file deleted: ${file.path}`, 'FilesService');
      } catch (fsError) {
        this.logger.warn(
          `Could not delete physical file: ${fsError.message}`,
          'FilesService',
        );
      }
      file.deletedAt = new Date();
      await this.fileRepository.save(file);
      this.logger.log(
        `File record deleted successfully: ${id}`,
        'FilesService',
      );
    } catch (error) {
      this.logger.error(
        `Error in remove(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  async getFileStream(
    id: string,
  ): Promise<{ file: FileEntity; stream: fs.ReadStream }> {
    try {
      this.logger.log(`Getting file stream for ID: ${id}`, 'FilesService');

      const file = await this.fileRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });

      if (!file) {
        this.logger.warn(`File with ID ${id} not found`, 'FilesService');
        throw new NotFoundException(`File with ID ${id} not found`);
      }

      if (!file.isPublic) {
        this.logger.warn(`File with ID ${id} is not public`, 'FilesService');
        throw new NotFoundException(`File with ID ${id} not found`);
      }

      if (!fs.existsSync(file.path)) {
        this.logger.warn(
          `Physical file not found: ${file.path}`,
          'FilesService',
        );
        throw new NotFoundException(`Physical file not found`);
      }
      file.downloadCount += 1;
      await this.fileRepository.save(file);

      const stream = fs.createReadStream(file.path);

      return { file, stream };
    } catch (error) {
      this.logger.error(
        `Error in getFileStream(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }

  private toResponseDto(file: FileEntity): FileResponseDto {
    const responseDto = new FileResponseDto();
    Object.assign(responseDto, file);
    responseDto.fileName = file.getFullUrl();

    return responseDto;
  }

  async filterFiles(
    ownerId: string,
    ownerType: string,
    fileType: FileType,
  ): Promise<{ data: FileResponseDto[] }> {
    try {
      this.logger.log(
        `Filtrando archivos con ownerId: ${ownerId}, ownerType: ${ownerType}, fileType: ${fileType}`,
        'FilesService',
      );

      const whereClause = {
        ownerId,
        ownerType,
        fileType,
        deletedAt: IsNull(),
      };

      const files = await this.fileRepository.find({
        where: whereClause,
        order: { createdAt: 'DESC' },
      });

      const responseData = files.map((file) => this.toResponseDto(file));

      return { data: responseData };
    } catch (error) {
      this.logger.error(
        `Error en filterFiles(): ${error.message}`,
        error.stack,
        'FilesService',
      );
      throw error;
    }
  }
}
