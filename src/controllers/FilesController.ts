import { JsonController, Post, Body, Req, UseBefore } from 'routing-controllers';
import { type Request } from 'express';
import { Inject, Service } from 'typedi';
import { uploadMiddleware, filter } from '@/middlewares/uploadMiddleware';
import { FilesService } from '@/services/FilesService';
import { FileDto } from '@/dto/FileDto';

@Service()
@JsonController('/files')
export class FilesController {
  @Inject()
  private filesService!: FilesService;

  @UseBefore(uploadMiddleware({ fileFilter: filter(['text/markdown']) }))
  @Post('/upload/md')
  async uploadMD(@Body() fileDto: FileDto, @Req() req: Request) {
    return this.upload(Object.assign(fileDto, { category: 'md' }), req.uploadedFile?.buffer);
  }

  async upload(fileDto: FileDto, buffer?: Buffer) {
    const data = await this.filesService.save(fileDto, buffer);
    return { data };
  }
}
