import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Transform } from 'class-transformer';
import { FileType } from '../entities/file.entity';

export class FileResponseDto {
  @ApiProperty({
    description: 'Identificador único del archivo',
    example: 'b5b7b6f8-1e5d-4f4d-9b3e-3b5a6f7c8d9e',
  })
  ownerId: string;

  @ApiProperty({
    description: 'Tipo de entidad',
    example: 'product, avatar, profile',
  })
  ownerType: string;

  @ApiProperty({
    description: 'Tipo de archivo',
    enum: FileType,
    example: FileType.PROFILE_IMAGE,
  })
  fileType: FileType;

  @ApiProperty({
    description: 'Tipo MIME del archivo',
    example: 'image/jpeg',
  })
  mimeType: string;

  @ApiProperty({
    description: 'Tamaño del archivo en bytes',
    example: 1024576,
  })
  sizeInBytes: number;

  @ApiPropertyOptional({
    description: 'Indica si el archivo es accesible públicamente',
    example: true,
  })
  isPublic: boolean;

  @ApiPropertyOptional({
    description: 'Etiquetas asociadas al archivo',
    example: ['perfil', 'avatar'],
    type: [String],
  })
  tags?: string[];

  @ApiPropertyOptional({
    description: 'Ancho de la imagen en píxeles',
    example: 800,
  })
  width?: number;

  @ApiPropertyOptional({
    description: 'Alto de la imagen en píxeles',
    example: 600,
  })
  height?: number;

  @ApiPropertyOptional({
    description: 'Metadatos adicionales',
    example: { altText: 'Foto de perfil profesional' },
  })
  metadata?: Record<string, any>;

  @Exclude()
  fileName: string;

  @Exclude()
  path: string;

  @Exclude()
  deletedAt: Date;
}
