import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  @Post()
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (_req, file, callback) => {
        const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        callback(null, safeName + extname(file.originalname).toLowerCase());
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
      const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
      if (!allowed.includes(file.mimetype)) {
        return callback(new BadRequestException('File type not allowed'), false);
      }
      callback(null, true);
    },
  }))
  upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('A file is required');

    // Teaching inspection — remove these logs after the upload lesson.
    console.log('Upload originalname:', file.originalname);
    console.log('Upload mimetype:', file.mimetype);
    console.log('Upload size:', file.size);
    console.log('Upload filename:', file.filename);
    console.log('Upload path:', file.path);

    return {
      message: 'File uploaded',
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }
}
