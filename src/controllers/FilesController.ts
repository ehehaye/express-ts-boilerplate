import { JsonController, Post, Body, Req, UseBefore } from 'routing-controllers';
import { type Request } from 'express';
import { Inject, Service } from 'typedi';
import { uploadMiddleware, filter } from '@/middlewares/uploadMiddleware';
import { FILES_SERVICE, type IFilesService } from '@/services/IFilesService';
import { FileDto } from '@/dto/FileDto';

/** MVC 中的 Controller：只负责接收请求、参数校验与响应组装，业务逻辑委派给 Service。 */
// transient：每次解析都重新注入依赖，便于替换 Token 实现后立即生效。
@Service({ transient: true })
@JsonController('/files')
export class FilesController {
  /**
   * 依赖反转：通过 Token 注入抽象 IFilesService，而不是 import 具体类。
   * 具体实现由 config/container.ts 的组合根绑定，替换实现无需改动本类。
   */
  @Inject(FILES_SERVICE)
  private filesService!: IFilesService;

  /** 上传 Markdown：先用中间件限制 MIME，再补充分类后交给统一上传方法。 */
  @UseBefore(uploadMiddleware({ fileFilter: filter(['text/markdown']) }))
  @Post('/upload/md')
  async uploadMD(@Body() fileDto: FileDto, @Req() req: Request) {
    return this.upload(Object.assign(fileDto, { category: 'md' }), req.uploadedFile?.buffer);
  }

  /** 调用抽象服务保存数据，并把结果包装成统一响应结构。 */
  async upload(fileDto: FileDto, buffer?: Buffer) {
    const data = await this.filesService.save(fileDto, buffer);
    return { data };
  }
}
