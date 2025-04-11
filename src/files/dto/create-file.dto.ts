import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsBoolean,
  IsArray,
  IsNumber,
  IsPositive,
  ValidateIf,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FileType } from '../entities/file.entity';

export class CreateFileDto {
  @ApiProperty({
    description: 'Nombre original del archivo subido',
    example: 'mi-imagen-perfil.jpg',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  originalName: string;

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
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional({
    description: 'Etiquetas para categorizar el archivo',
    example: ['perfil', 'avatar'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({
    description: 'Ancho de la imagen en píxeles (solo para imágenes)',
    example: 800,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ValidateIf(
    (o) => o.height !== undefined || o.fileType.toString().includes('IMAGE'),
  )
  width?: number;

  @ApiPropertyOptional({
    description: 'Alto de la imagen en píxeles (solo para imágenes)',
    example: 600,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ValidateIf(
    (o) => o.width !== undefined || o.fileType.toString().includes('IMAGE'),
  )
  height?: number;

  @ApiPropertyOptional({
    description: 'Metadatos adicionales en formato JSON',
    example: { altText: 'Foto de perfil profesional', location: 'Oficina' },
  })
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'ID del usuario que subió el archivo',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  uploadedBy?: string;
}
