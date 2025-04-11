import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  Query,
  Res,
  HttpCode,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { FilesService } from './files.service';
import { FileType } from './entities/file.entity';
import { UploadFileDto } from './dto/upload-file.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Role } from '../auth/enums/role.enum';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApiResponse } from '../common/helpers/response.helper';
import { FileResponseDto } from './dto/response-file.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import { NotFoundException } from '@nestjs/common';

@ApiTags('Files')
@ApiBearerAuth()
@Controller('files')
export class FilesController {
  private readonly logger = new Logger(FilesController.name);

  constructor(private readonly filesService: FilesService) {
    const tempDir = 'uploads/temp';
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
  }

  @Post('upload')
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.ADMIN, Role.USER)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/temp',
        filename: (req, file, callback) => {
          const uniqueSuffix = uuidv4();
          const ext = extname(file.originalname);
          callback(null, `${uniqueSuffix}${ext}`);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a new file' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        fileType: {
          enum: Object.values(FileType),
          default: FileType.OTHER,
        },
        ownerId: {
          type: 'string',
        },
        ownerType: {
          type: 'string',
        },
        isPublic: {
          type: 'boolean',
          default: true,
        },
        tags: {
          type: 'string',
          description: 'Comma-separated list of tags',
        },
        metadata: {
          type: 'string',
          format: 'json',
          description: 'JSON string with additional metadata',
        },
      },
      required: ['file'],
    },
  })
  @SwaggerApiResponse({
    status: HttpStatus.CREATED,
    description: 'File successfully uploaded',
    type: UploadFileDto,
  })
  @SwaggerApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid file or upload data',
  })
  async uploadFile(
    @UploadedFile() file: any,
    @Body() uploadFileDto: UploadFileDto,
  ) {
    try {
      this.logger.log(
        `Uploading file: ${file?.originalname || 'unknown'}`,
        'FilesController',
      );

      if (!file) {
        throw new BadRequestException('No file uploaded');
      }

      const fileBuffer = fs.readFileSync(file.path);

      const fileWithBuffer = {
        ...file,
        buffer: fileBuffer,
      };

      const result = await this.filesService.uploadFile(
        fileWithBuffer,
        uploadFileDto,
      );
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        this.logger.warn(`Error deleting temporary file: ${err.message}`);
      }

      return {
        success: true,
        message: 'File uploaded',
        ownerId: result.ownerId,
        ownerType: result.ownerType,
      };
    } catch (error) {
      this.logger.error(
        `Error uploading file: ${error.message}`,
        error.stack,
        'FilesController',
      );

      if (file && file.path) {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          // Ignore clean
        }
      }

      throw error;
    }
  }

  @Get('filter')
  @ApiOperation({ summary: 'Filter files by specific criteria' })
  @ApiQuery({
    name: 'ownerId',
    type: String,
    required: true,
    description: 'Owner ID',
  })
  @ApiQuery({
    name: 'ownerType',
    type: String,
    required: true,
    description: 'Owner type',
  })
  @ApiQuery({
    name: 'fileType',
    enum: FileType,
    required: true,
    description: 'File type',
  })
  @SwaggerApiResponse({
    status: HttpStatus.OK,
    description: 'List of filtered files',
    type: [FileResponseDto],
  })
  @SwaggerApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Missing or invalid filter parameters',
  })
  @SwaggerApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'No files found matching the criteria',
  })
  async filterFiles(
    @Query('ownerId') ownerId: string,
    @Query('ownerType') ownerType: string,
    @Query('fileType') fileType: FileType,
  ) {
    try {
      this.logger.log(
        `Filtering files - ownerId: ${ownerId}, ownerType: ${ownerType}, fileType: ${fileType}`,
        'FilesController',
      );

      if (!ownerId || !ownerType || !fileType) {
        throw new BadRequestException(
          'All filter parameters are required (ownerId, ownerType, fileType)',
        );
      }

      if (!Object.values(FileType).includes(fileType as FileType)) {
        throw new BadRequestException(
          `Invalid file type. Allowed values: ${Object.values(FileType).join(', ')}`,
        );
      }

      const result = await this.filesService.filterFiles(
        ownerId,
        ownerType,
        fileType,
      );

      if (!result.data || result.data.length === 0) {
        throw new NotFoundException(
          'No files found matching the specified criteria',
        );
      }

      return {
        success: true,
        message: 'Files filtered successfully',
        data: result.data,
      };
    } catch (error) {
      this.logger.error(
        `Error filtering files: ${error.message}`,
        error.stack,
        'FilesController',
      );
      throw error;
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get file metadata by ID' })
  @ApiParam({ name: 'id', type: String })
  @SwaggerApiResponse({
    status: HttpStatus.OK,
    description: 'File metadata',
    type: FileResponseDto,
  })
  @SwaggerApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'File not found',
  })
  async findOne(@Param('id') id: string) {
    try {
      this.logger.log(
        `Fetching file metadata with ID: ${id}`,
        'FilesController',
      );
      return await this.filesService.findOne(id);
    } catch (error) {
      this.logger.error(
        `Error fetching file metadata: ${error.message}`,
        error.stack,
        'FilesController',
      );
      throw error;
    }
  }

  @Get('download/:id')
  @ApiOperation({ summary: 'Download a file by ID' })
  @ApiParam({ name: 'id', type: String })
  @SwaggerApiResponse({
    status: HttpStatus.OK,
    description: 'File stream',
  })
  @SwaggerApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'File not found',
  })
  async downloadFile(@Param('id') id: string, @Res() res: Response) {
    try {
      this.logger.log(`Downloading file with ID: ${id}`, 'FilesController');

      const { file, stream } = await this.filesService.getFileStream(id);

      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${encodeURIComponent(file.originalName)}`,
      );

      stream.pipe(res);
    } catch (error) {
      this.logger.error(
        `Error downloading file: ${error.message}`,
        error.stack,
        'FilesController',
      );
      throw error;
    }
  }

  @Get('view/:id')
  @ApiOperation({ summary: 'View/stream a file by ID' })
  @ApiParam({ name: 'id', type: String })
  @SwaggerApiResponse({
    status: HttpStatus.OK,
    description: 'File stream',
  })
  @SwaggerApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'File not found',
  })
  async viewFile(@Param('id') id: string, @Res() res: Response) {
    try {
      this.logger.log(`Viewing file with ID: ${id}`, 'FilesController');

      const { file, stream } = await this.filesService.getFileStream(id);

      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename=${encodeURIComponent(file.originalName)}`,
      );

      stream.pipe(res);
    } catch (error) {
      this.logger.error(
        `Error viewing file: ${error.message}`,
        error.stack,
        'FilesController',
      );
      throw error;
    }
  }

  @Delete(':id')
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a file' })
  @ApiParam({ name: 'id', type: String })
  @SwaggerApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'File successfully deleted',
  })
  @SwaggerApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'File not found',
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting file with ID: ${id}`, 'FilesController');
      await this.filesService.remove(id);
    } catch (error) {
      this.logger.error(
        `Error deleting file: ${error.message}`,
        error.stack,
        'FilesController',
      );
      throw error;
    }
  }
}
