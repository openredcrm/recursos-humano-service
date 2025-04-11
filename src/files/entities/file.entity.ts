import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

export enum FileType {
  PROFILE_IMAGE = 'profile_image',
  PRODUCT_IMAGE = 'product_image',
  DOCUMENT = 'document',
  ATTACHMENT = 'attachment',
  OTHER = 'other',
}

@Entity('files')
export class FileEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  @Index()
  originalName: string;

  @Column({ type: 'varchar', length: 255 })
  @Index({ unique: true })
  fileName: string;

  @Column({ type: 'varchar', length: 255 })
  path: string;

  @Column({ type: 'varchar', length: 50 })
  mimeType: string;

  @Column({ type: 'enum', enum: FileType, default: FileType.OTHER })
  @Index()
  fileType: FileType;

  @Column({ type: 'int', nullable: false, default: 0 })
  sizeInBytes: number;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @Column({ type: 'varchar', length: 255, nullable: true })
  @Index()
  ownerId: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  @Index()
  ownerType: string;

  @Column({ type: 'boolean', default: true })
  isPublic: boolean;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ type: 'int', nullable: true })
  width: number;

  @Column({ type: 'int', nullable: true })
  height: number;

  @Column({ type: 'int', default: 0 })
  downloadCount: number;

  @Column({ type: 'varchar', length: 36, nullable: true })
  uploadedBy: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deletedAt: Date;

  isImage(): boolean {
    return this.mimeType.startsWith('image/');
  }

  getFullUrl(): string {
    return `/api/v1/files/${this.id}`;
  }
}
