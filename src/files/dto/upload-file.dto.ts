import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsBoolean,
  IsArray,
  MaxLength,
} from 'class-validator';
import { FileType } from '../entities/file.entity';

export class UploadFileDto {
  @ApiProperty({
    description: 'Tipo de archivo que se está subiendo',
    enum: FileType,
    default: FileType.OTHER,
  })
  @IsEnum(FileType)
  @IsOptional()
  fileType?: FileType = FileType.OTHER;

  @ApiPropertyOptional({
    description: 'ID del propietario del archivo (usuario, producto, etc.)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  ownerId?: string;

  @ApiPropertyOptional({
    description: 'Tipo de entidad propietaria (user, product, etc.)',
    example: 'user',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  ownerType?: string;

  @ApiPropertyOptional({
    description: 'Indica si el archivo es accesible públicamente',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean = true;

  @ApiPropertyOptional({
    description: 'Etiquetas para categorizar el archivo',
    example: 'perfil,avatar',
    type: String,
  })
  @IsOptional()
  @IsString()
  tags?: string;

  @ApiPropertyOptional({
    description: 'Metadatos adicionales en formato JSON string',
    example: '{"altText":"Foto de perfil","location":"Oficina"}',
  })
  @IsOptional()
  @IsString()
  metadata?: string;
}
