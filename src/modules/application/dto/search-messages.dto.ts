import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';
import { WindowPagingDto } from '../../../shared/dto/window-paging.dto';

/** `GET application/search`: messages of `applicationId` in the window whose content contains `phrase`, paged. */
export class SearchDto extends WindowPagingDto {
  @IsMongoId()
  public applicationId!: string;

  @IsString()
  @IsNotEmpty()
  public phrase!: string;
}
